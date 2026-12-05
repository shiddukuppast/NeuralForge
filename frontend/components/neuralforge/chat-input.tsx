'use client'

import { useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import { ArrowUp, FileText, Paperclip, X } from 'lucide-react'
import { useChat } from '@/context/chat-context'
import { useToast } from './toast'

export function ChatInput({
  draft,
  setDraft,
}: {
  draft: string
  setDraft: (value: string) => void
}) {
  const {
    sendMessage,
    isSending,
    ragEnabled,
    setRagEnabled,
    documents,
    uploadFile,
    removeDocument,
    settings,
  } = useChat()
  const { showToast } = useToast()

  const fileInputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [focused, setFocused] = useState(false)

  const userUploadedDocs = documents.filter((d) => !d.isDemo)

  const handleSend = async () => {
    if (!draft.trim() || isSending) return
    const text = draft
    setDraft('')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
    await sendMessage(text)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && settings.enterToSend) {
      e.preventDefault()
      void handleSend()
    }
  }

  const handleInputResize = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setDraft(e.target.value)
    const el = e.target
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`
  }

  const handleFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const res = await uploadFile(file)
    if (res.ok) {
      showToast(res.message || `Attached ${file.name}`, 'info')
    } else if (res.message) {
      showToast(res.message, 'error')
    }
    e.target.value = ''
  }

  const canSend = Boolean(draft.trim()) && !isSending

  return (
    <div className="relative shrink-0 bg-[#080B12] px-4 pt-2 pb-4 sm:px-8">
      <div className="mx-auto max-w-[980px]">
        {/* Attached documents strip (shown only when user uploads files) */}
        {userUploadedDocs.length > 0 && (
          <div className="mb-2.5 flex flex-wrap gap-2">
            {userUploadedDocs.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center gap-2 rounded-lg border border-[#222C3D] bg-[#111827] px-2.5 py-1.5 text-xs"
              >
                <FileText size={13} className="shrink-0 text-[#7965F5]" />
                <span className="max-w-[140px] truncate font-medium text-[#F1F5F9]">
                  {doc.name}
                </span>
                <span className="text-[10px] text-[#64748B]">
                  {doc.fileType} · {doc.sizeLabel}
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                    doc.status === 'Indexed'
                      ? 'bg-[#22C55E]/15 text-[#22C55E]'
                      : doc.status === 'Failed'
                        ? 'bg-red-500/15 text-red-400'
                        : doc.status === 'Processing'
                          ? 'bg-[#38BDF8]/15 text-[#38BDF8]'
                          : 'bg-[#7965F5]/15 text-[#a594ff]'
                  }`}
                >
                  {doc.status}
                </span>
                <button
                  type="button"
                  onClick={() => removeDocument(doc.id)}
                  aria-label={`Remove ${doc.name}`}
                  className="rounded p-0.5 text-[#64748B] hover:text-red-400 transition-colors"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Single-row horizontal composer with items-end for multiline expansion */}
        <div
          className={`flex items-end gap-2 rounded-xl border bg-[#111827] px-3 py-2 shadow-lg transition-all duration-200 ${
            focused
              ? 'border-[#7965F5] ring-2 ring-[#7965F5]/20 bg-[#141C2B]'
              : 'border-[#222C3D] hover:border-[#334155]'
          }`}
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={draft}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={handleInputResize}
            onKeyDown={handleKeyDown}
            placeholder="Message NeuralForge..."
            aria-label="Chat message input"
            className="min-h-[32px] max-h-[180px] min-w-0 flex-1 resize-none overflow-y-auto border-0 bg-transparent px-1 py-1.5 text-[14px] leading-[20px] text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none"
          />

          <div className="flex shrink-0 items-center gap-1.5">
            {/* Paperclip icon button */}
            <div className="group/attach relative">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Attach document"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-transparent text-[#94A3B8] hover:border-[#222C3D] hover:bg-[#161E2D] hover:text-[#F1F5F9] transition-all duration-150"
              >
                <Paperclip
                  size={15}
                  className="transition-transform duration-150 group-hover/attach:-rotate-12 group-hover/attach:scale-105"
                />
              </button>
              <span
                role="tooltip"
                className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md border border-[#222C3D] bg-[#161E2D] px-2 py-1 text-[10.5px] font-medium text-[#F1F5F9] opacity-0 shadow-lg transition-all duration-150 group-hover/attach:opacity-100"
              >
                Attach document
              </span>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.docx"
              className="sr-only"
              onChange={handleFileSelect}
            />

            {/* Compact RAG toggle */}
            <button
              type="button"
              role="switch"
              aria-checked={ragEnabled}
              aria-label="Use document knowledge"
              title={
                ragEnabled
                  ? 'RAG enabled: Use document knowledge'
                  : 'RAG disabled: Click to use document knowledge'
              }
              onClick={() => setRagEnabled(!ragEnabled)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                ragEnabled
                  ? 'border-[#38BDF8]/35 bg-[#38BDF8]/10 text-[#38BDF8]'
                  : 'border-[#222C3D] bg-[#0D111B] text-[#94A3B8] hover:border-[#334155] hover:text-[#F1F5F9]'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full transition-colors ${
                  ragEnabled
                    ? 'bg-[#38BDF8] ring-2 ring-[#38BDF8]/25'
                    : 'bg-[#64748B]'
                }`}
              />
              <span>RAG</span>
            </button>

            {/* Send button */}
            <button
              type="button"
              onClick={handleSend}
              disabled={!canSend}
              aria-label="Send message"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-white transition-all duration-150 ${
                canSend
                  ? 'bg-gradient-to-b from-[#8572ff] to-[#6d57ec] hover:from-[#9281ff] hover:to-[#7965f5] hover:scale-[1.03] shadow-sm'
                  : 'bg-[#7965F5]/40 cursor-not-allowed opacity-50'
              }`}
            >
              <ArrowUp size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
