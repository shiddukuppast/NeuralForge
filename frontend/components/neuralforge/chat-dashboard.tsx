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
    <div className="flex h-[calc(100vh-52px)] min-h-0 flex-1 overflow-hidden bg-[#080B12]">
      {/* Main Chat Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Minimal Workspace Bar */}
        <div className="flex items-center justify-between gap-3 border-b border-[#222C3D]/70 bg-[#080B12] px-4 py-2 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <h2 className="truncate text-xs font-medium text-[#94A3B8]">
              {activeConversation?.title || 'New Conversation'}
            </h2>
            {ragEnabled && (
              <span className="hidden rounded bg-[#38BDF8]/10 px-2 py-0.5 text-[10px] font-medium text-[#38BDF8] sm:inline-block">
                RAG Enabled
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`hidden items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10.5px] font-medium sm:inline-flex ${
                backendConnected
                  ? 'border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]'
                  : 'border-[#222C3D] bg-[#111827] text-[#64748B]'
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
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                docPanelOpen
                  ? 'border-[#7965F5]/50 bg-[#161E2D] text-[#F1F5F9]'
                  : 'border-[#222C3D] bg-[#111827] text-[#94A3B8] hover:border-[#334155] hover:text-[#F1F5F9]'
              }`}
            >
              <FileText size={13} />
              <span>Documents</span>
              <span className="rounded bg-[#0D111B] px-1.5 py-0.2 text-[10px] text-[#94A3B8]">
                {documents.length}
              </span>
              {docPanelOpen ? (
                <PanelRightClose size={13} />
              ) : (
                <PanelRightOpen size={13} />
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
