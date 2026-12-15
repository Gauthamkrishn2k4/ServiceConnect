import type { ApiResponse, ApiSuccess, FieldError } from '@/types';

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly fieldErrors: FieldError[] = [],
  ) {
    super(message);
    this.name = 'ApiClientError';
  }

  /** { fieldName: message } for showing server-side validation errors next to inputs. */
  get fieldMap(): Record<string, string> {
    const map: Record<string, string> = {};
    for (const e of this.fieldErrors) if (!(e.path in map)) map[e.path] = e.message;
    return map;
  }
}

export type Query = Record<string, string | number | boolean | undefined | null>;

export function buildQuery(query?: Query): string {
  const params = new URLSearchParams();
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export async function handleResponse<T>(res: Response): Promise<ApiSuccess<T>> {
  let json: ApiResponse<T> | null = null;
  try {
    json = (await res.json()) as ApiResponse<T>;
  } catch {
    // non-JSON body (e.g. a proxy error page)
  }
  if (!res.ok || json === null || json.success === false) {
    const failure = json !== null && json.success === false ? json : null;
    throw new ApiClientError(
      failure?.message ?? `Request failed (${res.status})`,
      res.status,
      failure?.code,
      failure?.errors ?? [],
    );
  }
  return json;
}
