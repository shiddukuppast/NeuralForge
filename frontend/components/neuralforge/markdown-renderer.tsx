'use client'

import { useState, type ReactNode } from 'react'
import { Check, Copy } from 'lucide-react'

function renderInline(text: string): ReactNode[] {
  const tokens: ReactNode[] = []
  // Match inline code (`...`), bold (**...**), or italic (*...*)
  const regex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index))
    }
    const token = match[0]
    if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code
          key={match.index}
          className="rounded bg-[#0c1321] px-1.5 py-0.5 font-mono text-[12px] text-[#22d3ee] border border-[#263247]"
        >
          {token.slice(1, -1)}
        </code>,
      )
    } else if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={match.index} className="font-semibold text-[#f8fafc]">
          {token.slice(2, -2)}
        </strong>,
      )
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={match.index} className="italic text-[#cbd5e1]">
          {token.slice(1, -1)}
        </em>,
      )
    }
    lastIndex = regex.lastIndex
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex))
  }

  return tokens
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="my-3 overflow-hidden rounded-lg border border-[#263247] bg-[#090d18]">
      <div className="flex items-center justify-between border-b border-[#263247] bg-[#111827] px-3.5 py-2 text-[11px] text-[#94a3b8]">
        <span className="font-mono uppercase tracking-wider">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[11px] text-[#cbd5e1] hover:bg-[#1e293b] hover:text-white transition-colors"
        >
          {copied ? (
            <>
              <Check size={12} className="text-[#22c55e]" /> Copied
            </>
          ) : (
            <>
              <Copy size={12} /> Copy code
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-[12.5px] leading-relaxed text-[#e2e8f0]">
        <code>{code}</code>
      </pre>
    </div>
  )
}

function renderTextBlocks(blockText: string, keyPrefix: string): ReactNode[] {
  const lines = blockText.split('\n')
  const elements: ReactNode[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    if (!trimmed) {
      i++
      continue
    }

    // Headings
    if (trimmed.startsWith('### ')) {
      elements.push(
        <h3
          key={`${keyPrefix}-h3-${i}`}
          className="mt-3 mb-1.5 text-sm font-semibold text-[#f8fafc]"
        >
          {renderInline(trimmed.slice(4))}
        </h3>,
      )
      i++
      continue
    }
    if (trimmed.startsWith('## ')) {
      elements.push(
        <h2
          key={`${keyPrefix}-h2-${i}`}
          className="mt-3.5 mb-2 text-base font-semibold text-[#f8fafc]"
        >
          {renderInline(trimmed.slice(3))}
        </h2>,
      )
      i++
      continue
    }
    if (trimmed.startsWith('# ')) {
      elements.push(
        <h1
          key={`${keyPrefix}-h1-${i}`}
          className="mt-4 mb-2 text-lg font-semibold text-[#f8fafc]"
        >
          {renderInline(trimmed.slice(2))}
        </h1>,
      )
      i++
      continue
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      elements.push(
        <blockquote
          key={`${keyPrefix}-bq-${i}`}
          className="my-2 border-l-2 border-[#7357ff] pl-3 text-[#cbd5e1]"
        >
          {renderInline(trimmed.slice(2))}
        </blockquote>,
      )
      i++
      continue
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''))
        i++
      }
      elements.push(
        <ul
          key={`${keyPrefix}-ul-${i}`}
          className="my-2 list-disc space-y-1 pl-5 text-[#e2e8f0]"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>,
      )
      continue
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''))
        i++
      }
      elements.push(
        <ol
          key={`${keyPrefix}-ol-${i}`}
          className="my-2 list-decimal space-y-1.5 pl-5 text-[#e2e8f0]"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>,
      )
      continue
    }

    // Paragraph
    elements.push(
      <p key={`${keyPrefix}-p-${i}`} className="my-1.5 leading-relaxed text-[#e2e8f0]">
        {renderInline(line)}
      </p>,
    )
    i++
  }

  return elements
}

export function MarkdownRenderer({ content }: { content: string }) {
  const parts: ReactNode[] = []
  const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g
  let lastIndex = 0
  let match: RegExpExecArray | null
  let blockIdx = 0

  while ((match = codeBlockRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      const textSegment = content.slice(lastIndex, match.index)
      parts.push(...renderTextBlocks(textSegment, `seg-${blockIdx++}`))
    }
    parts.push(
      <CodeBlock
        key={`code-${blockIdx++}`}
        language={match[1]}
        code={match[2].replace(/\n$/, '')}
      />,
    )
    lastIndex = codeBlockRegex.lastIndex
  }

  if (lastIndex < content.length) {
    parts.push(...renderTextBlocks(content.slice(lastIndex), `seg-${blockIdx++}`))
  }

  return <div className="text-[13.5px] leading-relaxed">{parts}</div>
}
