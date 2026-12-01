import {
	NodeApiError,
	type IDataObject,
	type IExecuteFunctions,
	type IHookFunctions,
	type IHttpRequestMethods,
	type IHttpRequestOptions,
	type ILoadOptionsFunctions,
	type IPollFunctions,
	type JsonObject,
} from 'n8n-workflow';

export const API_BASE_URL = 'https://api.leadwebia.com/api';
export const CREDENTIAL_NAME = 'leadWebiaApi';

type Context = IExecuteFunctions | IHookFunctions | ILoadOptionsFunctions | IPollFunctions;

interface RequestExtras {
	qs?: IDataObject;
	body?: IDataObject;
	headers?: IDataObject;
	timeout?: number;
	itemIndex?: number;
}

/**
 * The API answers every error as {"error": {"code", "message", "status", "request_id"}};
 * surface its message and code instead of a generic "Request failed".
 */
function toNodeError(ctx: Context, error: unknown, itemIndex?: number): NodeApiError {
	type HttpError = JsonObject & { response?: { body?: unknown; data?: unknown } };
	const err = error as HttpError & { cause?: HttpError };
	let body: unknown =
		err.response?.body ??
		err.response?.data ??
		err.cause?.response?.body ??
		err.cause?.response?.data;
	if (typeof body === 'string') {
		try {
			body = JSON.parse(body);
		} catch {
			// not JSON: keep n8n's own message
		}
	}
	const apiError = (body as IDataObject | undefined)?.error as IDataObject | undefined;
	const detail = (body as IDataObject | undefined)?.detail;
	const message =
		(apiError?.message as string | undefined) ??
		(typeof detail === 'string' ? detail : undefined);
	const description = apiError
		? `Error code: ${apiError.code as string}${apiError.request_id ? ` (request ${apiError.request_id as string})` : ''}`
		: undefined;
	if (error instanceof NodeApiError) {
		// n8n's authenticated request helper already wrapped it with a generic
		// message per HTTP status; replace that with the API's own text.
		if (message) error.message = message;
		if (description) error.description = description;
		return error;
	}
	return new NodeApiError(ctx.getNode(), err, {
		...(message ? { message } : {}),
		...(description ? { description } : {}),
		...(itemIndex !== undefined ? { itemIndex } : {}),
	});
}

/** A call to the public API v1 (`/api/v1…`) with the LeadWebia API credential. */
export async function apiRequest(
	this: Context,
	method: IHttpRequestMethods,
	path: string,
	extras: RequestExtras = {},
): Promise<IDataObject> {
	const options: IHttpRequestOptions = {
		method,
		baseURL: `${API_BASE_URL}/v1`,
		url: path,
		headers: { Accept: 'application/json', ...(extras.headers ?? {}) },
		qs: extras.qs,
		body: extras.body,
		json: true,
		timeout: extras.timeout,
	};
	try {
		return (await this.helpers.httpRequestWithAuthentication.call(
			this,
			CREDENTIAL_NAME,
			options,
		)) as IDataObject;
	} catch (error) {
		throw toNodeError(this, error, extras.itemIndex);
	}
}

/** A call to the free public website tools (`/api/tools…`), which need no account. */
export async function toolsRequest(
	this: IExecuteFunctions,
	path: string,
	url: string,
	itemIndex: number,
	timeout?: number,
): Promise<IDataObject> {
	try {
		return (await this.helpers.httpRequest({
			method: 'POST',
			baseURL: `${API_BASE_URL}/tools`,
			url: path,
			headers: { Accept: 'application/json' },
			body: { url },
			json: true,
			timeout,
		})) as IDataObject;
	} catch (error) {
		throw toNodeError(this, error, itemIndex);
	}
}

/** Follows `next_offset` of an offset list (`{data, next_offset, has_more}`) until `limit` items. */
export async function apiRequestAllItems(
	this: IExecuteFunctions,
	path: string,
	qs: IDataObject,
	returnAll: boolean,
	limit: number,
	itemIndex: number,
): Promise<IDataObject[]> {
	const items: IDataObject[] = [];
	let offset = 0;
	const want = returnAll ? Infinity : limit;
	for (;;) {
		const pageSize = Math.min(100, want - items.length);
		const page = await apiRequest.call(this, 'GET', path, {
			qs: { ...qs, limit: pageSize, offset },
			itemIndex,
		});
		items.push(...((page.data as IDataObject[]) ?? []));
		const next = page.next_offset as number | null | undefined;
		if (!page.has_more || next === null || next === undefined || items.length >= want) break;
		offset = next;
	}
	return items;
}

/** Splits a comma or newline separated list, dropping empty entries. */
export function splitList(value: string): string[] {
	return value
		.split(/[,\n]/)
		.map((part) => part.trim())
		.filter((part) => part.length > 0);
}
