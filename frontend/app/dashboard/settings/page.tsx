'use client'

import Link from 'next/link'
import { useState } from 'react'
import {
  ArrowLeft,
  Check,
  Cpu,
  Database,
  MessageSquare,
  Moon,
  Trash2,
  User,
} from 'lucide-react'
import { PageTransition } from '@/components/neuralforge/motion-primitives'
import { useToast } from '@/components/neuralforge/toast'
import { useAuth } from '@/context/auth-context'
import { useChat } from '@/context/chat-context'
import { PLANNED_MODEL_INFO } from '@/lib/mock-data'

export default function SettingsPage() {
  const { user, session } = useAuth()
  const { settings, updateSettings, clearAllHistory, conversations } = useChat()
  const { showToast } = useToast()

  const [confirmClear, setConfirmClear] = useState(false)

  const handleClearHistory = () => {
    clearAllHistory()
    setConfirmClear(false)
    showToast('Conversation history cleared', 'success')
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#080B12] px-4 py-8 sm:px-8">
      <PageTransition className="mx-auto max-w-3xl space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="eyebrow">
              <span className="dot" /> WORKSPACE PREFERENCES
            </span>
            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[#F1F5F9]">
              Settings
            </h1>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Manage your profile summary, chat behavior, and default RAG
              preferences.
            </p>
          </div>
          <Link href="/dashboard" className="btn btn-small">
            <ArrowLeft size={14} /> Back to Chat
          </Link>
        </div>

        {/* Profile Information */}
        <section className="rounded-xl border border-[#222C3D] bg-[#111827] p-6">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-[#F1F5F9]">
            <User size={15} className="text-[#7965F5]" />
            Profile Information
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
                {session?.isDemo ? 'Frontend Demo Session' : 'Authenticated'}
              </span>
            </div>
          </div>
        </section>

        {/* Theme Preference */}
        <section className="rounded-xl border border-[#222C3D] bg-[#111827] p-6">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-[#F1F5F9]">
            <Moon size={15} className="text-[#7965F5]" />
            Theme Preference
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            NeuralForge uses a dark-first interface designed for focused
            conversations.
          </p>
          <div className="mt-4 flex gap-3">
            {(['dark', 'system'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  updateSettings({ theme: option })
                  showToast(`Theme preference set to ${option}`, 'info')
                }}
                className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-medium capitalize transition-colors ${
                  settings.theme === option
                    ? 'border-[#7965F5] bg-[#161E2D] text-[#F1F5F9]'
                    : 'border-[#222C3D] bg-[#0D111B] text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {settings.theme === option && (
                  <Check size={13} className="text-[#7965F5]" />
                )}
                {option} theme
              </button>
            ))}
          </div>
        </section>

        {/* Chat & Default RAG Preferences */}
        <section className="rounded-xl border border-[#222C3D] bg-[#111827] p-6 space-y-3.5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-[#F1F5F9]">
            <MessageSquare size={15} className="text-[#7965F5]" />
            Chat & RAG Preferences
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#222C3D] bg-[#0D111B] p-4 hover:border-[#334155] transition-colors">
            <div>
              <div className="text-xs font-medium text-[#F1F5F9]">
                Default RAG setting — Use document knowledge
              </div>
              <div className="mt-0.5 text-[11px] text-[#64748B]">
                Enable semantic document retrieval automatically for new chat
                sessions.
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.defaultRagEnabled}
              onChange={(e) =>
                updateSettings({ defaultRagEnabled: e.target.checked })
              }
              className="h-4 w-4 accent-[#7965F5]"
            />
          </label>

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

        {/* Model Information Summary */}
        <section className="rounded-xl border border-[#222C3D] bg-[#111827] p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-[#F1F5F9]">
              <Cpu size={15} className="text-[#7965F5]" />
              Model Information
            </div>
            <Link href="/dashboard/model" className="text-link">
              View full details
            </Link>
          </div>
          <div className="mt-4 divide-y divide-[#222C3D] text-xs">
            <div className="flex items-center justify-between py-2.5">
              <span className="text-[#64748B]">Base model</span>
              <span className="font-medium text-[#F1F5F9]">
                {PLANNED_MODEL_INFO.name}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-[#64748B]">Fine-tuning</span>
              <span className="font-medium text-[#F1F5F9]">
                {PLANNED_MODEL_INFO.fineTuningMethod}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-[#64748B]">Inference</span>
              <span className="font-medium text-[#F1F5F9]">Local</span>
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
