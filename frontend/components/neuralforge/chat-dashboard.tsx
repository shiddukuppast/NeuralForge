'use client'

import { useEffect, useState } from 'react'
import { AlertTriangle, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useChat } from '@/context/chat-context'
import { ChatInput } from './chat-input'
import { ChatMessages } from './chat-messages'
import { useToast } from './toast'

export function ChatDashboard() {
  const {
    activeConversation,
    backendConnected,
    modelStatus,
    deletingChatId,
    isCheckingBackend,
    checkBackendStatus,
    createNewChat,
    clearActiveConversation,
  } = useChat()
  const { showToast } = useToast()
  const [draft, setDraft] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    setConfirmDelete(false)
  }, [activeConversation?.id])

  const handleConfirmDelete = async () => {
    const res = await clearActiveConversation()
    setConfirmDelete(false)
    if (res.ok) {
      showToast('Conversation deleted', 'info')
    } else {
      showToast(res.error || 'Failed to delete conversation', 'error')
    }
  }

  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#080B12]">
      {/* Chat Toolbar */}
      <div className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-[#222C3D]/60 bg-[#080B12] px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <h2 className="truncate text-[12.5px] font-medium text-[#CBD5E1]">
            {activeConversation?.title || 'New Conversation'}
          </h2>
          <span
            className={`hidden h-6 items-center gap-1.5 rounded-md border px-2 text-[11px] font-medium sm:inline-flex ${
              backendConnected && modelStatus === 'Loaded'
                ? 'border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]'
                : 'border-amber-500/25 bg-amber-500/10 text-amber-300'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                backendConnected && modelStatus === 'Loaded'
                  ? 'bg-[#22C55E]'
                  : 'bg-amber-400'
              }`}
            />
            {backendConnected === false
              ? 'Backend Offline'
              : modelStatus === 'Loaded'
                ? 'Model Loaded'
                : 'Model Unavailable'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setConfirmDelete(false)
              createNewChat()
            }}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#222C3D] bg-[#111827] px-2.5 text-[11.5px] font-medium text-[#CBD5E1] hover:border-[#7965F5]/50 hover:bg-[#161E2D] hover:text-[#F1F5F9] transition-colors"
          >
            <Plus size={13} className="text-[#9e8cfc]" />
            <span>New conversation</span>
          </button>

          {activeConversation && !confirmDelete && (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label="Delete conversation"
              title="Delete conversation"
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#222C3D] bg-[#0D111B] px-2.5 text-[11.5px] font-medium text-[#94A3B8] hover:border-red-500/35 hover:bg-red-500/10 hover:text-red-300 transition-colors"
            >
              <Trash2 size={12} />
              <span className="hidden sm:inline">Delete</span>
            </button>
          )}

          {activeConversation && confirmDelete && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={Boolean(deletingChatId)}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex h-7 items-center gap-1 rounded-md bg-red-600 px-2.5 text-[11px] font-medium text-white hover:bg-red-500 transition-colors"
              >
                {deletingChatId ? 'Deleting...' : 'Confirm delete'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="inline-flex h-7 items-center rounded-md border border-[#222C3D] bg-[#0D111B] px-2 text-[11px] text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {backendConnected === false && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-amber-500/20 bg-amber-500/8 px-4 py-2 text-xs text-amber-200 sm:px-6">
          <div className="flex items-center gap-2">
            <AlertTriangle size={14} className="shrink-0 text-amber-400" />
            <span>
              NeuralForge backend is unreachable. Start FastAPI on port 8000 to
              generate responses and sync MongoDB history.
            </span>
          </div>
          <button
            type="button"
            onClick={() => void checkBackendStatus()}
            disabled={isCheckingBackend}
            className="inline-flex shrink-0 items-center gap-1 rounded border border-amber-500/30 bg-[#0D111B] px-2 py-1 text-[11px] font-medium text-amber-200 hover:bg-[#161E2D]"
          >
            <RefreshCw
              size={11}
              className={isCheckingBackend ? 'animate-spin' : ''}
            />
            Retry
          </button>
        </div>
      )}

      <ChatMessages onSelectPrompt={(prompt) => setDraft(prompt)} />
      <ChatInput draft={draft} setDraft={setDraft} />
    </div>
  )
}
