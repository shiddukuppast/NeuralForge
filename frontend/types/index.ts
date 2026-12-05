export type MessageRole = 'user' | 'assistant'

export interface User {
  id: string
  fullName: string
  email: string
  avatarInitials: string
  createdAt?: string
}

export interface AuthSession {
  user: User
  token: string
  isDemo: boolean
}

export interface RetrievedSource {
  id: string
  documentName: string
  excerpt: string
  similarityScore: number
  chunkReference: string
  isDemo?: boolean
}

export interface ChatMessage {
  id: string
  role: MessageRole
  content: string
  timestamp: string
  sources?: RetrievedSource[]
  usedRag?: boolean
  isDemo?: boolean
  isError?: boolean
}

export interface Conversation {
  id: string
  title: string
  createdAt: string
  updatedAt: string
  messages: ChatMessage[]
  isDemo?: boolean
}

export type DocumentStatus = 'Uploaded' | 'Processing' | 'Indexed' | 'Failed'

export interface UploadedDocument {
  id: string
  name: string
  fileType: 'PDF' | 'TXT' | 'DOCX' | string
  sizeBytes: number
  sizeLabel: string
  status: DocumentStatus
  uploadedAt: string
  chunkCount?: number
  isDemo?: boolean
}

export interface ModelInfo {
  name: string
  type: string
  fineTuningMethod: string
  inferenceMode: string
  architecture: string
  status: string
  baseParameters: string
  contextWindow: string
}

export interface UserSettings {
  theme: 'dark' | 'system'
  enterToSend: boolean
  showTimestamps: boolean
  defaultRagEnabled: boolean
}

export interface SendChatPayload {
  chatId: string
  message: string
  useRag: boolean
  documentIds?: string[]
  history?: Array<{ role: MessageRole; content: string }>
}

export interface SendChatResponse {
  chatId: string
  message: ChatMessage
}
