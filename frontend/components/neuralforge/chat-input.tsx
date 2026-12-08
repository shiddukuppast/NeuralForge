'use client'

import { useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import { ArrowUp } from 'lucide-react'
import { useChat } from '@/context/chat-context'

export function ChatInput({
  draft,
  setDraft,
}: {
  draft: string
  setDraft: (value: string) => void
}) {
  const { sendMessage, isSending, settings } = useChat()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [focused, setFocused] = useState(false)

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

  const canSend = Boolean(draft.trim()) && !isSending

  return (
    <div className="relative shrink-0 bg-[#080B12] px-4 pt-2 pb-4 sm:px-8">
      <div className="mx-auto max-w-[940px]">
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
            placeholder="Enter a prompt for DistilGPT2 (e.g., Artificial intelligence is...)"
            aria-label="Chat message input"
            className="min-h-[32px] max-h-[180px] min-w-0 flex-1 resize-none overflow-y-auto border-0 bg-transparent px-1 py-1.5 text-[14px] leading-[20px] text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none"
          />

          <div className="flex shrink-0 items-center">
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

        <p className="mt-2 text-center text-[11px] text-[#64748B]">
          NeuralForge V1 runs an experimental locally fine-tuned DistilGPT2
          model on an AI, ML, and IoT corpus — not a production-grade ChatGPT
          replacement.
        </p>
      </div>
    </div>
  )
}
