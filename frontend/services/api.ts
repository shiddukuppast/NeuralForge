export const API_BASE_URL =
  (
    process.env.NEXT_PUBLIC_API_BASE ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    'http://127.0.0.1:8000'
  ).replace(/\/$/, '')

const TOKEN_SESSION_KEY = 'neuralforge_access_token'
let inMemoryToken: string | null = null

export class ApiError extends Error {
  status: number
  isNetworkError: boolean

  constructor(message: string, status = 0, isNetworkError = false) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.isNetworkError = isNetworkError
  }
}

export function setAuthToken(token: string | null): void {
  inMemoryToken = token
  if (typeof window === 'undefined') return
  try {
    // Clean up any legacy localStorage token from prior builds
    localStorage.removeItem('neuralforge_session')
    if (token) {
      sessionStorage.setItem(TOKEN_SESSION_KEY, token)
    } else {
      sessionStorage.removeItem(TOKEN_SESSION_KEY)
    }
  } catch {
    // ignore storage errors
  }
}

export function getStoredToken(): string | null {
  if (inMemoryToken) return inMemoryToken
  if (typeof window === 'undefined') return null
  try {
    const token = sessionStorage.getItem(TOKEN_SESSION_KEY)
    inMemoryToken = token
    return token
  } catch {
    return null
  }
}

function extractErrorDetail(data: unknown, fallback: string): string {
  if (!data || typeof data !== 'object') return fallback
  const record = data as { detail?: unknown; message?: unknown }
  if (typeof record.detail === 'string' && record.detail.trim()) {
    return record.detail
  }
  if (Array.isArray(record.detail) && record.detail.length > 0) {
    const messages = record.detail
      .map((item) => {
        if (item && typeof item === 'object' && 'msg' in item) {
          const msg = String((item as { msg: unknown }).msg)
          return msg.replace(/^Value error,\s*/i, '')
        }
        return ''
      })
      .filter(Boolean)
    if (messages.length > 0) return messages.join(' ')
  }
  if (typeof record.message === 'string' && record.message.trim()) {
    return record.message
  }
  return fallback
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`
  const token = getStoredToken()

  const headers = new Headers(options.headers)
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (!headers.has('X-Requested-With')) {
    headers.set('X-Requested-With', 'XMLHttpRequest')
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(url, {
      ...options,
      credentials: 'include',
      headers,
    })
  } catch {
    throw new ApiError(
      `Unable to reach NeuralForge backend at ${API_BASE_URL}. Ensure the FastAPI server is running.`,
      0,
      true,
    )
  }

  if (!response.ok) {
    let detail = `Request failed with status ${response.status}`
    try {
      const data: unknown = await response.json()
      detail = extractErrorDetail(data, detail)
    } catch {
      // keep default detail
    }
    throw new ApiError(detail, response.status, false)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}
