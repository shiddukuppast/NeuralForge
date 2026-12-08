'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import {
  fetchCurrentUser,
  login,
  logout,
  signup,
  type SignInPayload,
  type SignUpPayload,
} from '@/services/auth'
import type { AuthSession, User } from '@/types'

interface AuthContextValue {
  session: AuthSession | null
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  signIn: (payload: SignInPayload) => Promise<void>
  signUp: (payload: SignUpPayload) => Promise<void>
  signOut: () => Promise<void>
  refreshSession: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const verifySession = useCallback(async () => {
    try {
      const active = await fetchCurrentUser()
      setSession(active)
    } catch {
      // Backend unreachable or network error: leave session unauthenticated
      setSession(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void verifySession()
  }, [verifySession])

  const handleSignIn = useCallback(async (payload: SignInPayload) => {
    const authSession = await login(payload)
    setSession(authSession)
  }, [])

  const handleSignUp = useCallback(async (payload: SignUpPayload) => {
    const authSession = await signup(payload)
    setSession(authSession)
  }, [])

  const handleSignOut = useCallback(async () => {
    await logout()
    setSession(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        isLoading,
        isAuthenticated: Boolean(session),
        signIn: handleSignIn,
        signUp: handleSignUp,
        signOut: handleSignOut,
        refreshSession: verifySession,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
