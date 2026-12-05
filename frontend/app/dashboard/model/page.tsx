import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  Cpu,
  Database,
  Layers,
  Server,
  SlidersHorizontal,
} from 'lucide-react'
import { PageTransition } from '@/components/neuralforge/motion-primitives'
import { PLANNED_MODEL_INFO } from '@/lib/mock-data'

const trainingPipeline = [
  'Pretrained Model',
  'Custom Dataset',
  'LoRA Fine-Tuning',
  'Fine-Tuned Model',
  'Inference',
] as const

const howItWorksSteps = [
  {
    step: '01',
    title: 'Pretrained language model',
    desc: 'Starts with Qwen2.5-0.5B-Instruct, a compact instruction-tuned Causal Transformer suited for local execution.',
  },
  {
    step: '02',
    title: 'Custom dataset preparation',
    desc: 'Formats domain-specific instruction and response pairs for supervised adaptation.',
  },
  {
    step: '03',
    title: 'LoRA fine-tuning',
    desc: 'Freezes base Transformer weights and trains lightweight Low-Rank Adaptation matrices.',
  },
  {
    step: '04',
    title: 'Model inference',
    desc: 'Executes the base model and LoRA adapter locally via PyTorch & Hugging Face without external LLM APIs.',
  },
  {
    step: '05',
    title: 'Document embeddings',
    desc: 'Chunks uploaded PDF, TXT, and DOCX files and encodes them with Sentence Transformers.',
  },
  {
    step: '06',
    title: 'Vector retrieval',
    desc: 'Stores embeddings in Qdrant and performs semantic similarity search when RAG mode is enabled.',
  },
  {
    step: '07',
    title: 'Context injection',
    desc: 'Combines retrieved document excerpts with conversation history into a structured prompt.',
  },
  {
    step: '08',
    title: 'Response generation',
    desc: 'Generates a context-aware answer locally and surfaces retrieved source citations.',
  },
] as const

export default function ModelInfoPage() {
  const specs = [
    { label: 'Model', value: PLANNED_MODEL_INFO.name, icon: Cpu },
    { label: 'Fine-tuning', value: PLANNED_MODEL_INFO.fineTuningMethod, icon: SlidersHorizontal },
    { label: 'Inference', value: 'Local', icon: Server },
    { label: 'Model architecture', value: 'Causal Transformer', icon: Layers },
  ]

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#080B12] px-4 py-8 sm:px-8">
      <PageTransition className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="eyebrow">
              <span className="dot" /> LOCAL MODEL CONFIGURATION
            </span>
            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[#F1F5F9]">
              Model Information
            </h1>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Planned local Transformer and LoRA architecture for NeuralForge.
            </p>
          </div>

          <Link href="/dashboard" className="btn btn-small">
            <ArrowLeft size={14} /> Back to Chat
          </Link>
        </div>

        <div className="rounded-xl border border-[#222C3D] bg-[#0D111B] px-4 py-3 text-xs text-[#94A3B8]">
          <strong className="text-[#F1F5F9]">Planned Configuration:</strong>{' '}
          These specifications describe the target local FastAPI + PyTorch +
          Hugging Face + Qdrant backend. No fake training metrics are displayed.
        </div>

        {/* Model Spec Grid */}
        <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {specs.map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="rounded-xl border border-[#222C3D] bg-[#111827] p-5 transition-colors hover:border-[#334155]"
            >
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>{label}</span>
                <Icon size={15} className="text-[#7965F5]" />
              </div>
              <div className="mt-2.5 text-base font-semibold text-[#F1F5F9]">
                {value}
              </div>
            </div>
          ))}
        </section>

        {/* Clean Architecture Visualization */}
        <section className="rounded-xl border border-[#222C3D] bg-[#111827] p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#F1F5F9]">
                Fine-Tuning & Inference Pipeline
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                From pretrained weights to local conversational inference
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#222C3D] bg-[#0D111B] px-2.5 py-1 font-mono text-[10px] text-[#38BDF8]">
              <Database size={11} /> LORA · CAUSAL TRANSFORMER
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[#222C3D] bg-[#0D111B] p-4">
            {trainingPipeline.map((node, i) => (
              <div key={node} className="flex items-center gap-2.5">
                {i > 0 && <ArrowRight size={14} className="text-[#64748B]" />}
                <div className="rounded-lg border border-[#222C3D] bg-[#161E2D] px-3.5 py-2 text-xs font-medium text-[#F1F5F9]">
                  {node}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* How NeuralForge Works */}
        <section className="rounded-xl border border-[#222C3D] bg-[#111827] p-6">
          <h2 className="text-sm font-semibold text-[#F1F5F9]">
            How NeuralForge Works
          </h2>
          <p className="mt-1 text-xs text-[#64748B]">
            Eight-stage architecture combining LoRA fine-tuning with semantic
            RAG retrieval.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {howItWorksSteps.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-[#222C3D] bg-[#0D111B] p-4"
              >
                <div className="flex items-center gap-2.5">
                  <span className="rounded bg-[#161E2D] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#9e8cfc] border border-[#222C3D]">
                    {item.step}
                  </span>
                  <h3 className="text-xs font-semibold text-[#F1F5F9]">
                    {item.title}
                  </h3>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      </PageTransition>
    </div>
  )
}
