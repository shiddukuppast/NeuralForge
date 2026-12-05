'use client'

import { useState } from 'react'
import { FileText, PanelRightClose, PanelRightOpen } from 'lucide-react'
import { useChat } from '@/context/chat-context'
import { ChatInput } from './chat-input'
import { ChatMessages } from './chat-messages'
import { DocumentPanel } from './document-panel'

export function ChatDashboard() {
  const { activeConversation, documents, backendConnected, ragEnabled } = useChat()
  const [draft, setDraft] = useState('')
  const [docPanelOpen, setDocPanelOpen] = useState(false)

  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden bg-[#080B12]">
      {/* Main Chat Workspace */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {/* Second Header Row: Conversation title + RAG status | Preview Mode + Documents */}
        <div className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-[#222C3D]/60 bg-[#080B12] px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <h2 className="truncate text-[12.5px] font-medium text-[#CBD5E1]">
              {activeConversation?.title || 'New Conversation'}
            </h2>
            {ragEnabled && (
              <span className="hidden items-center gap-1.5 text-[11px] font-medium text-[#38BDF8] sm:inline-flex">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#38BDF8] opacity-60" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
                </span>
                RAG Enabled
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`hidden h-7 items-center gap-1.5 rounded-md border px-2 text-[11px] font-medium sm:inline-flex ${
                backendConnected
                  ? 'border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]'
                  : 'border-[#222C3D] bg-[#0D111B] text-[#94A3B8]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  backendConnected ? 'bg-[#22C55E]' : 'bg-[#64748B]'
                }`}
              />
              {backendConnected ? 'Local Backend' : 'Preview Mode'}
            </span>

            <button
              type="button"
              onClick={() => setDocPanelOpen((prev) => !prev)}
              className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[11.5px] font-medium transition-colors ${
                docPanelOpen
                  ? 'border-[#7965F5]/50 bg-[#161E2D] text-[#F1F5F9]'
                  : 'border-[#222C3D] bg-[#111827] text-[#CBD5E1] hover:border-[#334155] hover:bg-[#161E2D] hover:text-[#F1F5F9]'
              }`}
            >
              <FileText size={13} className={ragEnabled ? 'text-[#38BDF8]' : 'text-[#94A3B8]'} />
              <span>Documents</span>
              <span className="rounded bg-[#0D111B] px-1.5 py-0.5 text-[10px] text-[#94A3B8]">
                {documents.length}
              </span>
              {docPanelOpen ? (
                <PanelRightClose size={13} className="text-[#94A3B8]" />
              ) : (
                <PanelRightOpen size={13} className="text-[#94A3B8]" />
              )}
            </button>
          </div>
        </div>

        <ChatMessages onSelectPrompt={(prompt) => setDraft(prompt)} />
        <ChatInput draft={draft} setDraft={setDraft} />
      </div>

      {/* Contextual Document Panel */}
      <DocumentPanel
        open={docPanelOpen}
        onClose={() => setDocPanelOpen(false)}
      />
    </div>
  )
}
