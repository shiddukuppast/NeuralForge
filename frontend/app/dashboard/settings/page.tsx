'use client'

import Link from 'next/link'
import { useState } from 'react'
import {
  ArrowLeft,
  Database,
  MessageSquare,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  User,
} from 'lucide-react'
import { PageTransition } from '@/components/neuralforge/motion-primitives'
import { useToast } from '@/components/neuralforge/toast'
import { useAuth } from '@/context/auth-context'
import { useChat } from '@/context/chat-context'
import { DEFAULT_GENERATION_SETTINGS } from '@/lib/v1-config'

export default function SettingsPage() {
  const { user, isAuthenticated } = useAuth()
  const {
    settings,
    updateSettings,
    updateGenerationSettings,
    resetGenerationSettings,
    clearAllHistory,
    conversations,
  } = useChat()
  const { showToast } = useToast()

  const [confirmClear, setConfirmClear] = useState(false)

  const handleClearHistory = async () => {
    await clearAllHistory()
    setConfirmClear(false)
    showToast('Conversation history cleared', 'success')
  }

  const handleResetGeneration = () => {
    resetGenerationSettings()
    showToast('Generation parameters reset to test.py defaults', 'info')
  }

  const gen = settings.generation

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-gradient-to-b from-[#080B12] via-[#090D16] to-[#080B12] px-4 py-8 sm:px-8">
      <PageTransition className="mx-auto max-w-3xl space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="eyebrow">
              <span className="dot" /> INFERENCE & WORKSPACE SETTINGS
            </span>
            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[#F1F5F9]">
              Settings
            </h1>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Configure text generation parameters and local chat behavior for
              NeuralForge V1.
            </p>
          </div>
          <Link href="/dashboard/chat" className="btn btn-small">
            <ArrowLeft size={14} /> Open Chat
          </Link>
        </div>

        {/* Generation Settings */}
        <section className="rounded-xl border border-[#222C3D] bg-[#111827] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-[#F1F5F9]">
              <SlidersHorizontal size={15} className="text-[#7965F5]" />
              Generation Settings
            </div>
            <button
              type="button"
              onClick={handleResetGeneration}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#222C3D] bg-[#0D111B] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#334155] hover:text-[#F1F5F9] transition-colors"
            >
              <RotateCcw size={12} /> Reset defaults
            </button>
          </div>

          <div className="rounded-lg border border-[#222C3D] bg-[#0D111B] px-3.5 py-2.5 text-xs leading-relaxed text-[#94A3B8]">
            Defaults match{' '}
            <code className="text-[#CBD5E1]">
              NeuralForge-Transformer/test.py
            </code>{' '}
            (<code className="text-[#CBD5E1]">model.generate</code>) and are
            sent directly in the <code className="text-[#CBD5E1]">POST /api/chat</code>{' '}
            request payload for local DistilGPT2 inference.
          </div>

          <div className="space-y-4">
            {/* Temperature */}
            <div className="rounded-xl border border-[#222C3D] bg-[#0D111B] p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <label
                    htmlFor="setting-temperature"
                    className="text-xs font-medium text-[#F1F5F9]"
                  >
                    Temperature
                  </label>
                  <p className="mt-0.5 text-[11px] text-[#64748B]">
                    Controls sampling randomness (default{' '}
                    {DEFAULT_GENERATION_SETTINGS.temperature}).
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#9e8cfc]">
                  {gen.temperature.toFixed(2)}
                </span>
              </div>
              <input
                id="setting-temperature"
                type="range"
                min={0.1}
                max={2.0}
                step={0.05}
                value={gen.temperature}
                onChange={(e) =>
                  updateGenerationSettings({
                    temperature: Number(e.target.value),
                  })
                }
                className="mt-3 w-full accent-[#7965F5]"
              />
            </div>

            {/* Maximum new tokens */}
            <div className="rounded-xl border border-[#222C3D] bg-[#0D111B] p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <label
                    htmlFor="setting-max-tokens"
                    className="text-xs font-medium text-[#F1F5F9]"
                  >
                    Maximum new tokens
                  </label>
                  <p className="mt-0.5 text-[11px] text-[#64748B]">
                    Maximum tokens generated per response (default{' '}
                    {DEFAULT_GENERATION_SETTINGS.maxNewTokens}).
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#9e8cfc]">
                  {gen.maxNewTokens}
                </span>
              </div>
              <input
                id="setting-max-tokens"
                type="range"
                min={16}
                max={256}
                step={8}
                value={gen.maxNewTokens}
                onChange={(e) =>
                  updateGenerationSettings({
                    maxNewTokens: Number(e.target.value),
                  })
                }
                className="mt-3 w-full accent-[#7965F5]"
              />
            </div>

            {/* Top-k */}
            <div className="rounded-xl border border-[#222C3D] bg-[#0D111B] p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <label
                    htmlFor="setting-top-k"
                    className="text-xs font-medium text-[#F1F5F9]"
                  >
                    Top-k
                  </label>
                  <p className="mt-0.5 text-[11px] text-[#64748B]">
                    Limits sampling pool to the k highest-probability tokens
                    (default {DEFAULT_GENERATION_SETTINGS.topK}).
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#9e8cfc]">
                  {gen.topK}
                </span>
              </div>
              <input
                id="setting-top-k"
                type="range"
                min={0}
                max={100}
                step={5}
                value={gen.topK}
                onChange={(e) =>
                  updateGenerationSettings({ topK: Number(e.target.value) })
                }
                className="mt-3 w-full accent-[#7965F5]"
              />
            </div>

            {/* Top-p */}
            <div className="rounded-xl border border-[#222C3D] bg-[#0D111B] p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <label
                    htmlFor="setting-top-p"
                    className="text-xs font-medium text-[#F1F5F9]"
                  >
                    Top-p
                  </label>
                  <p className="mt-0.5 text-[11px] text-[#64748B]">
                    Nucleus sampling cumulative probability threshold (default{' '}
                    {DEFAULT_GENERATION_SETTINGS.topP}).
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#9e8cfc]">
                  {gen.topP.toFixed(2)}
                </span>
              </div>
              <input
                id="setting-top-p"
                type="range"
                min={0.1}
                max={1.0}
                step={0.05}
                value={gen.topP}
                onChange={(e) =>
                  updateGenerationSettings({ topP: Number(e.target.value) })
                }
                className="mt-3 w-full accent-[#7965F5]"
              />
            </div>

            {/* Repetition penalty */}
            <div className="rounded-xl border border-[#222C3D] bg-[#0D111B] p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <label
                    htmlFor="setting-rep-penalty"
                    className="text-xs font-medium text-[#F1F5F9]"
                  >
                    Repetition penalty
                  </label>
                  <p className="mt-0.5 text-[11px] text-[#64748B]">
                    Discourages repeating tokens in generated continuations
                    (default {DEFAULT_GENERATION_SETTINGS.repetitionPenalty}).
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#9e8cfc]">
                  {gen.repetitionPenalty.toFixed(2)}
                </span>
              </div>
              <input
                id="setting-rep-penalty"
                type="range"
                min={1.0}
                max={2.0}
                step={0.05}
                value={gen.repetitionPenalty}
                onChange={(e) =>
                  updateGenerationSettings({
                    repetitionPenalty: Number(e.target.value),
                  })
                }
                className="mt-3 w-full accent-[#7965F5]"
              />
            </div>
          </div>
        </section>

        {/* Chat Preferences */}
        <section className="rounded-xl border border-[#222C3D] bg-[#111827] p-6 space-y-3.5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-[#F1F5F9]">
            <MessageSquare size={15} className="text-[#7965F5]" />
            Chat Interface Preferences
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#222C3D] bg-[#0D111B] p-4 hover:border-[#334155] transition-colors">
            <div>
              <div className="text-xs font-medium text-[#F1F5F9]">
                Press Enter to send
              </div>
              <div className="mt-0.5 text-[11px] text-[#64748B]">
                Use Shift + Enter to insert a new line.
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.enterToSend}
              onChange={(e) =>
                updateSettings({ enterToSend: e.target.checked })
              }
              className="h-4 w-4 accent-[#7965F5]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#222C3D] bg-[#0D111B] p-4 hover:border-[#334155] transition-colors">
            <div>
              <div className="text-xs font-medium text-[#F1F5F9]">
                Show message timestamps
              </div>
              <div className="mt-0.5 text-[11px] text-[#64748B]">
                Display timestamps beneath user and assistant messages.
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.showTimestamps}
              onChange={(e) =>
                updateSettings({ showTimestamps: e.target.checked })
              }
              className="h-4 w-4 accent-[#7965F5]"
            />
          </label>
        </section>

        {/* Profile Information */}
        <section className="rounded-xl border border-[#222C3D] bg-[#111827] p-6">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-[#F1F5F9]">
            <User size={15} className="text-[#7965F5]" />
            Session Information
          </div>
          <div className="mt-4 divide-y divide-[#222C3D] text-xs">
            <div className="flex items-center justify-between py-3">
              <span className="text-[#64748B]">Full name</span>
              <span className="font-medium text-[#F1F5F9]">
                {user?.fullName || 'NeuralForge User'}
              </span>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="text-[#64748B]">Email</span>
              <span className="font-medium text-[#F1F5F9]">
                {user?.email || 'demo@neuralforge.local'}
              </span>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="text-[#64748B]">Session mode</span>
              <span className="rounded-md border border-[#222C3D] bg-[#161E2D] px-2 py-0.5 text-[11px] font-medium text-[#9e8cfc]">
                {isAuthenticated ? 'Authenticated' : 'Unauthenticated'}
              </span>
            </div>
          </div>
        </section>

        {/* Clear Conversation History */}
        <section className="rounded-xl border border-[#222C3D] bg-[#111827] p-6">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-[#F1F5F9]">
            <Database size={15} className="text-red-400" />
            Conversation History
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            Remove all locally stored conversations ({conversations.length}{' '}
            currently saved).
          </p>

          <div className="mt-4">
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                disabled={conversations.length === 0}
                className="inline-flex items-center gap-2 rounded-lg border border-red-500/35 bg-red-500/10 px-4 py-2 text-xs font-medium text-red-300 hover:bg-red-500/20 disabled:opacity-45 transition-colors"
              >
                <Trash2 size={13} /> Clear conversation history
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-500 transition-colors"
                >
                  Confirm clear all chats
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="btn btn-small"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>
      </PageTransition>
    </div>
  )
}
