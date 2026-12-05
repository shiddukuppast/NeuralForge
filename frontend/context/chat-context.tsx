'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  DEFAULT_USER_SETTINGS,
  DEMO_CONVERSATIONS,
  DEMO_DOCUMENTS,
} from '@/lib/mock-data'
import { ApiError } from '@/services/api'
import {
  createRemoteChat,
  deleteRemoteChat,
  fetchChats,
  sendChatMessage,
} from '@/services/chat'
import {
  deleteRemoteDocument,
  fetchDocuments,
  uploadDocument,
} from '@/services/documents'
import type {
  ChatMessage,
  Conversation,
  UploadedDocument,
  UserSettings,
} from '@/types'

const CHATS_STORAGE_KEY = 'neuralforge_chats_v1'
const DOCS_STORAGE_KEY = 'neuralforge_docs_v1'
const SETTINGS_STORAGE_KEY = 'neuralforge_settings_v1'

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function getFileType(name: string): string {
  const ext = name.split('.').pop()?.toUpperCase()
  if (ext === 'PDF' || ext === 'TXT' || ext === 'DOCX') return ext
  return ext || 'FILE'
}

interface ChatContextValue {
  conversations: Conversation[]
  activeChatId: string | null
  activeConversation: Conversation | null
  documents: UploadedDocument[]
  ragEnabled: boolean
  isSending: boolean
  isUploading: boolean
  backendConnected: boolean | null
  settings: UserSettings
  setRagEnabled: (enabled: boolean) => void
  selectChat: (chatId: string | null) => void
  createNewChat: () => void
  renameChat: (chatId: string, title: string) => void
  deleteChat: (chatId: string) => Promise<void>
  clearAllHistory: () => void
  sendMessage: (content: string) => Promise<void>
  regenerateLastResponse: () => Promise<void>
  uploadFile: (file: File) => Promise<{ ok: boolean; message?: string }>
  removeDocument: (documentId: string) => Promise<void>
  updateSettings: (partial: Partial<UserSettings>) => void
  loadDemoConversations: () => void
}

const ChatContext = createContext<ChatContextValue | null>(null)

