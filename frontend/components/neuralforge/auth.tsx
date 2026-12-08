'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, LockKeyhole } from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { HeroArchitecture } from './hero-architecture'
import { PageTransition } from './motion-primitives'
import { Brand } from './shared'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function Auth({ signup = false }: { signup?: boolean }) {
  const router = useRouter()
  const { signIn, signUp, isAuthenticated, isLoading } = useAuth()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace('/dashboard')
    }
  }, [isLoading, isAuthenticated, router])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (submitting) return
    setError(null)
    setInfo(null)

    const trimmedName = fullName.trim()
    const trimmedEmail = email.trim().toLowerCase()

    if (signup && trimmedName.length < 2) {
      setError('Full name must be at least 2 characters.')
      return
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Please enter a valid email address.')
      return
    }
    if (signup) {
      if (password.length < 8) {
        setError('Password must be at least 8 characters.')
        return
      }
      if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
        setError('Password must include at least one letter and one number.')
        return
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.')
        return
      }
    } else if (!password) {
      setError('Please enter your password.')
      return
    }

    setSubmitting(true)
    try {
      if (signup) {
        await signUp({
          fullName: trimmedName,
          email: trimmedEmail,
          password,
        })
      } else {
        await signIn({ email: trimmedEmail, password })
      }
      router.push('/dashboard')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Authentication failed. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleForgotPassword = () => {
    setError(null)
    setInfo(
      'Password recovery is not configured in NeuralForge V1. Please create a new account or contact your administrator.',
    )
  }

  return (
    <main className="auth-layout">
      <div className="auth-left">
        <Brand />
        <PageTransition className="auth-form">
          <span className="eyebrow">
            <span className="dot" /> NEURALFORGE V1 WORKSPACE
          </span>
          <h1>{signup ? 'Create your account' : 'Welcome back'}</h1>
          <p>
            {signup
              ? 'Create an account to access the NeuralForge V1 workspace and test the local DistilGPT2 model.'
              : 'Sign in to access your NeuralForge V1 dashboard, conversations, and generation settings.'}
          </p>

          <div className="notice my-5 flex items-start gap-2.5">
            <LockKeyhole size={14} className="mt-0.5 shrink-0 text-[#7965F5]" />
            <span>
              Authenticated via FastAPI{' '}
              <code className="text-[#F1F5F9]">/api/auth</code> and MongoDB with
              Argon2 password hashing.
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-2.5 text-xs text-red-300"
            >
              {error}
            </div>
          )}

          {info && (
            <div
              role="status"
              className="mb-4 rounded-lg border border-[#222C3D] bg-[#111827] px-3 py-2.5 text-xs text-[#94A3B8]"
            >
              {info}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {signup && (
              <label className="field">
                Full name
                <input
                  type="text"
                  placeholder="Alex Rivera"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  disabled={submitting}
                  required
                />
              </label>
            )}

            <label className="field">
              Email address
              <input
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
                required
              />
            </label>

            <label className="field">
              <span className="flex items-center justify-between">
                <span>Password</span>
                {!signup && (
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-xs font-medium text-[#9e8cfc] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </span>
              <input
                type="password"
                placeholder={
                  signup
                    ? 'Min. 8 chars, include a letter & number'
                    : 'Enter your password'
                }
                autoComplete={signup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                required
              />
            </label>

            {signup && (
              <label className="field">
                Confirm password
                <input
                  type="password"
                  placeholder="Confirm your password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={submitting}
                  required
                />
              </label>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary mt-1 w-full"
            >
              {submitting
                ? signup
                  ? 'Creating account...'
                  : 'Signing in...'
                : signup
                  ? 'Create account'
                  : 'Sign In'}
              <ArrowRight size={14} />
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-[#64748B]">
            {signup ? 'Already have an account? ' : 'Don’t have an account? '}
            <Link className="text-link" href={signup ? '/signin' : '/signup'}>
              {signup ? 'Sign in' : 'Create account'}
            </Link>
          </p>
        </PageTransition>
        <p className="text-xs text-[#64748B]">
          © 2026 NeuralForge V1 · Local Language Model Experiment.
        </p>
      </div>

      <div className="auth-visual">
        <div className="max-w-lg">
          <span className="eyebrow">
            <span className="dot" /> V1 – LOCAL LANGUAGE MODEL
          </span>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-[#F1F5F9]">
            Local DistilGPT2 Fine-Tuning & Inference.
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">
            Explore prompts, inspect model architecture and training details,
            and adjust generation parameters locally.
          </p>
        </div>

        <div className="my-auto max-w-lg">
          <HeroArchitecture />
        </div>

        <div className="text-xs text-[#64748B]">
          DistilGPT2 · Causal Language Model · AI, ML & IoT Corpus
        </div>
      </div>
    </main>
  )
}
