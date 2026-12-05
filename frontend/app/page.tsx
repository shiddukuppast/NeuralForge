import Link from 'next/link'
import {
  ArrowDownRight,
  ArrowRight,
  Cpu,
  Database,
  FileText,
  Layers,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react'
import { HeroArchitecture } from '@/components/neuralforge/hero-architecture'
import { FadeIn } from '@/components/neuralforge/motion-primitives'
import { Brand } from '@/components/neuralforge/shared'

const capabilities = [
  {
    icon: Cpu,
    title: 'Fine-Tuned Intelligence',
    desc: 'A locally hosted Transformer adapted with parameter-efficient LoRA matrices for focused reasoning.',
  },
  {
    icon: FileText,
    title: 'Document Intelligence',
    desc: 'Upload PDF, TXT, and DOCX files to index and retrieve relevant context with semantic search.',
  },
  {
    icon: MessageSquareText,
    title: 'Context-Aware Conversations',
    desc: 'Combine retrieved document excerpts and conversation history for grounded, multi-turn answers.',
  },
  {
    icon: ShieldCheck,
    title: 'Private Local Inference',
    desc: 'Run inference locally without sending your prompts or documents to external LLM APIs.',
  },
] as const

const workflowSteps = [
  {
    step: '01',
    title: 'Ask or upload documents',
    desc: 'Start a natural conversation or attach PDF, TXT, and DOCX knowledge files directly in the workspace.',
  },
  {
    step: '02',
    title: 'Semantic RAG retrieval',
    desc: 'When document knowledge is enabled, your query is embedded and matched against Qdrant vector chunks.',
  },
  {
    step: '03',
    title: 'Grounded local generation',
    desc: 'Retrieved context and chat history are injected into Qwen2.5-0.5B-Instruct with LoRA for local response generation.',
  },
] as const

const fineTuneFlow = [
  'Pretrained Model',
  'Custom Dataset',
  'LoRA Fine-Tuning',
  'Fine-Tuned Model',
  'Local Inference',
] as const

const techStack = [
  { name: 'Next.js & TypeScript', role: 'App Router conversational UI' },
  { name: 'FastAPI', role: 'Local Python inference & RAG API' },
  { name: 'PyTorch & Hugging Face', role: 'Transformer & LoRA execution' },
  { name: 'Sentence Transformers', role: 'Dense document & query embeddings' },
  { name: 'Qdrant', role: 'Semantic vector similarity search' },
  { name: 'Qwen2.5-0.5B-Instruct', role: 'Compact local causal language model' },
] as const

export default function Home() {
  return (
    <main className="min-h-screen bg-[#080B12] text-[#F1F5F9]">
      {/* Minimal Transparent Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#222C3D]/70 bg-[#080B12]/80 backdrop-blur-md">
        <div className="shell flex h-16 items-center justify-between gap-6">
          <Brand />
          <nav
            className="hidden items-center gap-8 text-[13px] font-medium text-[#94A3B8] md:flex"
            aria-label="Main navigation"
          >
            <a href="#capabilities" className="hover:text-[#F1F5F9] transition-colors">
              Capabilities
            </a>
            <a href="#how-it-works" className="hover:text-[#F1F5F9] transition-colors">
              How It Works
            </a>
            <a href="#architecture" className="hover:text-[#F1F5F9] transition-colors">
              Architecture
            </a>
            <Link href="/dashboard/model" className="hover:text-[#F1F5F9] transition-colors">
              Model Info
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/signin"
              className="hidden rounded-lg px-3 py-1.5 text-[13px] font-medium text-[#94A3B8] hover:text-[#F1F5F9] transition-colors sm:inline-flex"
            >
              Sign in
            </Link>
            <Link href="/dashboard" className="btn btn-primary btn-small">
              Start Chatting <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      {/* Two-Column Hero Section */}
      <section className="border-b border-[#222C3D]/70 py-16 sm:py-24">
        <div className="shell grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          <FadeIn className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#222C3D] bg-[#111827] px-3 py-1 text-[11px] font-semibold tracking-[0.08em] text-[#94A3B8]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
              LOCAL AI • FINE-TUNED TRANSFORMERS • RAG
            </div>

            <h1 className="mt-6 text-4xl font-semibold tracking-[-0.035em] text-[#F1F5F9] sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
              Intelligence,
              <br />
              Built Around{' '}
              <span className="text-[#9e8cfc]">Your Knowledge.</span>
            </h1>

            <p className="mt-5 max-w-xl text-[15.5px] leading-relaxed text-[#94A3B8]">
              Experience conversational AI powered by fine-tuned Transformer
              models and Retrieval-Augmented Generation. Your documents, your
              knowledge, your AI.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/dashboard" className="btn btn-primary">
                Start Chatting <ArrowRight size={15} />
              </Link>
              <a href="#architecture" className="btn btn-ghost">
                Explore Architecture <ArrowDownRight size={15} />
              </a>
            </div>
          </FadeIn>

          <FadeIn delay={0.1} className="lg:col-span-6">
            <HeroArchitecture />
          </FadeIn>
        </div>
      </section>

      {/* Core Capabilities */}
      <section id="capabilities" className="bg-[#0D111B] py-20 sm:py-24 border-b border-[#222C3D]/70">
        <div className="shell">
          <FadeIn className="max-w-2xl">
            <span className="eyebrow">
              <span className="dot" /> CORE CAPABILITIES
            </span>
            <h2 className="mt-3 text-2xl font-semibold tracking-[-0.025em] text-[#F1F5F9] sm:text-3xl">
              Focused conversational intelligence, grounded in your files.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">
              Every layer is engineered for clarity, privacy, and direct control
              over how your local model uses retrieved knowledge.
            </p>
          </FadeIn>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {capabilities.map(({ icon: Icon, title, desc }, idx) => (
              <FadeIn key={title} delay={idx * 0.05}>
                <div className="h-full rounded-xl border border-[#222C3D] bg-[#111827] p-6 transition-colors hover:border-[#334155] hover:bg-[#161E2D]">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#7965F5]/30 bg-[#7965F5]/10 text-[#9e8cfc]">
                    <Icon size={18} />
                  </div>
                  <h3 className="mt-5 text-[15px] font-semibold text-[#F1F5F9]">
                    {title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-[#94A3B8]">
                    {desc}
                  </p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* How NeuralForge Works */}
      <section id="how-it-works" className="py-20 sm:py-24 border-b border-[#222C3D]/70">
        <div className="shell">
          <FadeIn className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="eyebrow">
                <span className="dot" /> HOW NEURALFORGE WORKS
              </span>
              <h2 className="mt-3 text-2xl font-semibold tracking-[-0.025em] text-[#F1F5F9] sm:text-3xl">
                From raw documents to contextual dialogue.
              </h2>
            </div>
            <p className="max-w-md text-sm text-[#94A3B8]">
              Switch seamlessly between general model reasoning and
              document-grounded retrieval.
            </p>
          </FadeIn>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {workflowSteps.map((item, idx) => (
              <FadeIn key={item.step} delay={idx * 0.06}>
                <div className="h-full rounded-xl border border-[#222C3D] bg-[#0D111B] p-6">
                  <span className="font-mono text-xs font-semibold text-[#38BDF8]">
                    {item.step}
                  </span>
                  <h3 className="mt-3 text-base font-semibold text-[#F1F5F9]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-[#94A3B8]">
                    {item.desc}
                  </p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* Alternating Architecture & Document Intelligence */}
      <section id="architecture" className="bg-[#0D111B] py-20 sm:py-24 border-b border-[#222C3D]/70">
        <div className="shell space-y-16">
          {/* Fine-Tuned Model Architecture */}
          <FadeIn className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="eyebrow">
                <span className="dot" /> FINE-TUNED MODEL ARCHITECTURE
              </span>
              <h2 className="mt-3 text-2xl font-semibold tracking-[-0.025em] text-[#F1F5F9]">
                Parameter-efficient LoRA adaptation on Qwen2.5-0.5B.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">
                Instead of retraining every parameter, NeuralForge freezes the
                base Causal Transformer and trains compact LoRA adapter weights
                for efficient local CPU execution.
              </p>
              <Link
                href="/dashboard/model"
                className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#9e8cfc] hover:text-[#c4b8ff]"
              >
                View model specifications <ArrowRight size={13} />
              </Link>
            </div>

            <div className="rounded-xl border border-[#222C3D] bg-[#111827] p-6 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between text-xs text-[#94A3B8]">
                <span className="font-medium text-[#F1F5F9]">
                  Model Adaptation Pipeline
                </span>
                <span className="font-mono text-[10px] uppercase tracking-wider">
                  PEFT / LoRA
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {fineTuneFlow.map((step, i) => (
                  <div key={step} className="flex items-center gap-2.5">
                    {i > 0 && <ArrowRight size={14} className="text-[#64748B]" />}
                    <span className="rounded-lg border border-[#222C3D] bg-[#0D111B] px-3 py-2 text-xs font-medium text-[#F1F5F9]">
                      {step}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </FadeIn>

          {/* Document Intelligence & RAG Workflow */}
          <FadeIn className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="order-2 rounded-xl border border-[#222C3D] bg-[#111827] p-6 lg:order-1 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between text-xs">
                <span className="font-medium text-[#F1F5F9]">
                  RAG Retrieval & Citation Flow
                </span>
                <span className="rounded border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-2 py-0.5 font-mono text-[10px] text-[#38BDF8]">
                  USE DOCUMENT KNOWLEDGE
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  ['Document Ingestion', 'PDF, TXT, and DOCX chunking'],
                  ['Vector Indexing', 'Sentence Transformers + Qdrant'],
                  ['Similarity Search', 'Top-K chunk retrieval per query'],
                  ['Source Transparency', 'Expandable excerpts & scores'],
                ].map(([title, sub]) => (
                  <div
                    key={title}
                    className="rounded-lg border border-[#222C3D] bg-[#0D111B] p-3.5"
                  >
                    <div className="text-xs font-semibold text-[#F1F5F9]">
                      {title}
                    </div>
                    <div className="mt-1 text-[11.5px] text-[#94A3B8]">
                      {sub}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="order-1 lg:order-2 lg:col-span-5">
              <span className="eyebrow">
                <span className="dot" /> DOCUMENT INTELLIGENCE
              </span>
              <h2 className="mt-3 text-2xl font-semibold tracking-[-0.025em] text-[#F1F5F9]">
                Transparent retrieval with verifiable sources.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">
                Toggle document knowledge on or off directly from the chat
                input. When enabled, retrieved excerpts and similarity scores
                appear in expandable source cards beneath each answer.
              </p>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Technology Stack */}
      <section className="py-20 sm:py-24">
        <div className="shell">
          <FadeIn className="max-w-xl">
            <span className="eyebrow">
              <span className="dot" /> TECHNOLOGY STACK
            </span>
            <h2 className="mt-3 text-2xl font-semibold tracking-[-0.025em] text-[#F1F5F9]">
              Built on modern open-source AI infrastructure.
            </h2>
          </FadeIn>

          <div className="mt-8 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {techStack.map((item, idx) => (
              <FadeIn key={item.name} delay={idx * 0.04}>
                <div className="flex items-start gap-3 rounded-xl border border-[#222C3D] bg-[#0D111B] p-4">
                  <Terminal size={16} className="mt-0.5 shrink-0 text-[#7965F5]" />
                  <div>
                    <div className="text-xs font-semibold text-[#F1F5F9]">
                      {item.name}
                    </div>
                    <div className="mt-0.5 text-[12px] text-[#94A3B8]">
                      {item.role}
                    </div>
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="border-t border-[#222C3D] py-10">
        <div className="shell flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Brand />
            <p className="mt-1.5 text-xs text-[#64748B]">
              Intelligence, Built Around Your Knowledge.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#94A3B8]">
            <a href="#capabilities" className="hover:text-[#F1F5F9]">
              Capabilities
            </a>
            <a href="#architecture" className="hover:text-[#F1F5F9]">
              Architecture
            </a>
            <Link href="/dashboard" className="hover:text-[#F1F5F9]">
              Chat Workspace
            </Link>
            <Link href="/dashboard/model" className="hover:text-[#F1F5F9]">
              Model Info
            </Link>
            <span className="text-[#64748B]">© 2026 NeuralForge</span>
          </div>
        </div>
      </footer>
    </main>
  )
}
