import type { Conversation, ModelInfo, UploadedDocument, UserSettings } from '@/types'

export const PLANNED_MODEL_INFO: ModelInfo = {
  name: 'Qwen2.5-0.5B-Instruct',
  type: 'Pretrained Transformer',
  fineTuningMethod: 'LoRA',
  inferenceMode: 'Local CPU',
  architecture: 'Causal Language Model',
  status: 'Planned Configuration · Local Backend Pending',
  baseParameters: '0.5B parameters',
  contextWindow: '32,768 tokens',
}

export const DEFAULT_USER_SETTINGS: UserSettings = {
  theme: 'dark',
  enterToSend: true,
  showTimestamps: true,
  defaultRagEnabled: true,
}

export const SUGGESTED_PROMPTS = [
  {
    title: 'Explain a complex concept.',
    prompt: 'Explain how LoRA fine-tuning adapts a pretrained Transformer without updating all weights.',
  },
  {
    title: 'Summarize a document.',
    prompt: 'Summarize the key points and technical architecture from my uploaded documents.',
  },
  {
    title: 'Help me understand a topic.',
    prompt: 'Help me understand how vector embeddings and cosine similarity work in RAG.',
  },
  {
    title: 'Answer questions using my uploaded files.',
    prompt: 'Based on my uploaded files, what are the main requirements and implementation steps?',
  },
] as const

const now = Date.now()
const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString()
const daysAgo = (d: number) => new Date(now - d * 24 * 3600 * 1000).toISOString()

export const DEMO_DOCUMENTS: UploadedDocument[] = [
  {
    id: 'demo-doc-1',
    name: 'neuralforge-architecture.pdf',
    fileType: 'PDF',
    sizeBytes: 428_400,
    sizeLabel: '418 KB',
    status: 'Indexed',
    uploadedAt: hoursAgo(3),
    chunkCount: 14,
    isDemo: true,
  },
  {
    id: 'demo-doc-2',
    name: 'lora-training-notes.txt',
    fileType: 'TXT',
    sizeBytes: 24_800,
    sizeLabel: '24 KB',
    status: 'Indexed',
    uploadedAt: daysAgo(1),
    chunkCount: 6,
    isDemo: true,
  },
  {
    id: 'demo-doc-3',
    name: 'qdrant-rag-guide.docx',
    fileType: 'DOCX',
    sizeBytes: 189_200,
    sizeLabel: '185 KB',
    status: 'Processing',
    uploadedAt: daysAgo(2),
    isDemo: true,
  },
]

export const DEMO_CONVERSATIONS: Conversation[] = [
  {
    id: 'demo-chat-1',
    title: 'LoRA fine-tuning & RAG overview',
    createdAt: hoursAgo(2),
    updatedAt: hoursAgo(2),
    isDemo: true,
    messages: [
      {
        id: 'demo-msg-1',
        role: 'user',
        content: 'How does NeuralForge combine LoRA fine-tuning with Retrieval-Augmented Generation?',
        timestamp: hoursAgo(2),
        usedRag: true,
        isDemo: true,
      },
      {
        id: 'demo-msg-2',
        role: 'assistant',
        content: `**DEMO RESPONSE** — NeuralForge pairs a locally hosted **Qwen2.5-0.5B-Instruct** model adapted with **LoRA** with a semantic retrieval pipeline:

1. **Query Processing**: Your prompt is embedded using Sentence Transformers when *Use document knowledge* is enabled.
2. **Vector Retrieval**: Qdrant searches indexed document chunks (\`.pdf\`, \`.txt\`, \`.docx\`) for the most relevant excerpts.
3. **Context Injection**: Retrieved chunks and conversation history are formatted into the prompt context.
4. **Local Generation**: The fine-tuned Transformer generates a grounded response locally on CPU.

\`\`\`python
# Illustrative FastAPI + RAG prompt assembly (DEMO)
prompt = f"""Context:
{retrieved_chunks}

Conversation History:
{history}

User Question: {query}"""
\`\`\``,
        timestamp: hoursAgo(2),
        usedRag: true,
        isDemo: true,
        sources: [
          {
            id: 'demo-src-1',
            documentName: 'neuralforge-architecture.pdf',
            excerpt:
              'When RAG mode is enabled, user queries are embedded and matched against Qdrant vector collections before context injection into the LoRA-adapted Qwen2.5-0.5B-Instruct model.',
            similarityScore: 0.91,
            chunkReference: 'Chunk #4 · p. 2',
            isDemo: true,
          },
          {
            id: 'demo-src-2',
            documentName: 'lora-training-notes.txt',
            excerpt:
              'LoRA freezes the pretrained Transformer weights and injects trainable low-rank matrices into attention layers, enabling domain adaptation on local hardware.',
            similarityScore: 0.86,
            chunkReference: 'Chunk #2 · lines 18–31',
            isDemo: true,
          },
        ],
      },
    ],
  },
  {
    id: 'demo-chat-2',
    title: 'Document chunking strategy',
    createdAt: daysAgo(1),
    updatedAt: daysAgo(1),
    isDemo: true,
    messages: [
      {
        id: 'demo-msg-3',
        role: 'user',
        content: 'What chunk size works best for technical PDFs?',
        timestamp: daysAgo(1),
        usedRag: false,
        isDemo: true,
      },
      {
        id: 'demo-msg-4',
        role: 'assistant',
        content:
          '**DEMO RESPONSE** — For technical documentation, chunks of **400–600 tokens** with **50–100 tokens of overlap** preserve section context without diluting embedding precision.',
        timestamp: daysAgo(1),
        usedRag: false,
        isDemo: true,
      },
    ],
  },
  {
    id: 'demo-chat-3',
    title: 'Local CPU inference checklist',
    createdAt: daysAgo(4),
    updatedAt: daysAgo(4),
    isDemo: true,
    messages: [
      {
        id: 'demo-msg-5',
        role: 'user',
        content: 'Why choose Qwen2.5-0.5B-Instruct for local CPU inference?',
        timestamp: daysAgo(4),
        usedRag: false,
        isDemo: true,
      },
      {
        id: 'demo-msg-6',
        role: 'assistant',
        content:
          '**DEMO RESPONSE** — At 0.5B parameters, `Qwen2.5-0.5B-Instruct` fits comfortably in standard system RAM, supports instruction-following out of the box, and responds quickly on CPU without external APIs.',
        timestamp: daysAgo(4),
        usedRag: false,
        isDemo: true,
      },
    ],
  },
]
