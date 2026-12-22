import { API_KEY } from './config';
import { getSchool } from './school';

export class ApiError extends Error {
  statusCode?: number;
  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
  }
}

export type ApiResponse = {
  statusCode: number;
  status: boolean;
  error: unknown;
  message: string;
  [key: string]: any;
};

type FormFile = { uri: string; name: string; type: string };
type FormValue = string | number | null | undefined | FormFile | FormFile[];

/** POST multipart/form-data to an apicontroller endpoint (as in the Postman collection). */
export async function apiPost<T = ApiResponse>(
  endpoint: string,
  fields: Record<string, FormValue> = {},
): Promise<T> {
  const form = new FormData();
  Object.entries(fields).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (Array.isArray(v)) v.forEach(f => form.append(k, f as any));
    else form.append(k, typeof v === 'object' ? (v as any) : String(v));
  });

  const school = getSchool();
  if (!school) throw new ApiError('School not selected. Please enter your school code.');

  let res: Response;
  try {
    res = await fetch(`${school.apiBase}/${endpoint}`, {
      method: 'POST',
      headers: { 'X-API-KEY': API_KEY, Accept: 'application/json' },
      body: form,
    });
  } catch {
    throw new ApiError('Network error. Please check your connection.');
  }

  let json: any;
  try {
    json = await res.json();
  } catch {
    throw new ApiError(`Unexpected server response (${res.status}).`, res.status);
  }
  if (!res.ok || json?.status === false) {
    throw new ApiError(json?.message || 'Request failed.', json?.statusCode ?? res.status);
  }
  return json as T;
}
