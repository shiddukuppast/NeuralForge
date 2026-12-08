'use client'

import Link from 'next/link'
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Cpu,
  Layers,
  RefreshCw,
  Target,
} from 'lucide-react'
import { PageTransition } from '@/components/neuralforge/motion-primitives'
import { useChat } from '@/context/chat-context'
import {
  V1_MODEL_LIMITATIONS,
  V1_PROJECT_INFO,
  V1_TRAINING_RECORD,
} from '@/lib/v1-config'

export default function ModelInfoPage() {
  const {
    modelStatus,
    modelStatusInfo,
    modelInfo,
    backendConnected,
    mongodbConnected,
    healthInfo,
    isCheckingBackend,
    checkBackendStatus,
  } = useChat()

  const coreSpecs = [
    {
      label: 'Model name',
      value: modelInfo?.model_name || modelStatusInfo?.model_name || V1_PROJECT_INFO.modelName,
      icon: Cpu,
    },
    {
      label: 'Model architecture',
      value: modelInfo?.architecture || modelStatusInfo?.architecture || V1_PROJECT_INFO.architecture,
      icon: Layers,
    },
    {
      label: 'Training objective',
      value: modelInfo?.training_objective || V1_PROJECT_INFO.trainingObjective,
      icon: Target,
    },
    {
      label: 'Training dataset',
      value: modelInfo?.training_dataset || V1_PROJECT_INFO.trainingDataset,
      icon: BookOpen,
    },
  ] as const

  const architectureConfig = [
    ['Base checkpoint', modelInfo?.base_model || V1_PROJECT_INFO.baseCheckpoint],
    ['Transformer layers (n_layer)', String(V1_PROJECT_INFO.layers)],
    ['Attention heads (n_head)', String(V1_PROJECT_INFO.attentionHeads)],
    ['Embedding dimension (n_embd)', String(V1_PROJECT_INFO.embeddingDim)],
    ['Model max positions (n_positions)', String(V1_PROJECT_INFO.maxPositions)],
    ['Vocabulary size (vocab_size)', V1_PROJECT_INFO.vocabSize.toLocaleString()],
    ['Precision', V1_PROJECT_INFO.dtype],
  ] as const

  const liveRuntimeRows = [
    {
      label: 'Backend availability',
      value:
        backendConnected === null
          ? 'Checking...'
          : backendConnected
            ? 'Online'
            : 'Unavailable',
      tone:
        backendConnected === true
          ? 'text-[#22C55E]'
          : 'text-amber-300',
    },
    {
      label: 'Model status',
      value: modelStatus,
      tone: modelStatus === 'Loaded' ? 'text-[#22C55E]' : 'text-amber-300',
    },
    {
      label: 'Inference device',
      value: modelStatusInfo?.device
        ? modelStatusInfo.device.toUpperCase()
        : backendConnected === false
          ? 'Unavailable'
          : 'Unknown',
      tone: 'text-[#F1F5F9]',
    },
    {
      label: 'MongoDB connection',
      value:
        backendConnected === false
          ? 'Unavailable'
          : mongodbConnected
            ? `Connected (${healthInfo?.mongodb.database || 'neuralforge'})`
            : 'Disconnected',
      tone: mongodbConnected ? 'text-[#22C55E]' : 'text-amber-300',
    },
  ] as const

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-gradient-to-b from-[#080B12] via-[#090D16] to-[#080B12] px-4 py-8 sm:px-8">
      <PageTransition className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="eyebrow">
              <span className="dot" /> NEURALFORGE V1 · MODEL SPECIFICATION
            </span>
            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[#F1F5F9]">
              Model Information
            </h1>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Live runtime status, architecture, training corpus, and
              limitations of the local DistilGPT2 model.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void checkBackendStatus()}
              disabled={isCheckingBackend}
              className="btn btn-small"
            >
              <RefreshCw
                size={13}
                className={isCheckingBackend ? 'animate-spin' : ''}
              />{' '}
              Refresh status
            </button>
            <Link href="/dashboard/chat" className="btn btn-small">
              <ArrowLeft size={14} /> Open Chat
            </Link>
          </div>
        </div>

        {/* Live Backend & Model Runtime Status */}
        <section className="rounded-xl border border-[#222C3D] bg-[#111827] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#222C3D]">
            <div>
              <h2 className="text-sm font-semibold text-[#F1F5F9]">
                Live Backend & Model Status
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Fetched from <code className="text-[#94A3B8]">/api/health</code>,{' '}
                <code className="text-[#94A3B8]">/api/model/status</code>, and{' '}
                <code className="text-[#94A3B8]">/api/model/info</code>
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {liveRuntimeRows.map((row) => (
              <div
                key={row.label}
                className="rounded-lg border border-[#222C3D] bg-[#0D111B] p-3.5 text-xs"
              >
                <div className="text-[#64748B]">{row.label}</div>
                <div className={`mt-1.5 font-semibold ${row.tone}`}>
                  {row.value}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Core Model Overview */}
        <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {coreSpecs.map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="rounded-xl border border-[#222C3D] bg-[#111827] p-5 transition-colors hover:border-[#334155]"
            >
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>{label}</span>
                <Icon size={15} className="text-[#7965F5]" />
              </div>
              <div className="mt-2.5 text-[15px] font-semibold text-[#F1F5F9]">
                {value}
              </div>
            </div>
          ))}
        </section>

        {/* Architecture & Dataset */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section className="rounded-xl border border-[#222C3D] bg-[#111827] p-6">
            <h2 className="text-sm font-semibold text-[#F1F5F9]">
              Architecture Details
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              From{' '}
              <code className="text-[#94A3B8]">
                Output/final_model/config.json
              </code>
            </p>
            <div className="mt-4 divide-y divide-[#222C3D] text-xs">
              {architectureConfig.map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-4 py-2.5"
                >
                  <span className="text-[#64748B]">{label}</span>
                  <span className="font-mono text-[#F1F5F9]">{value}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-[#222C3D] bg-[#111827] p-6">
            <h2 className="text-sm font-semibold text-[#F1F5F9]">
              Dataset & Training Setup
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              From <code className="text-[#94A3B8]">train.py</code> and{' '}
              <code className="text-[#94A3B8]">Dataset/data.txt</code>
            </p>
            <div className="mt-4 divide-y divide-[#222C3D] text-xs">
              <div className="flex items-center justify-between gap-4 py-2.5">
                <span className="text-[#64748B]">Corpus domain</span>
                <span className="font-medium text-[#F1F5F9]">
                  AI, ML, Deep Learning & IoT prose
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <span className="text-[#64748B]">Source paragraphs (&gt;50 chars)</span>
                <span className="font-mono text-[#F1F5F9]">
                  {V1_TRAINING_RECORD.datasetParagraphs}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <span className="text-[#64748B]">Train / Val / Test split</span>
                <span className="font-mono text-[#F1F5F9]">
                  {V1_TRAINING_RECORD.trainSamples} /{' '}
                  {V1_TRAINING_RECORD.validationSamples} /{' '}
                  {V1_TRAINING_RECORD.testSamples}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <span className="text-[#64748B]">Training sequence length</span>
                <span className="font-mono text-[#F1F5F9]">
                  {V1_TRAINING_RECORD.maxSequenceLength} tokens
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <span className="text-[#64748B]">Epochs / Batch size</span>
                <span className="font-mono text-[#F1F5F9]">
                  {V1_TRAINING_RECORD.epochs} epochs / batch{' '}
                  {V1_TRAINING_RECORD.batchSize}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <span className="text-[#64748B]">Learning rate</span>
                <span className="font-mono text-[#F1F5F9]">
                  {V1_TRAINING_RECORD.learningRate}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <span className="text-[#64748B]">Training loss (step 5 → 280)</span>
                <span className="font-mono text-[#F1F5F9]">
                  {V1_TRAINING_RECORD.initialTrainLoss} →{' '}
                  {V1_TRAINING_RECORD.finalTrainLoss}
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* Recorded Epoch Validation Loss */}
        <section className="rounded-xl border border-[#222C3D] bg-[#111827] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#F1F5F9]">
                Recorded Validation Loss by Epoch
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Actual evaluation checkpoints saved in{' '}
                <code className="text-[#94A3B8]">
                  Output/checkpoint-280/trainer_state.json
                </code>
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {V1_TRAINING_RECORD.epochEvalLosses.map((item) => (
              <div
                key={item.epoch}
                className="rounded-lg border border-[#222C3D] bg-[#0D111B] p-3 text-xs"
              >
                <div className="text-[#64748B]">Epoch {item.epoch}</div>
                <div className="mt-1 font-mono text-sm font-semibold text-[#F1F5F9]">
                  {item.evalLoss.toFixed(4)}
                </div>
                <div className="mt-0.5 text-[10.5px] text-[#64748B]">
                  step {item.step}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Model Limitations */}
        <section className="rounded-xl border border-[#222C3D] bg-[#111827] p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F1F5F9]">
            <AlertCircle size={15} className="text-amber-400" />
            Model Limitations
          </div>
          <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#94A3B8]">
            {V1_MODEL_LIMITATIONS.map((limitation) => (
              <li
                key={limitation}
                className="flex items-start gap-2.5 rounded-lg border border-[#222C3D] bg-[#0D111B] px-3.5 py-2.5"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                <span>{limitation}</span>
              </li>
            ))}
          </ul>
        </section>
      </PageTransition>
    </div>
  )
}
