// Same-origin API client. Session cookies and the CSRF header are added in Phase 1.

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`/api${path}`, {
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
  })
  const body = await res.json().catch(() => null)
  if (!res.ok && body === null) {
    throw new ApiError(`Request failed (${res.status})`, res.status)
  }
  return body as T
}
