import type { AuthSession, User } from '@/types'
import { ApiError, apiRequest } from './api'

const SESSION_STORAGE_KEY = 'neuralforge_session'

export interface SignInPayload {
  email: string
  password: string
}

export interface SignUpPayload {
  fullName: string
  email: string
  password: string
}

function getInitials(nameOrEmail: string): string {
  const parts = nameOrEmail.trim().split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return nameOrEmail.slice(0, 2).toUpperCase() || 'NF'
}

export function getSavedSession(): AuthSession | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as AuthSession
  } catch {
    return null
  }
}

export function saveSession(session: AuthSession): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
}

export function clearSession(): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(SESSION_STORAGE_KEY)
}

export function createDemoSession(overrides?: Partial<User>): AuthSession {
  const fullName = overrides?.fullName || 'NeuralForge User'
  const email = overrides?.email || 'demo@neuralforge.local'
  const session: AuthSession = {
    user: {
      id: overrides?.id || 'local-demo-user',
      fullName,
      email,
      avatarInitials: getInitials(fullName),
      createdAt: new Date().toISOString(),
    },
    token: 'mock-local-session-token',
    isDemo: true,
  }
  saveSession(session)
  return session
}

/**
 * Authenticates via FastAPI POST /api/auth/login.
 * Falls back to a local frontend mock session when the backend is not yet connected.
 */
export async function login(payload: SignInPayload): Promise<{
  session: AuthSession
  usedMockFallback: boolean
}> {
  try {
    const response = await apiRequest<{
      access_token?: string
      token?: string
      user?: { id?: string; full_name?: string; fullName?: string; email?: string }
    }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    })

    const fullName =
      response.user?.fullName ||
      response.user?.full_name ||
      payload.email.split('@')[0] ||
      'NeuralForge User'

    const session: AuthSession = {
      user: {
        id: response.user?.id || 'api-user',
        fullName,
        email: response.user?.email || payload.email,
        avatarInitials: getInitials(fullName),
      },
      token: response.access_token || response.token || '',
      isDemo: false,
    }
    saveSession(session)
    return { session, usedMockFallback: false }
  } catch (err) {
    if (err instanceof ApiError && err.isNetworkError) {
      const displayName = payload.email.split('@')[0] || 'NeuralForge User'
      const session = createDemoSession({
        fullName: displayName,
        email: payload.email,
      })
      return { session, usedMockFallback: true }
    }
    throw err
  }
}

/**
 * Registers via FastAPI POST /api/auth/signup.
 * Falls back to a local frontend mock session when the backend is not yet connected.
 */
export async function signup(payload: SignUpPayload): Promise<{
  session: AuthSession
  usedMockFallback: boolean
}> {
  try {
    const response = await apiRequest<{
      access_token?: string
      token?: string
      user?: { id?: string; full_name?: string; fullName?: string; email?: string }
    }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({
        full_name: payload.fullName,
        email: payload.email,
        password: payload.password,
      }),
    })

    const fullName =
      response.user?.fullName || response.user?.full_name || payload.fullName
    const session: AuthSession = {
      user: {
        id: response.user?.id || 'api-user',
        fullName,
        email: response.user?.email || payload.email,
        avatarInitials: getInitials(fullName),
      },
      token: response.access_token || response.token || '',
      isDemo: false,
    }
    saveSession(session)
    return { session, usedMockFallback: false }
  } catch (err) {
    if (err instanceof ApiError && err.isNetworkError) {
      const session = createDemoSession({
        fullName: payload.fullName,
        email: payload.email,
      })
      return { session, usedMockFallback: true }
    }
    throw err
  }
}
