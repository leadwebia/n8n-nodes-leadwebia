import {
	NodeApiError,
	NodeConnectionTypes,
	NodeOperationError,
	type IDataObject,
	type IExecuteFunctions,
	type ILoadOptionsFunctions,
	type INodeExecutionData,
	type INodePropertyOptions,
	type INodeType,
	type INodeTypeDescription,
	type JsonObject,
} from 'n8n-workflow';
import { accountDescription, locationDescription } from './resources/account';
import { exportDescription } from './resources/export';
import { leadDescription } from './resources/lead';
import { reportDescription } from './resources/report';
import { searchDescription } from './resources/search';
import { websiteDescription } from './resources/website';
import { apiRequest, apiRequestAllItems, splitList, toolsRequest } from './shared/transport';

// Programmatic style (not declarative): starting a search resolves a city to an
// area first (two dependent calls), credit-spending calls need an idempotency
// key built from the execution, and the API's error envelope is unwrapped.

const ACCOUNT_RESOURCES = ['account', 'export', 'lead', 'location', 'report', 'search'];

const WEBSITE_TOOLS: Record<string, { path: string; timeout?: number }> = {
	checkSsl: { path: '/ssl' },
	detectTechnology: { path: '/tech-full' },
	findContacts: { path: '/emails' },
	grade: { path: '/grade', timeout: 120000 },
};

function placePath(prefix: string, placeId: string, suffix = ''): string {
	return `${prefix}/${encodeURIComponent(placeId.trim())}${suffix}`;
}

/** Drops empty strings and zero ids that n8n collections keep as defaults. */
function compact(values: IDataObject): IDataObject {
	const out: IDataObject = {};
	for (const [key, value] of Object.entries(values)) {
		if (value === '' || value === null || value === undefined) continue;
		if (key === 'search_id' && !value) continue;
		out[key] = value;
	}
	return out;
}

export class LeadWebia implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'LeadWebia',
		name: 'leadWebia',
		icon: { light: 'file:leadwebia.svg', dark: 'file:leadwebia.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Find local businesses on Google Maps with their emails and phones, manage leads and audit websites with LeadWebia',
		defaults: {
			name: 'LeadWebia',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'leadWebiaApi',
				required: true,
				displayOptions: { show: { resource: ACCOUNT_RESOURCES } },
			},
		],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Account', value: 'account' },
					{ name: 'Export', value: 'export' },
					{ name: 'Lead', value: 'lead' },
					{ name: 'Location', value: 'location' },
					{ name: 'Report', value: 'report' },
					{ name: 'Search', value: 'search' },
					{ name: 'Website (No Account)', value: 'website' },
				],
				default: 'search',
			},
			...accountDescription,
			...locationDescription,
			...searchDescription,
			...leadDescription,
			...exportDescription,
			...reportDescription,
			...websiteDescription,
		],
	};

	methods = {
		loadOptions: {
			async getLeadStatuses(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const statuses = (await apiRequest.call(this, 'GET', '/lead-statuses')) as unknown as IDataObject[];
				return [
					{ name: 'No Status', value: 'none', description: 'Clear the status' },
					...statuses.map((status) => ({
						name: status.title as string,
						value: status.title as string,
					})),
				];
			},
		},
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;
				let result: IDataObject | IDataObject[];

				if (resource === 'website') {
					const tool = WEBSITE_TOOLS[operation];
					const url = (this.getNodeParameter('url', i) as string).trim();
					result = await toolsRequest.call(this, tool.path, url, i, tool.timeout);
				} else if (resource === 'account') {
					result = await apiRequest.call(this, 'GET', '/me', { itemIndex: i });
				} else if (resource === 'location') {
					const qs = compact({
						city: (this.getNodeParameter('city', i) as string).trim(),
						state: (this.getNodeParameter('state', i, '') as string).trim(),
						country: (this.getNodeParameter('country', i, 'US') as string).trim().toUpperCase(),
					});
					const areas = await apiRequest.call(this, 'GET', '/locations', { qs, itemIndex: i });
					result = (areas.data as IDataObject[]) ?? [];
				} else if (resource === 'search') {
					result = await executeSearch.call(this, operation, i);
				} else if (resource === 'lead') {
					result = await executeLead.call(this, operation, i);
				} else if (resource === 'export') {
					const exportBy = this.getNodeParameter('exportBy', i) as string;
					const body: IDataObject = { website: this.getNodeParameter('website', i) as string };
					if (exportBy === 'search') {
						body.search_id = this.getNodeParameter('searchId', i) as number;
					} else {
						body.place_ids = splitList(this.getNodeParameter('placeIds', i) as string);
					}
					result = await apiRequest.call(this, 'POST', '/exports', { body, itemIndex: i });
				} else if (resource === 'report') {
					const placeId = this.getNodeParameter('placeId', i) as string;
					if (operation === 'create') {
						const body = { place_id: placeId.trim(), refresh: this.getNodeParameter('refresh', i) as boolean };
						result = await apiRequest.call(this, 'POST', '/reports', { body, itemIndex: i });
					} else {
						const qs = { full: this.getNodeParameter('full', i) as boolean };
						result = await apiRequest.call(this, 'GET', placePath('/reports', placeId), { qs, itemIndex: i });
					}
				} else {
					throw new NodeOperationError(this.getNode(), `Unknown resource: ${resource}`, { itemIndex: i });
				}

				const rows = Array.isArray(result) ? result : [result];
				returnData.push(
					...this.helpers.constructExecutionMetaData(this.helpers.returnJsonArray(rows), {
						itemData: { item: i },
					}),
				);
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
					continue;
				}
				// Both constructors hand back an error that is already wrapped.
				if (error instanceof NodeApiError) throw new NodeApiError(this.getNode(), error as unknown as JsonObject);
				throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
			}
		}

		return [returnData];
	}
}

