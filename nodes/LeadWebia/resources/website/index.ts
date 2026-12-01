import type { INodeProperties } from 'n8n-workflow';

const showOnlyForWebsite = {
	resource: ['website'],
};

// Every operation posts { url } to one of LeadWebia's free public tool
// endpoints (https://leadwebia.com/tools). No account or API key is needed;
// the API limits requests per IP address.
export const websiteDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: showOnlyForWebsite,
		},
		options: [
			{
				name: 'Check SSL',
				value: 'checkSsl',
				action: 'Check the SSL certificate of a website',
				description: 'Get issuer, validity dates, days remaining and TLS version of the certificate',
			},
			{
				name: 'Detect Technology',
				value: 'detectTechnology',
				action: 'Detect the technology of a website',
				description:
					'Detect the CMS (with version), server, analytics, ad pixels and other technologies a website uses',
			},
			{
				name: 'Find Contacts',
				value: 'findContacts',
				action: 'Find the contacts of a website',
				description:
					'Find the emails, phone numbers and social profiles a website publishes on its home and contact pages',
			},
			{
				name: 'Grade',
				value: 'grade',
				action: 'Grade a website',
				description:
					'Grade a website with Google PageSpeed (mobile and desktop), Core Web Vitals, CMS and SSL. Takes up to a minute.',
			},
		],
		default: 'findContacts',
	},
	{
		displayName: 'Website URL',
		name: 'url',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. example.com',
		description: 'The website to analyze. The https:// prefix is optional.',
		displayOptions: {
			show: showOnlyForWebsite,
		},
	},
	{
		displayName:
			'Website operations use LeadWebia\'s free public tools: no account is needed, and requests are limited per IP address',
		name: 'websiteNotice',
		type: 'notice',
		default: '',
		displayOptions: {
			show: showOnlyForWebsite,
		},
	},
];
