import type { INodeProperties } from 'n8n-workflow';

const show = (operation: string[]) => ({ show: { resource: ['search'], operation } });

export const searchDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['search'] } },
		options: [
			{
				name: 'Get',
				value: 'get',
				action: 'Get a search',
				description: 'Get the status and progress of a search',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many searches',
				description: 'List your searches, newest first',
			},
			{
				name: 'Load More Results',
				value: 'more',
				action: 'Load more results for a search',
				description:
					'Find more businesses in the same area and niches. Reserves one credit per business requested.',
			},
			{
				name: 'Start',
				value: 'start',
				action: 'Start a lead search',
				description:
					'Search Google Maps for businesses of one or more niches in a city. Reserves one credit per business requested; unused credits are returned.',
			},
		],
		default: 'start',
	},

	// ── Start ───────────────────────────────────────────────────────────────
	{
		displayName: 'Niches',
		name: 'niches',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. plumber, roofing contractor',
		description: 'One to five business types as you would search them on Google Maps, separated by commas',
		displayOptions: show(['start']),
	},
	{
		displayName: 'Location By',
		name: 'locationBy',
		type: 'options',
		options: [
			{
				name: 'City',
				value: 'city',
				description: 'Search the best matching area for a city name',
			},
			{
				name: 'Area IDs',
				value: 'areaIds',
				description: 'Use area IDs from the Location → Find operation',
			},
		],
		default: 'city',
		displayOptions: show(['start']),
	},
	{
		displayName: 'City',
		name: 'city',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. Austin',
		displayOptions: { show: { resource: ['search'], operation: ['start'], locationBy: ['city'] } },
	},
	{
		displayName: 'State',
		name: 'state',
		type: 'string',
		default: '',
		placeholder: 'e.g. Texas',
		description: 'State or region, to tell apart cities with the same name',
		displayOptions: { show: { resource: ['search'], operation: ['start'], locationBy: ['city'] } },
	},
	{
		displayName: 'Country Code',
		name: 'country',
		type: 'string',
		default: 'US',
		description: 'Two-letter ISO code of the country, e.g. US, GB, CA',
		displayOptions: { show: { resource: ['search'], operation: ['start'], locationBy: ['city'] } },
	},
	{
		displayName: 'Area IDs',
		name: 'areaIds',
		type: 'string',
		required: true,
		default: '',
		description: 'One to twenty area IDs separated by commas',
		displayOptions: { show: { resource: ['search'], operation: ['start'], locationBy: ['areaIds'] } },
	},

	// ── Get / Load more ─────────────────────────────────────────────────────
	{
		displayName: 'Search ID',
		name: 'searchId',
		type: 'number',
		required: true,
		default: 0,
		description: 'The ID of the search (search_id)',
		displayOptions: show(['get', 'more']),
	},

	// ── Start / Load more ───────────────────────────────────────────────────
	{
		displayName: 'Max Leads',
		name: 'maxLeads',
		type: 'number',
		required: true,
		typeOptions: { minValue: 1, maxValue: 1000 },
		default: 25,
		description:
			'How many businesses to deliver. Reserves this many credits; you are charged one per business delivered.',
		displayOptions: show(['start', 'more']),
	},
	{
		displayName: 'Options',
		name: 'searchOptions',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: show(['start', 'more']),
		options: [
			{
				displayName: 'Idempotency Key',
				name: 'idempotencyKey',
				type: 'string',
				default: '',
				description:
					'Sending the same key again returns the same search instead of starting (and paying for) a new one. By default the node uses the execution ID, node and item, so a retry never pays twice.',
			},
			{
				displayName: 'Include PageSpeed',
				name: 'includePagespeed',
				type: 'boolean',
				default: false,
				description: 'Whether to also run Google PageSpeed on each website (slower, no extra credits)',
			},
			{
				displayName: 'Language',
				name: 'language',
				type: 'options',
				options: [
					{ name: 'English', value: 'en' },
					{ name: 'Spanish', value: 'es' },
				],
				default: 'en',
				description: 'Language of the search results and AI texts',
			},
			{
				displayName: 'Only With Email',
				name: 'onlyWithEmail',
				type: 'boolean',
				default: false,
				description:
					'Whether to deliver only businesses with an email (one credit per business delivered with an email). Only for Start; not together with Only Without Website.',
			},
			{
				displayName: 'Only Without Website',
				name: 'onlyWithoutWebsite',
				type: 'boolean',
				default: false,
				description: 'Whether to deliver only businesses without a website of their own',
			},
		],
	},

	// ── Get many ────────────────────────────────────────────────────────────
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		description: 'Whether to return all results or only up to a given limit',
		displayOptions: show(['getAll']),
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		description: 'Max number of results to return',
		displayOptions: { show: { resource: ['search'], operation: ['getAll'], returnAll: [false] } },
	},
	{
		displayName: 'Filters',
		name: 'searchFilters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: show(['getAll']),
		options: [
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Completed', value: 'completed' },
					{ name: 'Delivered', value: 'delivered' },
					{ name: 'Failed', value: 'failed' },
					{ name: 'Queued', value: 'queued' },
					{ name: 'Running', value: 'running' },
				],
				default: 'completed',
			},
		],
	},
];