/** Default Idempotency-Key: one per execution, node and item, so n8n's retries never pay twice. */
function idempotencyKey(this: IExecuteFunctions, options: IDataObject, i: number, action: string): string {
	const custom = ((options.idempotencyKey as string | undefined) ?? '').trim();
	if (custom) return custom;
	return `n8n:${this.getExecutionId()}:${this.getNode().id}:${action}:${i}`;
}

async function executeSearch(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<IDataObject | IDataObject[]> {
	if (operation === 'get') {
		const searchId = this.getNodeParameter('searchId', i) as number;
		return await apiRequest.call(this, 'GET', `/searches/${searchId}`, { itemIndex: i });
	}

	if (operation === 'getAll') {
		const returnAll = this.getNodeParameter('returnAll', i) as boolean;
		const limit = returnAll ? 0 : (this.getNodeParameter('limit', i) as number);
		const filters = compact(this.getNodeParameter('searchFilters', i, {}) as IDataObject);
		return await apiRequestAllItems.call(this, '/searches', filters, returnAll, limit, i);
	}

	const options = this.getNodeParameter('searchOptions', i, {}) as IDataObject;
	const maxLeads = this.getNodeParameter('maxLeads', i) as number;

	if (operation === 'more') {
		const searchId = this.getNodeParameter('searchId', i) as number;
		const body: IDataObject = {
			max_leads: maxLeads,
			only_without_website: options.onlyWithoutWebsite ?? false,
			include_pagespeed: options.includePagespeed ?? false,
			language: options.language ?? 'en',
		};
		return await apiRequest.call(this, 'POST', `/searches/${searchId}/more`, {
			body,
			headers: { 'Idempotency-Key': idempotencyKey.call(this, options, i, `more:${searchId}`) },
			itemIndex: i,
		});
	}

	// start
	const niches = splitList(this.getNodeParameter('niches', i) as string);
	if (niches.length < 1 || niches.length > 5) {
		throw new NodeOperationError(this.getNode(), 'Enter between one and five niches, separated by commas.', {
			itemIndex: i,
		});
	}
	let areaIds: string[];
	let location: IDataObject | undefined;
	if ((this.getNodeParameter('locationBy', i) as string) === 'areaIds') {
		areaIds = splitList(this.getNodeParameter('areaIds', i) as string);
	} else {
		const city = (this.getNodeParameter('city', i) as string).trim();
		const qs = compact({
			city,
			state: (this.getNodeParameter('state', i, '') as string).trim(),
			country: (this.getNodeParameter('country', i, 'US') as string).trim().toUpperCase(),
		});
		const areas = ((await apiRequest.call(this, 'GET', '/locations', { qs, itemIndex: i })).data ??
			[]) as IDataObject[];
		if (!areas.length) {
			throw new NodeOperationError(
				this.getNode(),
				`No search area found for "${city}". Check the city name, state and country code.`,
				{ itemIndex: i },
			);
		}
		location = areas[0];
		areaIds = [areas[0].area_id as string];
	}

	const body: IDataObject = {
		niches,
		area_ids: areaIds,
		max_leads: maxLeads,
		only_without_website: options.onlyWithoutWebsite ?? false,
		only_with_email: options.onlyWithEmail ?? false,
		include_pagespeed: options.includePagespeed ?? false,
		language: options.language ?? 'en',
	};
	const search = await apiRequest.call(this, 'POST', '/searches', {
		body,
		headers: { 'Idempotency-Key': idempotencyKey.call(this, options, i, 'start') },
		itemIndex: i,
	});
	return location ? { ...search, matched_area: location } : search;
}

async function executeLead(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<IDataObject | IDataObject[]> {
	if (operation === 'getAll') {
		const returnAll = this.getNodeParameter('returnAll', i) as boolean;
		const limit = returnAll ? 0 : (this.getNodeParameter('limit', i) as number);
		const filters = compact(this.getNodeParameter('leadFilters', i, {}) as IDataObject);
		return await apiRequestAllItems.call(this, '/leads', filters, returnAll, limit, i);
	}

	const placeId = this.getNodeParameter('placeId', i) as string;
	if (operation === 'get') {
		return await apiRequest.call(this, 'GET', placePath('/leads', placeId), { itemIndex: i });
	}
	if (operation === 'setStatus') {
		const status = this.getNodeParameter('status', i) as string;
		return await apiRequest.call(this, 'PATCH', placePath('/leads', placeId), {
			body: { status },
			itemIndex: i,
		});
	}
	// outreachMessage
	const body = compact(this.getNodeParameter('outreachOptions', i, {}) as IDataObject);
	return await apiRequest.call(this, 'POST', placePath('/leads', placeId, '/outreach-message'), {
		body,
		itemIndex: i,
	});
}
