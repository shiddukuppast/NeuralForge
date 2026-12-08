'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useAuth } from '@/context/auth-context'
import {
  DEFAULT_GENERATION_SETTINGS,
  DEFAULT_USER_SETTINGS,
} from '@/lib/v1-config'
import { ApiError } from '@/services/api'
import {
  deleteRemoteConversation,
  fetchConversationById,
  fetchConversations,
  fetchHealth,
  fetchModelInfo,
  fetchModelStatus,
  sendChatMessage,
} from '@/services/chat'
import type {
  BackendConversationDetail,
  BackendConversationSummary,
  ChatMessage,
  Conversation,
  GenerationSettings,
  HealthResponse,
  ModelInfoResponse,
  ModelStatusResponse,
  UserSettings,
} from '@/types'

const SETTINGS_STORAGE_KEY = 'neuralforge_v1_settings'
const LEGACY_STORAGE_KEYS = [
  'neuralforge_chats_v1',
  'neuralforge_v1_chats',
  'neuralforge_docs_v1',
]

export type ModelStatus = 'Loaded' | 'Unavailable'

function sortByUpdatedDesc(items: Conversation[]): Conversation[] {
  return [...items].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  )
}

function mapSummaryToConversation(
  summary: BackendConversationSummary,
  existing?: Conversation,
): Conversation {
  return {
    id: summary.id,
    title: summary.title,
    createdAt: summary.created_at,
    updatedAt: summary.updated_at,
    messageCount: summary.message_count,
    messagesLoaded: existing?.messagesLoaded ?? false,
    isLocalOnly: false,
    messages: existing?.messages ?? [],
  }
}

function mapDetailToConversation(detail: BackendConversationDetail): Conversation {
  return {
    id: detail.id,
    title: detail.title,
    createdAt: detail.created_at,
    updatedAt: detail.updated_at,
    messageCount: detail.message_count,
    messagesLoaded: true,
    isLocalOnly: false,
    messages: detail.messages.map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      timestamp: m.created_at,
    })),
  }
}

export interface ActionResult {
  ok: boolean
  error?: string
}

interface ChatContextValue {
  conversations: Conversation[]
  activeChatId: string | null
  activeConversation: Conversation | null
  isSending: boolean
  isLoadingConversation: boolean
  isLoadingHistory: boolean
  deletingChatId: string | null
  conversationError: string | null
  backendConnected: boolean | null
  mongodbConnected: boolean | null
  modelStatus: ModelStatus
  modelStatusInfo: ModelStatusResponse | null
  modelInfo: ModelInfoResponse | null
  healthInfo: HealthResponse | null
  isCheckingBackend: boolean
  settings: UserSettings
  checkBackendStatus: () => Promise<void>
  refreshConversations: () => Promise<void>
  selectChat: (chatId: string | null) => void
  clearConversationError: () => void
  createNewChat: () => void
  renameChat: (chatId: string, title: string) => void
  deleteChat: (chatId: string) => Promise<ActionResult>
  clearActiveConversation: () => Promise<ActionResult>
  clearAllHistory: () => Promise<ActionResult>
  sendMessage: (content: string) => Promise<void>
  regenerateLastResponse: () => Promise<void>
  updateSettings: (partial: Partial<UserSettings>) => void
  updateGenerationSettings: (partial: Partial<GenerationSettings>) => void
  resetGenerationSettings: () => void
}

const ChatContext = createContext<ChatContextValue | null>(null)

