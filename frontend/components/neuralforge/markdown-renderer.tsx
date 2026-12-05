'use client'

import { useState, type ReactNode } from 'react'
import { Check, Copy } from 'lucide-react'

function renderInline(text: string): ReactNode[] {
  const tokens: ReactNode[] = []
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
          className="rounded-md border border-[#222C3D] bg-[#0D111B] px-1.5 py-0.5 font-mono text-[12px] text-[#38BDF8]"
        >
          {token.slice(1, -1)}
        </code>,
      )
    } else if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={match.index} className="font-semibold text-[#F1F5F9]">
          {token.slice(2, -2)}
        </strong>,
      )
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={match.index} className="italic text-[#CBD5E1]">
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

function highlightCodeLine(line: string): ReactNode[] {
  const tokens: ReactNode[] = []
  const tokenRegex =
    /(#.*$|\/\/.*$|"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"])*"|'(?:\\.|[^'])*'|\b(?:def|class|import|from|return|async|await|const|let|var|function|export|if|else|elif|for|while|in|try|except|with|as|True|False|None|true|false|null|undefined|type|interface)\b|\b\d+(?:\.\d+)?\b)/g

  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(line.slice(lastIndex, match.index))
    }

    const tok = match[0]
    let className = 'text-[#E2E8F0]'

    if (tok.startsWith('#') || tok.startsWith('//')) {
      className = 'text-[#64748B] italic'
    } else if (
      tok.startsWith('"') ||
      tok.startsWith("'") ||
      tok.startsWith('"""') ||
      tok.startsWith("'''")
    ) {
      className = 'text-[#38BDF8]'
    } else if (/^\d/.test(tok)) {
      className = 'text-[#F59E0B]'
    } else {
      className = 'text-[#A594FF] font-medium'
    }

    tokens.push(
      <span key={match.index} className={className}>
        {tok}
      </span>,
    )
    lastIndex = tokenRegex.lastIndex
  }

  if (lastIndex < line.length) {
    tokens.push(line.slice(lastIndex))
  }

  return tokens.length > 0 ? tokens : [' ']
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

  const lines = code.split('\n')

  return (
    <div className="my-4 overflow-hidden rounded-xl border border-[#222C3D] bg-[#0B0F18]">
      <div className="flex items-center justify-between border-b border-[#222C3D] bg-[#111827] px-3.5 py-2 text-[11px] text-[#94A3B8]">
        <span className="font-mono uppercase tracking-wider text-[#94A3B8]">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] text-[#CBD5E1] hover:bg-[#161E2D] hover:text-[#F1F5F9] transition-colors"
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
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-[12.5px] leading-relaxed text-[#E2E8F0]">
        <code>
          {lines.map((line, idx) => (
            <div key={idx} className="min-h-[1.25em]">
              {highlightCodeLine(line)}
            </div>
          ))}
        </code>
      </pre>
    </div>
  )
}

function parseTableRow(row: string): string[] {
  return row
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim())
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim()
  return /^\|?(\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?$/.test(trimmed)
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

    // Horizontal rule
    if (/^---+$/.test(trimmed)) {
      elements.push(
        <hr key={`${keyPrefix}-hr-${i}`} className="my-4 border-[#222C3D]" />,
      )
      i++
      continue
    }

    // Markdown Table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = parseTableRow(trimmed)
      i += 2
      const rows: string[][] = []
      while (i < lines.length && lines[i].trim().includes('|')) {
        rows.push(parseTableRow(lines[i]))
        i++
      }
      elements.push(
        <div
          key={`${keyPrefix}-tbl-${i}`}
          className="my-4 overflow-x-auto rounded-xl border border-[#222C3D] bg-[#0D111B]"
        >
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#222C3D] bg-[#111827] text-[#F1F5F9]">
                {headers.map((header, hIdx) => (
                  <th key={hIdx} className="px-3.5 py-2.5 font-semibold">
                    {renderInline(header)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#222C3D]/70 text-[#CBD5E1]">
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-[#111827]/60">
                  {headers.map((_, cIdx) => (
                    <td key={cIdx} className="px-3.5 py-2.5">
                      {renderInline(row[cIdx] || '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      )
      continue
    }

    // Headings
    if (trimmed.startsWith('### ')) {
      elements.push(
        <h3
          key={`${keyPrefix}-h3-${i}`}
          className="mt-4 mb-1.5 text-[14.5px] font-semibold text-[#F1F5F9]"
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
          className="mt-5 mb-2 text-base font-semibold text-[#F1F5F9]"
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
          className="mt-5 mb-2.5 text-lg font-semibold text-[#F1F5F9]"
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
          className="my-3 border-l-2 border-[#7965F5] bg-[#111827]/50 py-1.5 pl-3.5 pr-3 text-[#CBD5E1] rounded-r-lg"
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
          className="my-2.5 list-disc space-y-1.5 pl-5 text-[#E2E8F0]"
        >
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item)}
            </li>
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
          className="my-2.5 list-decimal space-y-1.5 pl-5 text-[#E2E8F0]"
        >
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item)}
            </li>
          ))}
        </ol>,
      )
      continue
    }

    // Paragraph
    elements.push(
      <p
        key={`${keyPrefix}-p-${i}`}
        className="my-2 leading-[1.7] text-[#E2E8F0]"
      >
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

  return <div className="text-[14px] leading-[1.7]">{parts}</div>
}
