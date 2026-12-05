import type { Conversation, SendChatPayload, SendChatResponse } from '@/types'
import { apiRequest } from './api'

/**
 * GET /api/chats
 */
export async function fetchChats(): Promise<Conversation[]> {
  return apiRequest<Conversation[]>('/api/chats', { method: 'GET' })
}

/**
 * POST /api/chats
 */
export async function createRemoteChat(title?: string): Promise<Conversation> {
  return apiRequest<Conversation>('/api/chats', {
    method: 'POST',
    body: JSON.stringify({ title: title || 'New conversation' }),
  })
}

/**
 * GET /api/chats/{chat_id}
 */
export async function fetchChatById(chatId: string): Promise<Conversation> {
  return apiRequest<Conversation>(`/api/chats/${encodeURIComponent(chatId)}`, {
    method: 'GET',
  })
}

/**
 * DELETE /api/chats/{chat_id}
 */
export async function deleteRemoteChat(chatId: string): Promise<void> {
  return apiRequest<void>(`/api/chats/${encodeURIComponent(chatId)}`, {
    method: 'DELETE',
  })
}

/**
 * POST /api/chat
 * Sends a user prompt (with optional RAG flag & document IDs) to the local FastAPI + Qwen2.5-0.5B-Instruct backend.
 */
export async function sendChatMessage(
  payload: SendChatPayload,
): Promise<SendChatResponse> {
  return apiRequest<SendChatResponse>('/api/chat', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
