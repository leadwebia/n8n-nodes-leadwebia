import type { INodeProperties } from 'n8n-workflow';

const show = (operation: string[]) => ({ show: { resource: ['report'], operation } });

export const reportDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['report'] } },
		options: [
			{
				name: 'Create',
				value: 'create',
				action: 'Create a prospect report',
				description:
					'Start an SEO and website audit report of a lead (costs report credits; an existing report is returned free). Use the Report Ready trigger or Get to read it when done.',
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get a prospect report',
				description: 'Get the grade, score and summary of a prospect report',
			},
		],
		default: 'create',
	},
	{
		displayName: 'Place ID',
		name: 'placeId',
		type: 'string',
		required: true,
		default: '',
		description: 'The Google Maps place ID of the business (place_id)',
		displayOptions: { show: { resource: ['report'] } },
	},
	{
		displayName: 'Rebuild Old Report',
		name: 'refresh',
		type: 'boolean',
		default: false,
		description: 'Whether to rebuild a report older than 30 days (charged again)',
		displayOptions: show(['create']),
	},
	{
		displayName: 'Full Report',
		name: 'full',
		type: 'boolean',
		default: false,
		description: 'Whether to return the whole report data instead of the summary',
		displayOptions: show(['get']),
	},
];
