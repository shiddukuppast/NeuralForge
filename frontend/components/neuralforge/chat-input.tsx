'use client'

import { useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import { ArrowUp, Cpu, Database, FileText, Paperclip, X } from 'lucide-react'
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

  return (
    <div className="bg-gradient-to-t from-[#080B12] via-[#080B12] to-transparent px-4 pb-4 pt-2 sm:px-6">
      <div className="mx-auto max-w-3xl">
        {/* Attached documents strip */}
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

        {/* Floating Input Container */}
        <div
          className={`rounded-2xl border bg-[#111827] p-3 shadow-2xl transition-all duration-200 ${
            focused
              ? 'border-[#7965F5] ring-3 ring-[#7965F5]/15'
              : 'border-[#222C3D] hover:border-[#334155]'
          }`}
        >
          <textarea
            ref={textareaRef}
            rows={2}
            value={draft}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={handleInputResize}
            onKeyDown={handleKeyDown}
            placeholder="Message NeuralForge..."
            aria-label="Chat message input"
            className="w-full resize-none border-0 bg-transparent px-1.5 py-1 text-[13.5px] leading-relaxed text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none"
          />

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#222C3D] bg-[#0D111B] px-2.5 text-xs font-medium text-[#94A3B8] hover:border-[#334155] hover:text-[#F1F5F9] transition-colors"
                title="Attach PDF, TXT, or DOCX"
              >
                <Paperclip size={13} />
                <span className="hidden sm:inline">Attach</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.docx"
                className="sr-only"
                onChange={handleFileSelect}
              />

              <button
                type="button"
                role="switch"
                aria-checked={ragEnabled}
                onClick={() => setRagEnabled(!ragEnabled)}
                className={`inline-flex h-8 items-center gap-2 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                  ragEnabled
                    ? 'border-[#38BDF8]/35 bg-[#38BDF8]/10 text-[#38BDF8]'
                    : 'border-[#222C3D] bg-[#0D111B] text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                <Database size={13} />
                <span>Use document knowledge</span>
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    ragEnabled ? 'bg-[#38BDF8]' : 'bg-[#64748B]'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden items-center gap-1.5 text-[11px] text-[#64748B] sm:inline-flex">
                <Cpu size={12} className="text-[#7965F5]" />
                NeuralForge Local Model
              </span>

              <button
                type="button"
                onClick={handleSend}
                disabled={!draft.trim() || isSending}
                aria-label="Send message"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#7965F5] text-white hover:bg-[#8775f7] disabled:cursor-not-allowed disabled:opacity-40 transition-colors"
              >
                <ArrowUp size={15} />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between px-1 text-[10.5px] text-[#64748B]">
          <span>
            {settings.enterToSend
              ? 'Press Enter to send · Shift + Enter for new line'
              : 'Press Shift + Enter for new line'}
          </span>
          <span className="sm:hidden">NeuralForge Local Model</span>
        </div>
      </div>
    </div>
  )
}