export function ChatProvider({ children }: { children: ReactNode }) {
  const {
    user,
    isAuthenticated,
    isLoading: isAuthLoading,
    refreshSession,
  } = useAuth()

  const currentUserId = isAuthenticated && user ? user.id : null
  const activeUserIdRef = useRef<string | null>(currentUserId)
  activeUserIdRef.current = currentUserId

  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeChatId, setActiveChatId] = useState<string | null>(null)
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_USER_SETTINGS)
  const [isSending, setIsSending] = useState(false)
  const [isLoadingConversation, setIsLoadingConversation] = useState(false)
  const [isLoadingHistory, setIsLoadingHistory] = useState(false)
  const [deletingChatId, setDeletingChatId] = useState<string | null>(null)
  const [conversationError, setConversationError] = useState<string | null>(null)
  const [backendConnected, setBackendConnected] = useState<boolean | null>(null)
  const [mongodbConnected, setMongodbConnected] = useState<boolean | null>(null)
  const [modelStatusInfo, setModelStatusInfo] =
    useState<ModelStatusResponse | null>(null)
  const [modelInfo, setModelInfo] = useState<ModelInfoResponse | null>(null)
  const [healthInfo, setHealthInfo] = useState<HealthResponse | null>(null)
  const [isCheckingBackend, setIsCheckingBackend] = useState(false)
  const [hydrated, setHydrated] = useState(false)

  const handleUnauthorizedError = useCallback(
    (err: unknown): boolean => {
      if (err instanceof ApiError && err.status === 401) {
        setConversations([])
        setActiveChatId(null)
        setConversationError(null)
        void refreshSession()
        return true
      }
      return false
    },
    [refreshSession],
  )

  const refreshConversations = useCallback(async () => {
    const requestUserId = activeUserIdRef.current
    if (!requestUserId) {
      setConversations([])
      setActiveChatId(null)
      return
    }

    setIsLoadingHistory(true)
    try {
      const remoteSummaries = await fetchConversations()
      if (activeUserIdRef.current !== requestUserId) return

      setConversations((prev) => {
        const byId = new Map(prev.map((c) => [c.id, c]))
        const localOnly = prev.filter((c) => c.isLocalOnly)
        const synced = remoteSummaries.map((s) =>
          mapSummaryToConversation(s, byId.get(s.id)),
        )
        return sortByUpdatedDesc([...localOnly, ...synced])
      })
    } catch (err) {
      if (activeUserIdRef.current !== requestUserId) return
      handleUnauthorizedError(err)
      throw err
    } finally {
      if (activeUserIdRef.current === requestUserId) {
        setIsLoadingHistory(false)
      }
    }
  }, [handleUnauthorizedError])

  const checkBackendStatus = useCallback(async () => {
    const requestUserId = activeUserIdRef.current
    setIsCheckingBackend(true)
    try {
      const [health, statusPayload, infoPayload] = await Promise.all([
        fetchHealth(),
        fetchModelStatus(),
        fetchModelInfo(),
      ])
      setBackendConnected(true)
      setHealthInfo(health)
      setModelStatusInfo(statusPayload)
      setModelInfo(infoPayload)
      setMongodbConnected(health.mongodb.connected)

      if (
        health.mongodb.connected &&
        requestUserId &&
        activeUserIdRef.current === requestUserId
      ) {
        try {
          await refreshConversations()
        } catch {
          // Keep state consistent if list fetch fails
        }
      }
    } catch {
      setBackendConnected(false)
      setMongodbConnected(false)
      setHealthInfo(null)
      setModelStatusInfo(null)
      setModelInfo(null)
    } finally {
      setIsCheckingBackend(false)
    }
  }, [refreshConversations])

  // Hydrate generation/UI settings and remove any legacy shared localStorage chat caches
  useEffect(() => {
    try {
      for (const legacyKey of LEGACY_STORAGE_KEYS) {
        localStorage.removeItem(legacyKey)
      }
      const savedSettings = localStorage.getItem(SETTINGS_STORAGE_KEY)
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings) as Partial<UserSettings>
        setSettings({
          enterToSend: parsed.enterToSend ?? DEFAULT_USER_SETTINGS.enterToSend,
          showTimestamps:
            parsed.showTimestamps ?? DEFAULT_USER_SETTINGS.showTimestamps,
          generation: {
            ...DEFAULT_GENERATION_SETTINGS,
            ...(parsed.generation ?? {}),
          },
        })
      }
    } catch {
      // ignore invalid saved settings
    }
    setHydrated(true)
  }, [])

  // Strictly reset conversation state whenever the authenticated user changes (login, switch, logout)
  useEffect(() => {
    if (isAuthLoading) return

    setConversations([])
    setActiveChatId(null)
    setConversationError(null)
    setIsSending(false)
    setIsLoadingConversation(false)
    setDeletingChatId(null)

    void checkBackendStatus()
  }, [currentUserId, isAuthLoading, checkBackendStatus])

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

  const modelStatus: ModelStatus = modelStatusInfo?.loaded
    ? 'Loaded'
    : 'Unavailable'

  const clearConversationError = useCallback(() => {
    setConversationError(null)
  }, [])

  const selectChat = useCallback(
    (chatId: string | null) => {
      setConversationError(null)
      setActiveChatId(chatId)
      if (!chatId) return

      const requestUserId = activeUserIdRef.current
      if (!requestUserId) return

      const target = conversations.find((c) => c.id === chatId)
      if (!target || target.isLocalOnly || target.messagesLoaded) return

      setIsLoadingConversation(true)
      void fetchConversationById(chatId)
        .then((detail) => {
          if (activeUserIdRef.current !== requestUserId) return
          const hydratedConv = mapDetailToConversation(detail)
          setConversations((prev) =>
            prev.map((c) => (c.id === chatId ? hydratedConv : c)),
          )
        })
        .catch((err) => {
          if (activeUserIdRef.current !== requestUserId) return
          if (handleUnauthorizedError(err)) return

          const message =
            err instanceof Error
              ? err.message
              : 'Unable to load conversation messages.'
          setConversationError(message)
          if (err instanceof ApiError && (err.status === 404 || err.status === 400)) {
            setConversations((prev) => prev.filter((c) => c.id !== chatId))
            setActiveChatId(null)
          }
        })
        .finally(() => {
          if (activeUserIdRef.current === requestUserId) {
            setIsLoadingConversation(false)
          }
        })
    },
    [conversations, handleUnauthorizedError],
  )

  const createNewChat = useCallback(() => {
    setConversationError(null)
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
    async (chatId: string): Promise<ActionResult> => {
      const requestUserId = activeUserIdRef.current
      if (!requestUserId) {
        return { ok: false, error: 'Authentication required.' }
      }
      if (deletingChatId) {
        return { ok: false, error: 'Another deletion is already in progress.' }
      }
      const target = conversations.find((c) => c.id === chatId)
      if (!target) {
        return { ok: false, error: 'Conversation not found.' }
      }

      if (!target.isLocalOnly) {
        setDeletingChatId(chatId)
        try {
          await deleteRemoteConversation(chatId)
        } catch (err) {
          setDeletingChatId(null)
          if (handleUnauthorizedError(err)) {
            return { ok: false, error: 'Session expired. Please sign in again.' }
          }
          return {
            ok: false,
            error:
              err instanceof Error
                ? err.message
                : 'Failed to delete conversation from backend.',
          }
        }
        setDeletingChatId(null)
      }

      if (activeUserIdRef.current !== requestUserId) {
        return { ok: true }
      }

      setConversations((prev) => prev.filter((c) => c.id !== chatId))
      if (activeChatId === chatId) {
        setActiveChatId(null)
      }
      return { ok: true }
    },
    [activeChatId, conversations, deletingChatId, handleUnauthorizedError],
  )

  const clearActiveConversation = useCallback(async (): Promise<ActionResult> => {
    if (!activeChatId) return { ok: false, error: 'No active conversation.' }
    return deleteChat(activeChatId)
  }, [activeChatId, deleteChat])

  const clearAllHistory = useCallback(async (): Promise<ActionResult> => {
    const requestUserId = activeUserIdRef.current
    if (!requestUserId) {
      return { ok: false, error: 'Authentication required.' }
    }

    const remoteChats = conversations.filter((c) => !c.isLocalOnly)
    const results = await Promise.allSettled(
      remoteChats.map(async (c) => {
        await deleteRemoteConversation(c.id)
        return c.id
      }),
    )

    if (activeUserIdRef.current !== requestUserId) {
      return { ok: true }
    }

    const deletedIds = new Set<string>(
      conversations.filter((c) => c.isLocalOnly).map((c) => c.id),
    )
    let firstError: string | undefined

    for (const res of results) {
      if (res.status === 'fulfilled') {
        deletedIds.add(res.value)
      } else {
        if (handleUnauthorizedError(res.reason)) {
          return { ok: false, error: 'Session expired. Please sign in again.' }
        }
        if (!firstError) {
          firstError =
            res.reason instanceof Error
              ? res.reason.message
              : 'Failed to delete one or more conversations.'
        }
      }
    }

    setConversations((prev) => prev.filter((c) => !deletedIds.has(c.id)))
    if (activeChatId && deletedIds.has(activeChatId)) {
      setActiveChatId(null)
    }

    if (firstError) {
      return { ok: false, error: firstError }
    }
    return { ok: true }
  }, [activeChatId, conversations, handleUnauthorizedError])

  const sendMessage = useCallback(
    async (rawContent: string) => {
      const content = rawContent.trim()
      const requestUserId = activeUserIdRef.current
      if (!content || isSending || !requestUserId) return

      setConversationError(null)
      const nowIso = new Date().toISOString()
      const tempUserMsg: ChatMessage = {
        id: `msg-${Date.now()}-u`,
        role: 'user',
        content,
        timestamp: nowIso,
      }

      const currentConv = activeChatId
        ? conversations.find((c) => c.id === activeChatId) ?? null
        : null
      const backendConversationId =
        currentConv && !currentConv.isLocalOnly ? currentConv.id : null

      const tempChatId = activeChatId ?? `local-temp-${Date.now()}`

      if (!activeChatId) {
        const title =
          content.length > 42 ? `${content.slice(0, 42).trim()}...` : content
        const newChat: Conversation = {
          id: tempChatId,
          title,
          createdAt: nowIso,
          updatedAt: nowIso,
          messageCount: 1,
          messagesLoaded: true,
          isLocalOnly: true,
          messages: [tempUserMsg],
        }
        setConversations((prev) => [newChat, ...prev])
        setActiveChatId(tempChatId)
      } else {
        setConversations((prev) =>
          sortByUpdatedDesc(
            prev.map((c) =>
              c.id === tempChatId
                ? {
                    ...c,
                    updatedAt: nowIso,
                    messages: [...c.messages, tempUserMsg],
                  }
                : c,
            ),
          ),
        )
      }

      setIsSending(true)
      try {
        const {
          temperature,
          maxNewTokens,
          topK,
          topP,
          repetitionPenalty,
        } = settings.generation

        const response = await sendChatMessage({
          conversation_id: backendConversationId,
          message: content,
          settings: {
            max_new_tokens: maxNewTokens,
            temperature,
            top_k: topK,
            top_p: topP,
            repetition_penalty: repetitionPenalty,
          },
        })

        if (activeUserIdRef.current !== requestUserId) return

        setBackendConnected(true)
        setMongodbConnected(true)

        const realConvId = response.conversation_id
        const assistantMessage: ChatMessage = {
          id: response.assistant_message_id,
          role: 'assistant',
          content: response.assistant_message,
          timestamp: response.created_at,
        }

        setConversations((prev) =>
          sortByUpdatedDesc(
            prev.map((c) => {
              if (c.id !== tempChatId) return c
              const updatedMessages = c.messages.map((m) =>
                m.id === tempUserMsg.id ? { ...m, id: response.user_message_id } : m,
              )
              return {
                ...c,
                id: realConvId,
                updatedAt: response.created_at,
                isLocalOnly: false,
                messagesLoaded: true,
                messageCount: (c.messageCount ?? 0) + 2,
                messages: [...updatedMessages, assistantMessage],
              }
            }),
          ),
        )
        setActiveChatId(realConvId)
        void refreshConversations().catch(() => undefined)
      } catch (err) {
        if (activeUserIdRef.current !== requestUserId) return
        if (handleUnauthorizedError(err)) return

        const isOffline = err instanceof ApiError && err.isNetworkError
        if (isOffline) {
          setBackendConnected(false)
          setMongodbConnected(false)
          setModelStatusInfo(null)
          setModelInfo(null)
          setHealthInfo(null)
        }
        const errorNotice: ChatMessage = {
          id: `msg-${Date.now()}-err`,
          role: 'assistant',
          content: isOffline
            ? `**Inference Backend Unavailable**\n\nUnable to connect to the local NeuralForge FastAPI server (\`POST /api/chat\`).\n\nEnsure the backend server is running and \`NEXT_PUBLIC_API_BASE\` is reachable.`
            : err instanceof Error
              ? err.message
              : 'Failed to receive a response from the NeuralForge backend.',
          timestamp: new Date().toISOString(),
          isError: true,
        }

        setConversations((prev) =>
          prev.map((c) =>
            c.id === tempChatId
              ? {
                  ...c,
                  updatedAt: new Date().toISOString(),
                  messages: [...c.messages, errorNotice],
                }
              : c,
          ),
        )
      } finally {
        if (activeUserIdRef.current === requestUserId) {
          setIsSending(false)
        }
      }
    },
    [
      activeChatId,
      conversations,
      handleUnauthorizedError,
      isSending,
      refreshConversations,
      settings.generation,
    ],
  )

  const regenerateLastResponse = useCallback(async () => {
    if (!activeConversation || isSending) return
    const lastUserMessage = [...activeConversation.messages]
      .reverse()
      .find((m) => m.role === 'user')
    if (!lastUserMessage) return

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

  const updateSettings = useCallback((partial: Partial<UserSettings>) => {
    setSettings((prev) => ({
      ...prev,
      ...partial,
    }))
  }, [])

  const updateGenerationSettings = useCallback(
    (partial: Partial<GenerationSettings>) => {
      setSettings((prev) => ({
        ...prev,
        generation: {
          ...prev.generation,
          ...partial,
        },
      }))
    },
    [],
  )

  const resetGenerationSettings = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      generation: DEFAULT_GENERATION_SETTINGS,
    }))
  }, [])

  return (
    <ChatContext.Provider
      value={{
        conversations,
        activeChatId,
        activeConversation,
        isSending,
        isLoadingConversation,
        isLoadingHistory,
        deletingChatId,
        conversationError,
        backendConnected,
        mongodbConnected,
        modelStatus,
        modelStatusInfo,
        modelInfo,
        healthInfo,
        isCheckingBackend,
        settings,
        checkBackendStatus,
        refreshConversations,
        selectChat,
        clearConversationError,
        createNewChat,
        renameChat,
        deleteChat,
        clearActiveConversation,
        clearAllHistory,
        sendMessage,
        regenerateLastResponse,
        updateSettings,
        updateGenerationSettings,
        resetGenerationSettings,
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
