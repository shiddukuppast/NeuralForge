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
  clearSession,
  createDemoSession,
  getSavedSession,
  login,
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
  signIn: (payload: SignInPayload) => Promise<{ usedMockFallback: boolean }>
  signUp: (payload: SignUpPayload) => Promise<{ usedMockFallback: boolean }>
  signOut: () => void
  enterDemoMode: () => AuthSession
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const saved = getSavedSession()
    setSession(saved)
    setIsLoading(false)
  }, [])

  const handleSignIn = useCallback(async (payload: SignInPayload) => {
    const result = await login(payload)
    setSession(result.session)
    return { usedMockFallback: result.usedMockFallback }
  }, [])

  const handleSignUp = useCallback(async (payload: SignUpPayload) => {
    const result = await signup(payload)
    setSession(result.session)
    return { usedMockFallback: result.usedMockFallback }
  }, [])

  const handleSignOut = useCallback(() => {
    clearSession()
    setSession(null)
  }, [])

  const handleEnterDemoMode = useCallback(() => {
    const demo = createDemoSession()
    setSession(demo)
    return demo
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
        enterDemoMode: handleEnterDemoMode,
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
