/**
 * Same-origin JSON API client.
 * - Sends the session cookie (same origin) and the CSRF token on every state-changing call.
 * - On a stale CSRF token (419) it fetches a fresh one and retries once.
 * - Notifies listeners on 401 so the app can return to the sign-in page.
 */

export type FieldErrors = Record<string, string>

export class ApiError extends Error {
  readonly status: number
  readonly code: string | null
  readonly fieldErrors: FieldErrors

  constructor(message: string, status: number, code: string | null = null, fieldErrors: FieldErrors = {}) {
    super(message)
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors
  }
}

let csrfToken: string | null = null
const unauthorizedListeners = new Set<() => void>()

export function setCsrfToken(token: string | null | undefined) {
  if (token) csrfToken = token
}

export function onUnauthorized(listener: () => void): () => void {
  unauthorizedListeners.add(listener)
  return () => unauthorizedListeners.delete(listener)
}

async function ensureCsrf(): Promise<string> {
  if (csrfToken) return csrfToken
  const res = await raw<{ csrf_token: string }>('GET', '/auth/csrf')
  csrfToken = res.csrf_token
  return csrfToken
}

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

async function raw<T>(method: Method, path: string, body?: unknown, extraHeaders: Record<string, string> = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json', ...extraHeaders }
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError('Cannot reach the server. Check your internet connection and try again.', 0, 'network')
  }

  const data = (await res.json().catch(() => null)) as Record<string, unknown> | null
  if (!res.ok) {
    const message = typeof data?.message === 'string' ? data.message : `The server returned an error (${res.status}).`
    throw new ApiError(
      message,
      res.status,
      typeof data?.code === 'string' ? data.code : null,
      (data?.errors as FieldErrors | undefined) ?? {},
    )
  }
  if (data && typeof data.csrf_token === 'string') csrfToken = data.csrf_token
  return (data ?? {}) as T
}

async function request<T>(method: Method, path: string, body?: unknown, headers?: Record<string, string>): Promise<T> {
  const stateChanging = method !== 'GET'
  const attempt = async () =>
    raw<T>(method, path, body, stateChanging ? { 'X-CSRF-Token': await ensureCsrf(), ...headers } : headers)

  try {
    return await attempt()
  } catch (err) {
    if (err instanceof ApiError && err.status === 419 && stateChanging) {
      csrfToken = null // session rotated or expired: get a fresh token and retry once
      return attempt()
    }
    if (err instanceof ApiError && err.status === 401 && !path.startsWith('/auth/login')) {
      unauthorizedListeners.forEach((fn) => fn())
    }
    throw err
  }
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body: unknown = {}, headers?: Record<string, string>) => request<T>('POST', path, body, headers),
  put: <T>(path: string, body: unknown = {}) => request<T>('PUT', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
}
