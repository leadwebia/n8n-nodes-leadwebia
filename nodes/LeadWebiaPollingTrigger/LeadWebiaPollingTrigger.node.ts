import {
	NodeApiError,
	NodeConnectionTypes,
	type IDataObject,
	type INodeExecutionData,
	type INodeType,
	type INodeTypeDescription,
	type IPollFunctions,
	type JsonObject,
} from 'n8n-workflow';
import { apiRequest } from '../LeadWebia/shared/transport';

// At most 500 leads per poll (5 requests); the rest come on the next poll.
const MAX_PAGES_PER_POLL = 5;
const PAGE_SIZE = 100;
const REMEMBERED_IDS = 500;

export class LeadWebiaPollingTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'LeadWebia Polling Trigger',
		name: 'leadWebiaPollingTrigger',
		icon: { light: 'file:../LeadWebia/leadwebia.svg', dark: 'file:../LeadWebia/leadwebia.dark.svg' },
		group: ['trigger'],
		version: 1,
		description:
			'Starts the workflow when new leads are saved in LeadWebia, checking on a schedule (works on every plan)',
		subtitle: 'New lead',
		defaults: {
			name: 'LeadWebia Polling Trigger',
		},
		polling: true,
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'leadWebiaApi', required: true }],
		properties: [
			{
				displayName:
					'Leads appear about a minute after they are saved. On a paid plan, the LeadWebia Trigger node starts instantly.',
				name: 'pollNotice',
				type: 'notice',
				default: '',
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				options: [
					{
						displayName: 'Business Name Contains',
						name: 'q',
						type: 'string',
						default: '',
					},
					{
						displayName: 'Search ID',
						name: 'search_id',
						type: 'number',
						default: 0,
						description: 'Only the leads of this search',
					},
				],
			},
		],
	};

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		const staticData = this.getWorkflowStaticData('node');
		const options = this.getNodeParameter('options', {}) as IDataObject;
		const filters: IDataObject = {};
		if (options.q) filters.q = options.q;
		if (options.search_id) filters.search_id = options.search_id;

		// Manual test: show the newest lead(s) so the user can map fields.
		if (this.getMode() === 'manual') {
			const page = await apiRequest.call(this, 'GET', '/leads', {
				qs: { ...filters, sort: 'newest', limit: 1 },
			});
			const leads = (page.data as IDataObject[]) ?? [];
			return leads.length ? [this.helpers.returnJsonArray(leads)] : null;
		}

		// First activation: start from now, never replay old leads.
		const filterKey = JSON.stringify(filters);
		if (!staticData.cursor || staticData.filterKey !== filterKey) {
			const start = await apiRequest.call(this, 'GET', '/leads', {
				qs: { ...filters, since: 'now', limit: 1 },
			});
			staticData.cursor = start.next_cursor as string;
			staticData.filterKey = filterKey;
			staticData.seen = [];
			return null;
		}

		const seen = new Set<string>((staticData.seen as string[] | undefined) ?? []);
		const fresh: IDataObject[] = [];
		let cursor = staticData.cursor as string;
		for (let page = 0; page < MAX_PAGES_PER_POLL; page++) {
			let feed: IDataObject;
			try {
				feed = await apiRequest.call(this, 'GET', '/leads', {
					qs: { ...filters, since: cursor, limit: PAGE_SIZE },
				});
			} catch (error) {
				// Keep what was already read (e.g. a 429 on a later page); the
				// stored cursor makes the next poll continue from there.
				if (page === 0) throw new NodeApiError(this.getNode(), error as JsonObject);
				this.logger.warn('LeadWebia poll stopped early', { error });
				break;
			}
			for (const lead of (feed.data as IDataObject[]) ?? []) {
				const placeId = lead.place_id as string;
				if (seen.has(placeId)) continue;
				seen.add(placeId);
				fresh.push(lead);
			}
			if (feed.next_cursor) cursor = feed.next_cursor as string;
			if (!feed.has_more) break;
		}

		staticData.cursor = cursor;
		staticData.seen = [...seen].slice(-REMEMBERED_IDS);
		return fresh.length ? [this.helpers.returnJsonArray(fresh)] : null;
	}
}
