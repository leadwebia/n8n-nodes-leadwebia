import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class LeadWebiaApi implements ICredentialType {
	name = 'leadWebiaApi';

	displayName = 'LeadWebia API';

	icon: Icon = { light: 'file:../nodes/LeadWebia/leadwebia.svg', dark: 'file:../nodes/LeadWebia/leadwebia.dark.svg' };

	documentationUrl = 'https://leadwebia.com/docs/api';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			placeholder: 'lw_live_…',
			description:
				'Create a key in LeadWebia under Integrations → API (https://leadwebia.com/integrations?i=api)',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.leadwebia.com/api/v1',
			url: '/me',
			method: 'GET',
		},
	};
}
