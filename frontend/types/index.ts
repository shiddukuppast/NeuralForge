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
}

export interface ChatMessage {
  id: string
  role: MessageRole
  content: string
  timestamp: string
  isError?: boolean
}

export interface Conversation {
  id: string
  title: string
  createdAt: string
  updatedAt: string
  messageCount?: number
  messagesLoaded?: boolean
  isLocalOnly?: boolean
  messages: ChatMessage[]
}

export interface GenerationSettings {
  temperature: number
  maxNewTokens: number
  topK: number
  topP: number
  repetitionPenalty: number
}

export interface UserSettings {
  enterToSend: boolean
  showTimestamps: boolean
  generation: GenerationSettings
}

export interface BackendGenerationSettings {
  max_new_tokens: number
  temperature: number
  top_k: number
  top_p: number
  repetition_penalty: number
}

export interface SendChatPayload {
  conversation_id: string | null
  message: string
  settings: BackendGenerationSettings
}

export interface SendChatResponse {
  conversation_id: string
  user_message: string
  assistant_message: string
  model: string
  user_message_id: string
  assistant_message_id: string
  created_at: string
}

export interface BackendConversationSummary {
  id: string
  title: string
  created_at: string
  updated_at: string
  message_count: number
}

export interface BackendMessage {
  id: string
  conversation_id: string
  role: MessageRole
  content: string
  created_at: string
  generation_settings?: BackendGenerationSettings | null
}

export interface BackendConversationDetail extends BackendConversationSummary {
  messages: BackendMessage[]
}

export interface ModelStatusResponse {
  loaded: boolean
  status: 'Loaded' | 'Not Loaded'
  model_name: string
  architecture: string
  device: string
  model_directory: string
  error: string | null
}

export interface HealthResponse {
  status: 'ok' | 'degraded'
  project: string
  version: string
  api: string
  mongodb: {
    connected: boolean
    database: string
    error: string | null
  }
  model: {
    loaded: boolean
    status: 'Loaded' | 'Not Loaded'
    model_name: string
    device: string
    error: string | null
  }
}

export interface ModelInfoResponse {
  project: string
  version: string
  model_name: string
  base_model: string
  architecture: string
  model_type: string
  training_objective: string
  training_dataset: string
  loaded: boolean
  device: string
  supported_generation_settings: Record<
    string,
    { default: number; min: number; max: number }
  >
}
