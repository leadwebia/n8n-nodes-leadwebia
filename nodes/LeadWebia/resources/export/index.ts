import type { INodeProperties } from 'n8n-workflow';
import { websiteFilterOptions } from '../lead';

export const exportDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['export'] } },
		options: [
			{
				name: 'Create CSV',
				value: 'create',
				action: 'Export leads to a CSV file',
				description:
					'Export up to 5,000 leads to CSV and get a download link (paid plan or credit pack needed)',
			},
		],
		default: 'create',
	},
	{
		displayName: 'Leads From',
		name: 'exportBy',
		type: 'options',
		options: [
			{ name: 'Search', value: 'search', description: 'Every lead of one search' },
			{ name: 'Place IDs', value: 'placeIds', description: 'A list of leads' },
		],
		default: 'search',
		displayOptions: { show: { resource: ['export'] } },
	},
	{
		displayName: 'Search ID',
		name: 'searchId',
		type: 'number',
		required: true,
		default: 0,
		displayOptions: { show: { resource: ['export'], exportBy: ['search'] } },
	},
	{
		displayName: 'Place IDs',
		name: 'placeIds',
		type: 'string',
		required: true,
		default: '',
		description: 'Place IDs of the leads, separated by commas',
		displayOptions: { show: { resource: ['export'], exportBy: ['placeIds'] } },
	},
	{
		displayName: 'Website',
		name: 'website',
		type: 'options',
		options: websiteFilterOptions,
		default: 'any',
		description: 'Export only the leads with or without a website',
		displayOptions: { show: { resource: ['export'] } },
	},
];
