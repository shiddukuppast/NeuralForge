import type { GenerationSettings, UserSettings } from '@/types'

/**
 * Default generation parameters directly matching NeuralForge-Transformer/test.py
 * (`model.generate(...)`).
 */
export const DEFAULT_GENERATION_SETTINGS: GenerationSettings = {
  temperature: 0.8,
  maxNewTokens: 80,
  topK: 50,
  topP: 0.95,
  repetitionPenalty: 1.2,
}

export const DEFAULT_USER_SETTINGS: UserSettings = {
  enterToSend: true,
  showTimestamps: true,
  generation: DEFAULT_GENERATION_SETTINGS,
}

/**
 * Verified project & model metadata from NeuralForge-Transformer:
 * - Output/final_model/config.json
 * - train.py
 * - Output/checkpoint-280/trainer_state.json
 * - Dataset/data.txt
 */
export const V1_PROJECT_INFO = {
  projectName: 'NeuralForge',
  version: 'V1',
  versionLabel: 'V1 – Local Language Model',
  modelName: 'DistilGPT2',
  baseCheckpoint: 'distilbert/distilgpt2',
  architecture: 'GPT-2 / DistilGPT2 (GPT2LMHeadModel)',
  modelType: 'Causal Language Model',
  autoregressiveLabel: 'Autoregressive language model',
  trainingObjective: 'Next-token prediction',
  trainingDataset: 'AI, ML and IoT corpus',
  datasetPath: 'NeuralForge-Transformer/Dataset/data.txt',
  inferenceDevice: 'CPU (Local PyTorch / Transformers)',
  layers: 6,
  attentionHeads: 12,
  embeddingDim: 768,
  maxPositions: 1024,
  vocabSize: 50257,
  dtype: 'float32',
  transformersVersion: '4.48.3',
} as const

export const V1_TRAINING_RECORD = {
  epochs: 5,
  totalSteps: 280,
  batchSize: 2,
  learningRate: '5e-5',
  maxSequenceLength: 128,
  datasetParagraphs: 176,
  datasetLines: 361,
  trainSamples: 112,
  validationSamples: 28,
  testSamples: 36,
  initialTrainLoss: 4.4909,
  finalTrainLoss: 2.9528,
  epochEvalLosses: [
    { epoch: 1, step: 56, evalLoss: 3.95 },
    { epoch: 2, step: 112, evalLoss: 3.9056 },
    { epoch: 3, step: 168, evalLoss: 3.9361 },
    { epoch: 4, step: 224, evalLoss: 3.9511 },
    { epoch: 5, step: 280, evalLoss: 3.9793 },
  ],
} as const

export const V1_SCOPE_FEATURES = [
  'Local model inference',
  'Conversational interface',
  'Model information',
  'Generation settings',
] as const

export const V1_MODEL_LIMITATIONS = [
  'Experimental educational model fine-tuned from DistilGPT2 (6-layer causal Transformer), not a production-grade assistant or ChatGPT replacement.',
  'Trained with a next-token prediction objective on explanatory prose (176 paragraphs in Dataset/data.txt), so it behaves as a text-continuation model rather than an instruction-tuned chat assistant.',
  'Training sequences were truncated at 128 tokens (MAX_LENGTH = 128), which limits long-range coherence and multi-turn reasoning.',
  'May generate incomplete sentences, repetitive phrasing, or factually inaccurate statements outside the AI, ML, and IoT corpus.',
] as const

/**
 * Starter prompts aligned with NeuralForge-Transformer/test.py and Dataset/data.txt.
 */
export const STARTER_PROMPTS = [
  {
    id: 'ai-basics',
    title: 'Artificial Intelligence',
    prompt: 'Artificial intelligence is',
  },
  {
    id: 'transformer-arch',
    title: 'Transformer Architecture',
    prompt: 'A Transformer architecture consists of',
  },
  {
    id: 'mqtt-iot',
    title: 'IoT & MQTT Protocol',
    prompt: 'MQTT is a communication protocol that',
  },
  {
    id: 'edge-computing',
    title: 'Edge Computing',
    prompt: 'Edge computing is important because',
  },
] as const
