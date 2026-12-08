import type { AuthSession, User } from '@/types'
import { ApiError, apiRequest, setAuthToken } from './api'

export interface SignInPayload {
  email: string
  password: string
}

export interface SignUpPayload {
  fullName: string
  email: string
  password: string
}

interface BackendUser {
  id: string
  full_name: string
  email: string
  created_at?: string
}

interface BackendAuthResponse {
  access_token: string
  token_type: string
  expires_in: number
  user: BackendUser
}

function getInitials(nameOrEmail: string): string {
  const parts = nameOrEmail.trim().split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return nameOrEmail.slice(0, 2).toUpperCase() || 'NF'
}

function mapBackendUser(user: BackendUser): User {
  const fullName = user.full_name || user.email.split('@')[0] || 'NeuralForge User'
  return {
    id: user.id,
    fullName,
    email: user.email,
    avatarInitials: getInitials(fullName),
    createdAt: user.created_at,
  }
}

/**
 * Registers a new account via FastAPI POST /api/auth/signup.
 */
export async function signup(payload: SignUpPayload): Promise<AuthSession> {
  const response = await apiRequest<BackendAuthResponse>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({
      full_name: payload.fullName,
      email: payload.email,
      password: payload.password,
    }),
  })

  setAuthToken(response.access_token || null)
  return {
    user: mapBackendUser(response.user),
  }
}

/**
 * Authenticates via FastAPI POST /api/auth/login.
 */
export async function login(payload: SignInPayload): Promise<AuthSession> {
  const response = await apiRequest<BackendAuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: payload.email,
      password: payload.password,
    }),
  })

  setAuthToken(response.access_token || null)
  return {
    user: mapBackendUser(response.user),
  }
}

/**
 * Verifies the current authenticated session via FastAPI GET /api/auth/me.
 */
export async function fetchCurrentUser(): Promise<AuthSession | null> {
  try {
    const user = await apiRequest<BackendUser>('/api/auth/me', {
      method: 'GET',
    })
    return {
      user: mapBackendUser(user),
    }
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      setAuthToken(null)
      return null
    }
    throw err
  }
}

/**
 * Clears the backend HttpOnly auth cookie and local session token.
 */
export async function logout(): Promise<void> {
  try {
    await apiRequest<{ message: string }>('/api/auth/logout', {
      method: 'POST',
    })
  } catch {
    // Even if backend is temporarily unreachable, clear client token state
  } finally {
    setAuthToken(null)
  }
}
