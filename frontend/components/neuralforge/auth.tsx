'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { ArrowRight, LockKeyhole, Sparkles } from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { HeroArchitecture } from './hero-architecture'
import { PageTransition } from './motion-primitives'
import { Brand } from './shared'

export function Auth({ signup = false }: { signup?: boolean }) {
  const router = useRouter()
  const { signIn, signUp, enterDemoMode } = useAuth()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setInfo(null)

    if (signup && !fullName.trim()) {
      setError('Please enter your full name.')
      return
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (signup && password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      if (signup) {
        await signUp({ fullName: fullName.trim(), email: email.trim(), password })
      } else {
        await signIn({ email: email.trim(), password })
      }
      router.push('/dashboard')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Authentication failed. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleDemoContinue = () => {
    enterDemoMode()
    router.push('/dashboard')
  }

  const handleForgotPassword = () => {
    setError(null)
    setInfo(
      'Password reset will be handled by the FastAPI authentication service once connected. For now, you can sign in with any credentials or continue with the demo account.',
    )
  }

  return (
    <main className="auth-layout">
      <div className="auth-left">
        <Brand />
        <PageTransition className="auth-form">
          <span className="eyebrow">
            <span className="dot" /> NEURALFORGE WORKSPACE
          </span>
          <h1>{signup ? 'Create your account' : 'Welcome back'}</h1>
          <p>
            {signup
              ? 'Create an account to chat with your local fine-tuned model and documents.'
              : 'Sign in to access your conversations and document knowledge base.'}
          </p>

          <div className="notice my-5 flex items-start gap-2.5">
            <LockKeyhole size={14} className="mt-0.5 shrink-0 text-[#7965F5]" />
            <span>
              Frontend authentication is active in preview mode and structured
              for FastAPI <code className="text-[#F1F5F9]">/api/auth</code>{' '}
              integration.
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
                placeholder="Enter your password"
                autoComplete={signup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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

          <button
            type="button"
            onClick={handleDemoContinue}
            className="btn mt-3 w-full"
          >
            <Sparkles size={14} className="text-[#7965F5]" /> Continue with Demo
            Account
          </button>

          <p className="mt-6 text-center text-xs text-[#64748B]">
            {signup ? 'Already have an account? ' : 'Don’t have an account? '}
            <Link className="text-link" href={signup ? '/signin' : '/signup'}>
              {signup ? 'Sign in' : 'Create account'}
            </Link>
          </p>
        </PageTransition>
        <p className="text-xs text-[#64748B]">
          © 2026 NeuralForge · Intelligence, Built Around Your Knowledge.
        </p>
      </div>

      <div className="auth-visual">
        <div className="max-w-lg">
          <span className="eyebrow">
            <span className="dot" /> LOCAL FINE-TUNED LLM + RAG
          </span>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-[#F1F5F9]">
            Intelligence, Built Around Your Knowledge.
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">
            Chat naturally with a locally hosted LoRA Transformer or ground
            answers in your own documents.
          </p>
        </div>

        <div className="my-auto max-w-lg">
          <HeroArchitecture />
        </div>

        <div className="text-xs text-[#64748B]">
          Qwen2.5-0.5B-Instruct · LoRA · Sentence Transformers · Qdrant
        </div>
      </div>
    </main>
  )
}
