import type { INodeProperties } from 'n8n-workflow';

export const accountDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['account'] } },
		options: [
			{
				name: 'Get',
				value: 'get',
				action: 'Get account plan and credits',
				description: 'Get the plan, credit balance and connected integrations of the account',
			},
		],
		default: 'get',
	},
];

export const locationDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['location'] } },
		options: [
			{
				name: 'Find',
				value: 'find',
				action: 'Find search areas for a city',
				description: 'Find the search areas (area IDs) for a city, to use when starting a search',
			},
		],
		default: 'find',
	},
	{
		displayName: 'City',
		name: 'city',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. Austin',
		displayOptions: { show: { resource: ['location'], operation: ['find'] } },
	},
	{
		displayName: 'State',
		name: 'state',
		type: 'string',
		default: '',
		placeholder: 'e.g. Texas',
		description: 'State or region, to tell apart cities with the same name',
		displayOptions: { show: { resource: ['location'], operation: ['find'] } },
	},
	{
		displayName: 'Country Code',
		name: 'country',
		type: 'string',
		default: 'US',
		description: 'Two-letter ISO code of the country, e.g. US, GB, CA',
		displayOptions: { show: { resource: ['location'], operation: ['find'] } },
	},
];
