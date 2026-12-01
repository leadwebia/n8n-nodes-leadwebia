import { createHmac, timingSafeEqual } from 'crypto';
import {
	NodeConnectionTypes,
	NodeOperationError,
	type IDataObject,
	type IHookFunctions,
	type INodeType,
	type INodeTypeDescription,
	type IWebhookFunctions,
	type IWebhookResponseData,
} from 'n8n-workflow';
import { apiRequest } from '../LeadWebia/shared/transport';

/** True when `header` is `sha256=<hex HMAC-SHA256(rawBody, secret)>`, compared in constant time. */
export function validSignature(rawBody: Buffer, header: string | undefined, secret: string): boolean {
	if (!header || !header.startsWith('sha256=')) return false;
	const expected = Buffer.from(createHmac('sha256', secret).update(rawBody).digest('hex'));
	const given = Buffer.from(header.slice('sha256='.length));
	return expected.length === given.length && timingSafeEqual(expected, given);
}

export class LeadWebiaTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'LeadWebia Trigger',
		name: 'leadWebiaTrigger',
		icon: { light: 'file:../LeadWebia/leadwebia.svg', dark: 'file:../LeadWebia/leadwebia.dark.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["events"].join(", ")}}',
		description:
			'Starts the workflow instantly when LeadWebia finds a new lead, finishes a search or a prospect report (paid plans)',
		defaults: {
			name: 'LeadWebia Trigger',
		},
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'leadWebiaApi', required: true }],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'webhook',
			},
		],
		properties: [
			{
				displayName: 'Events',
				name: 'events',
				type: 'multiOptions',
				required: true,
				options: [
					{
						name: 'Lead Created',
						value: 'lead.created',
						description: 'A new lead is saved, once its email search is done',
					},
					{
						name: 'Report Failed',
						value: 'report.failed',
						description: 'A prospect report failed (its credits are refunded)',
					},
					{
						name: 'Report Ready',
						value: 'report.ready',
						description: 'A prospect report is ready',
					},
					{
						name: 'Search Completed',
						value: 'search.completed',
						description: 'A search run finished',
					},
					{
						name: 'Search Failed',
						value: 'search.failed',
						description: 'A search run failed (unused credits are returned)',
					},
				],
				default: ['lead.created'],
			},
			{
				displayName:
					'Instant triggers need a paid LeadWebia plan. On other plans use the LeadWebia Polling Trigger node.',
				name: 'planNotice',
				type: 'notice',
				default: '',
			},
		],
	};

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const staticData = this.getWorkflowStaticData('node');
				if (!staticData.webhookId) return false;
				try {
					const hook = await apiRequest.call(this, 'GET', `/webhooks/${staticData.webhookId as string}`);
					const events = [...((this.getNodeParameter('events') as string[]) ?? [])].sort();
					const sameEvents =
						JSON.stringify([...((hook.events as string[]) ?? [])].sort()) === JSON.stringify(events);
					if (hook.url === this.getNodeWebhookUrl('default') && sameEvents && hook.enabled !== false) {
						return true;
					}
					await apiRequest.call(this, 'DELETE', `/webhooks/${staticData.webhookId as string}`);
				} catch (error) {
					// gone (404) or unreachable: subscribe again
					this.logger.debug('LeadWebia webhook not found, subscribing again', { error });
				}
				delete staticData.webhookId;
				delete staticData.signingSecret;
				return false;
			},

			async create(this: IHookFunctions): Promise<boolean> {
				const url = this.getNodeWebhookUrl('default');
				const events = this.getNodeParameter('events') as string[];
				const workflow = this.getWorkflow();
				const hook = await apiRequest.call(this, 'POST', '/webhooks', {
					body: {
						url,
						events,
						description: `n8n: ${workflow.name ?? workflow.id ?? 'workflow'}`.slice(0, 200),
					},
				});
				if (!hook.id || !hook.signing_secret) {
					throw new NodeOperationError(this.getNode(), 'LeadWebia did not return a webhook id and secret.');
				}
				const staticData = this.getWorkflowStaticData('node');
				staticData.webhookId = hook.id as string;
				staticData.signingSecret = hook.signing_secret as string;
				return true;
			},

			async delete(this: IHookFunctions): Promise<boolean> {
				const staticData = this.getWorkflowStaticData('node');
				if (staticData.webhookId) {
					try {
						await apiRequest.call(this, 'DELETE', `/webhooks/${staticData.webhookId as string}`);
					} catch (error) {
						// already deleted on LeadWebia's side
						this.logger.debug('LeadWebia webhook already deleted', { error });
					}
				}
				delete staticData.webhookId;
				delete staticData.signingSecret;
				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const req = this.getRequestObject();
		const staticData = this.getWorkflowStaticData('node');
		const secret = staticData.signingSecret as string | undefined;
		const rawBody = (req as unknown as { rawBody?: Buffer }).rawBody;
		const signature = req.header('x-leadwebia-signature');

		if (!secret || !rawBody || !validSignature(rawBody, signature, secret)) {
			const res = this.getResponseObject();
			res.status(401).json({ error: 'invalid signature' });
			return { noWebhookResponse: true };
		}

		const event = this.getBodyData() as IDataObject;
		if (event.type === 'ping') {
			return { webhookResponse: { ok: true } };
		}
		const events = this.getNodeParameter('events') as string[];
		if (!events.includes(event.type as string)) {
			return { webhookResponse: { ok: true } };
		}
		return {
			workflowData: [this.helpers.returnJsonArray([event])],
		};
	}
}