export function ChatProvider({ children }: { children: ReactNode }) {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeChatId, setActiveChatId] = useState<string | null>(null)
  const [documents, setDocuments] = useState<UploadedDocument[]>([])
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_USER_SETTINGS)
  const [ragEnabled, setRagEnabled] = useState<boolean>(
    DEFAULT_USER_SETTINGS.defaultRagEnabled,
  )
  const [isSending, setIsSending] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [backendConnected, setBackendConnected] = useState<boolean | null>(null)
  const [hydrated, setHydrated] = useState(false)

  // Hydrate from localStorage, then try syncing with FastAPI backend
  useEffect(() => {
    try {
      const savedSettings = localStorage.getItem(SETTINGS_STORAGE_KEY)
      if (savedSettings) {
        const parsed = {
          ...DEFAULT_USER_SETTINGS,
          ...(JSON.parse(savedSettings) as Partial<UserSettings>),
        }
        setSettings(parsed)
        setRagEnabled(parsed.defaultRagEnabled)
      }

      const savedChats = localStorage.getItem(CHATS_STORAGE_KEY)
      if (savedChats) {
        setConversations(JSON.parse(savedChats) as Conversation[])
      } else {
        setConversations(DEMO_CONVERSATIONS)
      }

      const savedDocs = localStorage.getItem(DOCS_STORAGE_KEY)
      if (savedDocs) {
        setDocuments(JSON.parse(savedDocs) as UploadedDocument[])
      } else {
        setDocuments(DEMO_DOCUMENTS)
      }
    } catch {
      setConversations(DEMO_CONVERSATIONS)
      setDocuments(DEMO_DOCUMENTS)
    }
    setHydrated(true)

    // Probe backend quietly for existing chats/docs
    void (async () => {
      try {
        const [remoteChats, remoteDocs] = await Promise.all([
          fetchChats(),
          fetchDocuments(),
        ])
        setBackendConnected(true)
        if (Array.isArray(remoteChats) && remoteChats.length > 0) {
          setConversations(remoteChats)
        }
        if (Array.isArray(remoteDocs)) {
          setDocuments(remoteDocs)
        }
      } catch {
        setBackendConnected(false)
      }
    })()
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(conversations))
    } catch {
      // ignore storage quota errors
    }
  }, [conversations, hydrated])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(documents))
    } catch {
      // ignore storage quota errors
    }
  }, [documents, hydrated])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings))
    } catch {
      // ignore storage quota errors
    }
  }, [settings, hydrated])

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeChatId) ?? null,
    [conversations, activeChatId],
  )

  const selectChat = useCallback((chatId: string | null) => {
    setActiveChatId(chatId)
  }, [])

  const createNewChat = useCallback(() => {
    setActiveChatId(null)
  }, [])

  const renameChat = useCallback((chatId: string, title: string) => {
    const trimmed = title.trim()
    if (!trimmed) return
    setConversations((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, title: trimmed } : c)),
    )
  }, [])

  const deleteChat = useCallback(
    async (chatId: string) => {
      setConversations((prev) => prev.filter((c) => c.id !== chatId))
      if (activeChatId === chatId) {
        setActiveChatId(null)
      }
      try {
        await deleteRemoteChat(chatId)
      } catch {
        // Backend may not be running yet; local deletion still succeeds
      }
    },
    [activeChatId],
  )

  const clearAllHistory = useCallback(() => {
    setConversations([])
    setActiveChatId(null)
    try {
      localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify([]))
    } catch {
      // ignore
    }
  }, [])

  const loadDemoConversations = useCallback(() => {
    setConversations(DEMO_CONVERSATIONS)
    setActiveChatId(DEMO_CONVERSATIONS[0].id)
  }, [])

  const sendMessage = useCallback(
    async (rawContent: string) => {
      const content = rawContent.trim()
      if (!content || isSending) return

      const nowIso = new Date().toISOString()
      const userMsg: ChatMessage = {
        id: `msg-${Date.now()}-u`,
        role: 'user',
        content,
        timestamp: nowIso,
        usedRag: ragEnabled,
      }

      let targetChatId = activeChatId
      let historyForRequest: Array<{ role: 'user' | 'assistant'; content: string }> =
        []

      if (!targetChatId) {
        targetChatId = `chat-${Date.now()}`
        const title =
          content.length > 42 ? `${content.slice(0, 42).trim()}...` : content
        const newChat: Conversation = {
          id: targetChatId,
          title,
          createdAt: nowIso,
          updatedAt: nowIso,
          messages: [userMsg],
        }
        setConversations((prev) => [newChat, ...prev])
        setActiveChatId(targetChatId)

        // Fire-and-forget remote chat creation if backend is available
        void createRemoteChat(title).catch(() => undefined)
      } else {
        const existing = conversations.find((c) => c.id === targetChatId)
        historyForRequest = (existing?.messages ?? [])
          .filter((m) => !m.isError)
          .map((m) => ({ role: m.role, content: m.content }))

        setConversations((prev) =>
          prev.map((c) =>
            c.id === targetChatId
              ? {
                  ...c,
                  updatedAt: nowIso,
                  messages: [...c.messages, userMsg],
                }
              : c,
          ),
        )
      }

      setIsSending(true)
      try {
        const activeDocIds = ragEnabled
          ? documents.filter((d) => !d.isDemo).map((d) => d.id)
          : []

        const response = await sendChatMessage({
          chatId: targetChatId,
          message: content,
          useRag: ragEnabled,
          documentIds: activeDocIds,
          history: historyForRequest,
        })

        setBackendConnected(true)
        setConversations((prev) =>
          prev.map((c) =>
            c.id === targetChatId
              ? {
                  ...c,
                  updatedAt: new Date().toISOString(),
                  messages: [...c.messages, response.message],
                }
              : c,
          ),
        )
      } catch (err) {
        const isOffline = err instanceof ApiError && err.isNetworkError
        if (isOffline) {
          setBackendConnected(false)
        }
        const errorNotice: ChatMessage = {
          id: `msg-${Date.now()}-err`,
          role: 'assistant',
          content: isOffline
            ? `**Local Backend Not Connected**\n\nYour message was queued in the UI, but the NeuralForge FastAPI inference server is not reachable yet.\n\n- **Target Model**: \`Qwen2.5-0.5B-Instruct\` (LoRA · Local CPU)\n- **RAG Mode**: ${ragEnabled ? 'Enabled (*Use document knowledge*)' : 'Disabled (Model knowledge only)'}\n\nStart your FastAPI backend on \`NEXT_PUBLIC_API_BASE_URL\` (\`http://localhost:8000\`) to generate live responses.`
            : err instanceof Error
              ? err.message
              : 'Failed to receive a response from the NeuralForge backend.',
          timestamp: new Date().toISOString(),
          usedRag: ragEnabled,
          isError: true,
        }

        setConversations((prev) =>
          prev.map((c) =>
            c.id === targetChatId
              ? {
                  ...c,
                  updatedAt: new Date().toISOString(),
                  messages: [...c.messages, errorNotice],
                }
              : c,
          ),
        )
      } finally {
        setIsSending(false)
      }
    },
    [activeChatId, conversations, documents, isSending, ragEnabled],
  )

  const regenerateLastResponse = useCallback(async () => {
    if (!activeConversation || isSending) return
    const lastUserMessage = [...activeConversation.messages]
      .reverse()
      .find((m) => m.role === 'user')
    if (!lastUserMessage) return

    // Remove trailing assistant messages after the last user message
    const lastUserIndex = activeConversation.messages.findLastIndex(
      (m) => m.id === lastUserMessage.id,
    )
    const trimmedMessages = activeConversation.messages.slice(0, lastUserIndex)

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id ? { ...c, messages: trimmedMessages } : c,
      ),
    )

    await sendMessage(lastUserMessage.content)
  }, [activeConversation, isSending, sendMessage])

  const uploadFile = useCallback(
    async (file: File): Promise<{ ok: boolean; message?: string }> => {
      const ext = file.name.split('.').pop()?.toLowerCase()
      if (!ext || !['pdf', 'txt', 'docx'].includes(ext)) {
        return {
          ok: false,
          message: 'Unsupported format. Please upload PDF, TXT, or DOCX files.',
        }
      }

      const tempId = `doc-${Date.now()}`
      const localDoc: UploadedDocument = {
        id: tempId,
        name: file.name,
        fileType: getFileType(file.name),
        sizeBytes: file.size,
        sizeLabel: formatBytes(file.size),
        status: 'Processing',
        uploadedAt: new Date().toISOString(),
      }

      setDocuments((prev) => [localDoc, ...prev])
      setIsUploading(true)

      try {
        const uploaded = await uploadDocument(file)
        setBackendConnected(true)
        setDocuments((prev) =>
          prev.map((d) => (d.id === tempId ? uploaded : d)),
        )
        return { ok: true }
      } catch (err) {
        if (err instanceof ApiError && err.isNetworkError) {
          setBackendConnected(false)
          // Mark honestly as Uploaded (pending backend indexing) without faking embeddings
          setDocuments((prev) =>
            prev.map((d) =>
              d.id === tempId ? { ...d, status: 'Uploaded' } : d,
            ),
          )
          return {
            ok: true,
            message:
              'File attached locally. Connect FastAPI backend to index into Qdrant.',
          }
        }
        setDocuments((prev) =>
          prev.map((d) => (d.id === tempId ? { ...d, status: 'Failed' } : d)),
        )
        return {
          ok: false,
          message:
            err instanceof Error ? err.message : 'Document upload failed.',
        }
      } finally {
        setIsUploading(false)
      }
    },
    [],
  )

  const removeDocument = useCallback(async (documentId: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== documentId))
    try {
      await deleteRemoteDocument(documentId)
    } catch {
      // Backend may be offline; local removal succeeds
    }
  }, [])

  const updateSettings = useCallback((partial: Partial<UserSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial }
      if (partial.defaultRagEnabled !== undefined) {
        setRagEnabled(partial.defaultRagEnabled)
      }
      return next
    })
  }, [])

  return (
    <ChatContext.Provider
      value={{
        conversations,
        activeChatId,
        activeConversation,
        documents,
        ragEnabled,
        isSending,
        isUploading,
        backendConnected,
        settings,
        setRagEnabled,
        selectChat,
        createNewChat,
        renameChat,
        deleteChat,
        clearAllHistory,
        sendMessage,
        regenerateLastResponse,
        uploadFile,
        removeDocument,
        updateSettings,
        loadDemoConversations,
      }}
    >
      {children}
    </ChatContext.Provider>
  )
}

export function useChat(): ChatContextValue {
  const ctx = useContext(ChatContext)
  if (!ctx) {
    throw new Error('useChat must be used within a ChatProvider')
  }
  return ctx
}
