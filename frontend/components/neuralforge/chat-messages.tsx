'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Database,
  FileText,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import { useChat } from '@/context/chat-context'
import { SUGGESTED_PROMPTS } from '@/lib/mock-data'
import type { ChatMessage } from '@/types'
import { MarkdownRenderer } from './markdown-renderer'
import { useToast } from './toast'

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

function NeuralForgeAvatar() {
  return (
    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#7965F5]/35 bg-[#7965F5]/12 text-[#9e8cfc]">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="6" cy="7" r="2.2" fill="currentColor" />
        <circle cx="18" cy="7" r="2.2" fill="#38BDF8" />
        <circle cx="12" cy="17" r="2.4" fill="currentColor" />
        <path
          d="M7.9 8.4L10.7 14.8M16.1 8.4L13.3 14.8M8.3 7H15.7"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.85"
        />
      </svg>
    </div>
  )
}

function SourcesAccordion({ message }: { message: ChatMessage }) {
  const [expanded, setExpanded] = useState(false)
  const sources = message.sources
  if (!sources || sources.length === 0) return null

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#222C3D] bg-[#111827] px-2.5 py-1.5 text-xs font-medium text-[#94A3B8] hover:border-[#334155] hover:text-[#F1F5F9] transition-colors"
      >
        {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        <Database size={12} className="text-[#38BDF8]" />
        <span>Sources used ({sources.length})</span>
        {sources.some((s) => s.isDemo) && (
          <span className="ml-1 rounded bg-[#161E2D] px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-[#9e8cfc] border border-[#222C3D]">
            DEMO
          </span>
        )}
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {sources.map((src) => (
                <div
                  key={src.id}
                  className="rounded-lg border border-[#222C3D] bg-[#0D111B] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-[#F1F5F9]">
                      <FileText size={12} className="shrink-0 text-[#7965F5]" />
                      <span className="truncate">{src.documentName}</span>
                    </span>
                    <span className="shrink-0 rounded bg-[#38BDF8]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#38BDF8]">
                      {(src.similarityScore * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="mt-1 text-[10.5px] text-[#64748B]">
                    {src.chunkReference}
                  </div>
                  <p className="mt-2 line-clamp-3 leading-relaxed text-[#94A3B8]">
                    “{src.excerpt}”
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function AssistantMessage({
  message,
  isLast,
  showTimestamp,
  onRegenerate,
  onLoadDemo,
}: {
  message: ChatMessage
  isLast: boolean
  showTimestamp: boolean
  onRegenerate: () => void
  onLoadDemo: () => void
}) {
  const [copied, setCopied] = useState(false)
  const { showToast } = useToast()

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopied(true)
      showToast('Response copied to clipboard', 'success')
      setTimeout(() => setCopied(false), 1800)
    } catch {
      showToast('Unable to copy response', 'error')
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="group flex items-start gap-4"
    >
      <NeuralForgeAvatar />

      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex items-center gap-2">
          <span className="text-xs font-semibold text-[#F1F5F9]">
            NeuralForge
          </span>
          {message.usedRag && (
            <span className="rounded bg-[#38BDF8]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#38BDF8]">
              RAG
            </span>
          )}
          {message.isDemo && (
            <span className="rounded border border-[#222C3D] bg-[#111827] px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-[#94A3B8]">
              DEMO
            </span>
          )}
          {showTimestamp && (
            <span className="text-[11px] text-[#64748B]">
              {formatTime(message.timestamp)}
            </span>
          )}
        </div>

        {/* Clean, unboxed editorial presentation for AI messages */}
        <div
          className={
            message.isError
              ? 'rounded-xl border border-[#222C3D] bg-[#0D111B] p-4'
              : 'text-[#F1F5F9]'
          }
        >
          <MarkdownRenderer content={message.content} />

          {message.isError && (
            <div className="mt-3 flex flex-wrap gap-2 border-t border-[#222C3D] pt-3">
              <button
                type="button"
                onClick={onLoadDemo}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#222C3D] bg-[#161E2D] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-[#7965F5]/60 transition-colors"
              >
                <Sparkles size={13} className="text-[#7965F5]" /> Preview Demo
                Conversation
              </button>
            </div>
          )}
        </div>

        <SourcesAccordion message={message} />

        <div className="mt-2 flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-[#64748B] hover:bg-[#111827] hover:text-[#F1F5F9] transition-colors"
          >
            {copied ? (
              <>
                <Check size={12} className="text-[#22C55E]" /> Copied
              </>
            ) : (
              <>
                <Copy size={12} /> Copy
              </>
            )}
          </button>

          {isLast && (
            <button
              type="button"
              onClick={onRegenerate}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-[#64748B] hover:bg-[#111827] hover:text-[#F1F5F9] transition-colors"
            >
              <RotateCcw size={12} /> Regenerate
            </button>
          )}
        </div>
      </div>
    </motion.div>
  )
}

export function ChatMessages({
  onSelectPrompt,
}: {
  onSelectPrompt: (prompt: string) => void
}) {
  const {
    activeConversation,
    isSending,
    settings,
    regenerateLastResponse,
    loadDemoConversations,
  } = useChat()
  const bottomRef = useRef<HTMLDivElement>(null)

  const messages = activeConversation?.messages ?? []

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, isSending])

  if (!activeConversation || messages.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-10">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-2xl text-center"
        >
          <div className="mx-auto mb-5 flex h-11 w-11 items-center justify-center rounded-xl border border-[#7965F5]/35 bg-[#7965F5]/12 text-[#9e8cfc]">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="6" cy="7" r="2.2" fill="currentColor" />
              <circle cx="18" cy="7" r="2.2" fill="#38BDF8" />
              <circle cx="12" cy="17" r="2.4" fill="currentColor" />
              <path
                d="M7.9 8.4L10.7 14.8M16.1 8.4L13.3 14.8M8.3 7H15.7"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.85"
              />
            </svg>
          </div>

          <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[#F1F5F9] sm:text-3xl">
            Where should we begin?
          </h1>
          <p className="mt-2.5 text-sm text-[#94A3B8]">
            Ask a question, explore an idea, or bring your documents into the
            conversation.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-3 text-left sm:grid-cols-2">
            {SUGGESTED_PROMPTS.map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => onSelectPrompt(item.prompt)}
                className="group flex flex-col justify-between rounded-xl border border-[#222C3D] bg-[#111827] p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#7965F5]/50 hover:bg-[#161E2D]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#F1F5F9] group-hover:text-[#9e8cfc] transition-colors">
                    {item.title}
                  </span>
                  <ArrowUpRight
                    size={13}
                    className="shrink-0 text-[#64748B] group-hover:text-[#9e8cfc] transition-colors"
                  />
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#94A3B8]">
                  {item.prompt}
                </p>
              </button>
            ))}
          </div>
        </motion.div>
      </div>
    )
  }

  const lastAssistantIndex = messages.findLastIndex(
    (m) => m.role === 'assistant',
  )

  return (
    <div className="flex-1 overflow-y-auto px-4 py-7 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-7">
        {messages.map((msg, idx) =>
          msg.role === 'user' ? (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className="flex justify-end"
            >
              <div className="max-w-[82%] sm:max-w-[74%]">
                <div className="rounded-2xl rounded-tr-sm border border-[#222C3D] bg-[#161E2D] px-4 py-2.5 text-[13.5px] leading-relaxed text-[#F1F5F9]">
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>
                {settings.showTimestamps && (
                  <div className="mt-1 text-right text-[10.5px] text-[#64748B]">
                    {formatTime(msg.timestamp)}
                  </div>
                )}
              </div>
            </motion.div>
          ) : (
            <AssistantMessage
              key={msg.id}
              message={msg}
              isLast={idx === lastAssistantIndex && !isSending}
              showTimestamp={settings.showTimestamps}
              onRegenerate={regenerateLastResponse}
              onLoadDemo={loadDemoConversations}
            />
          ),
        )}

        {isSending && (
          <div className="flex items-start gap-4">
            <NeuralForgeAvatar />
            <div className="flex-1 space-y-2.5 pt-1">
              <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                <span className="inline-flex gap-1">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#7965F5] [animation-delay:-0.3s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#7965F5] [animation-delay:-0.15s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#7965F5]" />
                </span>
                <span>Generating with NeuralForge Local Model...</span>
              </div>
              <div className="space-y-2">
                <div className="h-3 w-3/4 animate-pulse rounded bg-[#161E2D]" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-[#161E2D]" />
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  )
}
