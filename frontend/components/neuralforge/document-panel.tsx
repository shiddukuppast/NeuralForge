'use client'

import { useRef, type ChangeEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  FileUp,
  Loader2,
  Trash2,
  X,
} from 'lucide-react'
import { useChat } from '@/context/chat-context'
import type { DocumentStatus } from '@/types'
import { useToast } from './toast'

function StatusBadge({ status }: { status: DocumentStatus }) {
  if (status === 'Indexed') {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-[#22C55E]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#22C55E]">
        <CheckCircle2 size={10} /> Indexed
      </span>
    )
  }
  if (status === 'Processing') {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-[#38BDF8]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#38BDF8]">
        <Loader2 size={10} className="animate-spin" /> Processing
      </span>
    )
  }
  if (status === 'Failed') {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-medium text-red-400">
        <AlertCircle size={10} /> Failed
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 rounded bg-[#7965F5]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#a594ff]">
      <Clock size={10} /> Uploaded
    </span>
  )
}

export function DocumentPanel({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const { documents, uploadFile, removeDocument, isUploading, ragEnabled } =
    useChat()
  const { showToast } = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const res = await uploadFile(file)
    if (res.ok) {
      showToast(res.message || `Uploaded ${file.name}`, 'info')
    } else if (res.message) {
      showToast(res.message, 'error')
    }
    e.target.value = ''
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 320, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          aria-label="Document knowledge panel"
          className="absolute inset-y-0 right-0 z-30 flex h-full min-h-0 shrink-0 flex-col overflow-hidden border-l border-[#222C3D] bg-[#0B0F18] shadow-2xl lg:static lg:shadow-none"
        >
          <div className="flex shrink-0 items-center justify-between border-b border-[#222C3D] px-4 py-3">
            <div>
              <h2 className="text-xs font-semibold text-[#F1F5F9]">
                Document Knowledge
              </h2>
              <p className="text-[11px] text-[#64748B]">
                {ragEnabled
                  ? 'RAG retrieval active'
                  : 'RAG retrieval paused'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close document panel"
              className="rounded-md p-1 text-[#64748B] hover:bg-[#111827] hover:text-[#F1F5F9] transition-colors"
            >
              <X size={15} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#222C3D] bg-[#111827] px-4 py-5 text-center hover:border-[#7965F5]/60 hover:bg-[#161E2D] transition-colors">
              {isUploading ? (
                <Loader2 size={18} className="mb-2 animate-spin text-[#7965F5]" />
              ) : (
                <FileUp size={18} className="mb-2 text-[#9e8cfc]" />
              )}
              <span className="text-xs font-medium text-[#F1F5F9]">
                {isUploading ? 'Uploading...' : 'Upload document'}
              </span>
              <span className="mt-1 text-[11px] text-[#64748B]">
                PDF, TXT, or DOCX
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.docx"
                className="sr-only"
                onChange={handleFileChange}
              />
            </label>

            <div>
              <div className="mb-2.5 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                Knowledge Base ({documents.length})
              </div>

              {documents.length === 0 ? (
                <div className="rounded-xl border border-[#222C3D] bg-[#111827] p-5 text-center text-xs text-[#64748B]">
                  No documents uploaded yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="group rounded-xl border border-[#222C3D] bg-[#111827] p-3 transition-colors hover:border-[#334155]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#161E2D] text-[#9e8cfc] border border-[#222C3D]">
                            <FileText size={13} />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-[#F1F5F9]">
                              {doc.name}
                            </p>
                            <p className="mt-0.5 text-[10.5px] text-[#64748B]">
                              {doc.fileType} · {doc.sizeLabel}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            void removeDocument(doc.id)
                            showToast(`Removed ${doc.name}`, 'info')
                          }}
                          aria-label={`Remove ${doc.name}`}
                          className="rounded p-1 text-[#64748B] opacity-70 hover:bg-[#161E2D] hover:text-red-400 hover:opacity-100 transition-colors"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <StatusBadge status={doc.status} />
                        {doc.isDemo && (
                          <span className="rounded border border-[#222C3D] bg-[#0D111B] px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-[#64748B]">
                            DEMO
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
