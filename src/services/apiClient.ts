import { auth } from './firebase';

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code = 'API_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { requireAuth?: boolean } = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  if (options.requireAuth || auth.currentUser) {
    const token = await auth.currentUser?.getIdToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    } else if (options.requireAuth) {
      throw new ApiError('Please sign in to continue.', 401, 'UNAUTHENTICATED');
    }
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let payload: { error?: string; code?: string } = {};
    try {
      payload = (await response.json()) as { error?: string; code?: string };
    } catch {
      payload = {};
    }
    throw new ApiError(
      payload.error || `Request failed with status ${response.status}`,
      response.status,
      payload.code || 'REQUEST_FAILED'
    );
  }

  return (await response.json()) as T;
}
