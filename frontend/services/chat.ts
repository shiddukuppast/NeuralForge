import type {
  BackendConversationDetail,
  BackendConversationSummary,
  HealthResponse,
  ModelInfoResponse,
  ModelStatusResponse,
  SendChatPayload,
  SendChatResponse,
} from '@/types'
import { apiRequest } from './api'

/**
 * GET /api/health
 */
export async function fetchHealth(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>('/api/health', { method: 'GET' })
}

/**
 * GET /api/model/status
 */
export async function fetchModelStatus(): Promise<ModelStatusResponse> {
  return apiRequest<ModelStatusResponse>('/api/model/status', { method: 'GET' })
}

/**
 * GET /api/model/info
 */
export async function fetchModelInfo(): Promise<ModelInfoResponse> {
  return apiRequest<ModelInfoResponse>('/api/model/info', { method: 'GET' })
}

/**
 * GET /api/conversations
 */
export async function fetchConversations(): Promise<BackendConversationSummary[]> {
  return apiRequest<BackendConversationSummary[]>('/api/conversations', {
    method: 'GET',
  })
}

/**
 * GET /api/conversations/{conversation_id}
 */
export async function fetchConversationById(
  conversationId: string,
): Promise<BackendConversationDetail> {
  return apiRequest<BackendConversationDetail>(
    `/api/conversations/${encodeURIComponent(conversationId)}`,
    { method: 'GET' },
  )
}

/**
 * DELETE /api/conversations/{conversation_id}
 */
export async function deleteRemoteConversation(
  conversationId: string,
): Promise<void> {
  return apiRequest<void>(
    `/api/conversations/${encodeURIComponent(conversationId)}`,
    { method: 'DELETE' },
  )
}

/**
 * POST /api/chat
 * Sends prompt and generation parameters to the local FastAPI + DistilGPT2 backend.
 */
export async function sendChatMessage(
  payload: SendChatPayload,
): Promise<SendChatResponse> {
  return apiRequest<SendChatResponse>('/api/chat', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
