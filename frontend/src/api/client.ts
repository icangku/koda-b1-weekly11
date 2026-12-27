import { getSession, reportExpired } from '../auth/session'

const BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'
).replace(/\/+$/, '')

export class ApiError extends Error {
  /** HTTP status, or 0 when the server could not be reached. */
  readonly status: number
  readonly code: string
  /** Validation messages by request field. */
  readonly fieldErrors: Record<string, string>

  constructor(
    status: number,
    code: string,
    message: string,
    fieldErrors: Record<string, string> = {},
  ) {
    super(message)
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors
  }
}

/** Text to show for a failed request. */
export function errorMessage(error: unknown) {
  if (!(error instanceof ApiError))
    return 'Something went wrong. Please try again.'
  const fields = Object.values(error.fieldErrors)
  return fields.length ? fields.join(' ') : error.message
}

export type Query = Record<
  string,
  string | number | boolean | null | undefined
>

interface Options {
  query?: Query
  /** Sent as JSON, or as a form when it is FormData. */
  body?: unknown
}

const unreachable = () =>
  new ApiError(
    0,
    'NETWORK_ERROR',
    'The server can’t be reached. Check your connection and try again.',
  )

async function send(method: string, path: string, { query, body }: Options) {
  const params = new URLSearchParams()
  for (const [name, value] of Object.entries(query ?? {}))
    if (value !== undefined && value !== null && value !== '')
      params.set(name, String(value))

  const session = getSession()
  const headers = new Headers()
  const isForm = body instanceof FormData
  if (body !== undefined && !isForm)
    headers.set('Content-Type', 'application/json')

  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}${params.size ? `?${params}` : ''}`, {
      method,
      headers,
      // Sends the HttpOnly cookie with the token.
      credentials: 'include',
      body: isForm ? body : body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw unreachable()
  }
  if (response.ok) return response

  if (response.status === 401 && session) reportExpired(session)
  const error = await response.json().catch(() => null)
  throw new ApiError(
    response.status,
    error?.code ?? 'UNKNOWN_ERROR',
    error?.message ?? `The request failed (${response.status}).`,
    error?.fieldErrors,
  )
}

async function request<T>(method: string, path: string, options: Options = {}) {
  const response = await send(method, path, options)
  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}

export const api = {
  get: <T>(path: string, query?: Query) => request<T>('GET', path, { query }),
  post: <T>(path: string, body?: unknown) =>
    request<T>('POST', path, { body }),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, { body }),
  patch: <T>(path: string, query?: Query) =>
    request<T>('PATCH', path, { query }),
}

/** Downloads a file and saves it in the browser; returns its name. */
export async function download(path: string, query?: Query, name?: string) {
  const response = await send('GET', path, { query })
  let blob: Blob
  try {
    blob = await response.blob()
  } catch {
    // The connection was lost halfway
    throw unreachable()
  }
  const fileName =
    name ??
    response.headers
      .get('Content-Disposition')
      ?.match(/filename="?([^";]+)"?/)?.[1] ??
    'download'

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return fileName
}
