import Link from 'next/link'
import {
  ArrowDownRight,
  ArrowRight,
  BookOpen,
  Cpu,
  MessageSquareText,
  SlidersHorizontal,
  Terminal,
} from 'lucide-react'
import { HeroArchitecture } from '@/components/neuralforge/hero-architecture'
import { FadeIn } from '@/components/neuralforge/motion-primitives'
import { Brand } from '@/components/neuralforge/shared'

const capabilities = [
  {
    icon: Cpu,
    title: 'DistilGPT2 Causal LM',
    desc: 'A 6-layer autoregressive GPT-2 transformer fine-tuned locally with next-token prediction.',
  },
  {
    icon: BookOpen,
    title: 'AI, ML & IoT Corpus',
    desc: 'Trained on an educational plain-text corpus covering machine learning, transformers, and IoT systems.',
  },
  {
    icon: MessageSquareText,
    title: 'Local Conversational UI',
    desc: 'Experiment with prompts, inspect generated continuations, and manage local session history.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Sampling Controls',
    desc: 'Tune temperature, max new tokens, top-k, top-p, and repetition penalty matching test.py.',
  },
] as const

const workflowSteps = [
  {
    step: '01',
    title: 'Prepare a domain prompt',
    desc: 'Start from an AI, ML, or IoT prompt in the conversational workspace and adjust sampling settings.',
  },
  {
    step: '02',
    title: 'Tokenize & run DistilGPT2',
    desc: 'The local backend encodes the prompt with the GPT-2 BPE tokenizer and runs forward passes on CPU.',
  },
  {
    step: '03',
    title: 'Sample & inspect output',
    desc: 'Next-token probabilities are filtered via temperature, top-k, top-p, and repetition penalty.',
  },
] as const

const trainingFlow = [
  'distilbert/distilgpt2',
  'AI, ML & IoT Corpus',
  'Next-Token Training',
  'Saved Checkpoint',
  'Local Inference',
] as const

const techStack = [
  { name: 'Next.js & TypeScript', role: 'V1 dashboard and chat interface' },
  { name: 'PyTorch & Transformers', role: 'DistilGPT2 training & local CPU generation' },
  { name: 'DistilGPT2', role: '6-layer causal language model (GPT2LMHeadModel)' },
  { name: 'BPE Tokenizer', role: '50,257-token GPT-2 vocabulary encoding' },
  { name: 'FastAPI (Backend API)', role: 'Local HTTP inference endpoint contract (/api/chat)' },
  { name: 'AI, ML & IoT Corpus', role: '176-paragraph educational training dataset' },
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
              Open Workspace <ArrowRight size={14} />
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
              NEURALFORGE V1 • LOCAL DISTILGPT2
            </div>

            <h1 className="mt-6 text-4xl font-semibold tracking-[-0.035em] text-[#F1F5F9] sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
              Experiment with Your
              <br />
              <span className="text-[#9e8cfc]">Local Language Model.</span>
            </h1>

            <p className="mt-5 max-w-xl text-[15.5px] leading-relaxed text-[#94A3B8]">
              NeuralForge V1 is an educational AI engineering workspace for
              training, inspecting, and prompting a locally fine-tuned
              DistilGPT2 model trained on an AI, ML, and IoT text corpus.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/dashboard/chat" className="btn btn-primary">
                Start Chatting <ArrowRight size={15} />
              </Link>
              <Link href="/dashboard" className="btn btn-ghost">
                Open Dashboard <ArrowDownRight size={15} />
              </Link>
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
              <span className="dot" /> V1 CAPABILITIES
            </span>
            <h2 className="mt-3 text-2xl font-semibold tracking-[-0.025em] text-[#F1F5F9] sm:text-3xl">
              Built for hands-on local language model experimentation.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">
              Understand how an autoregressive causal Transformer generates text
              from domain fine-tuning and tunable decoding parameters.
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
                <span className="dot" /> HOW V1 WORKS
              </span>
              <h2 className="mt-3 text-2xl font-semibold tracking-[-0.025em] text-[#F1F5F9] sm:text-3xl">
                Direct autoregressive generation on local CPU.
              </h2>
            </div>
            <p className="max-w-md text-sm text-[#94A3B8]">
              An honest educational sandbox for studying causal text completion
              and decoding hyperparameters.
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

      {/* Architecture */}
      <section id="architecture" className="bg-[#0D111B] py-20 sm:py-24 border-b border-[#222C3D]/70">
        <div className="shell">
          <FadeIn className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="eyebrow">
                <span className="dot" /> FINE-TUNED MODEL ARCHITECTURE
              </span>
              <h2 className="mt-3 text-2xl font-semibold tracking-[-0.025em] text-[#F1F5F9]">
                Causal language modeling on DistilGPT2.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">
                NeuralForge V1 fine-tunes <code className="text-[#CBD5E1]">distilbert/distilgpt2</code>{' '}
                using <code className="text-[#CBD5E1]">DataCollatorForLanguageModeling</code>{' '}
                (<code className="text-[#CBD5E1]">mlm=False</code>) across 5
                epochs on an educational AI, ML, and IoT corpus.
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
                  V1 Training & Inference Pipeline
                </span>
                <span className="font-mono text-[10px] uppercase tracking-wider">
                  GPT2LMHeadModel
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {trainingFlow.map((step, i) => (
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
              Focused V1 local AI stack.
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
              NeuralForge V1 · Local Fine-Tuned DistilGPT2 Experiment.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#94A3B8]">
            <Link href="/dashboard" className="hover:text-[#F1F5F9]">
              Dashboard
            </Link>
            <Link href="/dashboard/chat" className="hover:text-[#F1F5F9]">
              Chat
            </Link>
            <Link href="/dashboard/model" className="hover:text-[#F1F5F9]">
              Model Info
            </Link>
            <Link href="/dashboard/settings" className="hover:text-[#F1F5F9]">
              Settings
            </Link>
            <span className="text-[#64748B]">© 2026 NeuralForge</span>
          </div>
        </div>
      </footer>
    </main>
  )
}
