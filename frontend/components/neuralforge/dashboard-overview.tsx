'use client'

import Link from 'next/link'
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  MessageSquare,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react'
import { useChat } from '@/context/chat-context'
import {
  V1_PROJECT_INFO,
  V1_SCOPE_FEATURES,
  V1_TRAINING_RECORD,
} from '@/lib/v1-config'
import { PageTransition } from './motion-primitives'

export function DashboardOverview() {
  const {
    modelStatus,
    modelStatusInfo,
    backendConnected,
    mongodbConnected,
    healthInfo,
    isCheckingBackend,
    checkBackendStatus,
    conversations,
  } = useChat()

  const summaryRows = [
    { label: 'Project name', value: V1_PROJECT_INFO.projectName },
    { label: 'Version', value: V1_PROJECT_INFO.version },
    {
      label: 'Model name',
      value: modelStatusInfo?.model_name || V1_PROJECT_INFO.modelName,
    },
    { label: 'Model type', value: V1_PROJECT_INFO.modelType },
    { label: 'Training dataset', value: V1_PROJECT_INFO.trainingDataset },
    {
      label: 'Execution device',
      value: modelStatusInfo?.device
        ? modelStatusInfo.device.toUpperCase()
        : V1_PROJECT_INFO.inferenceDevice,
    },
    {
      label: 'MongoDB persistence',
      value:
        backendConnected === false
          ? 'Backend Offline'
          : mongodbConnected
            ? `Connected (${healthInfo?.mongodb.database || 'neuralforge'})`
            : 'Unavailable',
    },
  ] as const

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-gradient-to-b from-[#080B12] via-[#090D16] to-[#080B12] px-4 py-8 sm:px-8">
      <PageTransition className="mx-auto max-w-4xl space-y-6">
        {/* Hero Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#222C3D] bg-gradient-to-br from-[#111827] to-[#0D111B] p-6">
          <div className="max-w-xl">
            <span className="eyebrow">
              <span className="dot" /> {V1_PROJECT_INFO.projectName} ·{' '}
              {V1_PROJECT_INFO.version}
            </span>
            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[#F1F5F9]">
              Local Language Model Workspace
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[#94A3B8]">
              Educational AI engineering environment for experimenting with a
              locally fine-tuned{' '}
              <span className="font-medium text-[#F1F5F9]">DistilGPT2</span>{' '}
              model trained on an AI, ML, and IoT text corpus.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link href="/dashboard/chat" className="btn btn-primary btn-small">
              Open Chat <ArrowRight size={14} />
            </Link>
            <Link href="/dashboard/model" className="btn btn-small">
              <Cpu size={14} /> Model Info
            </Link>
          </div>
        </div>

        {/* Model Status & Core Overview */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <section className="rounded-xl border border-[#222C3D] bg-[#111827] p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#222C3D]">
              <div>
                <h2 className="text-sm font-semibold text-[#F1F5F9]">
                  Model & Project Overview
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Live backend status from{' '}
                  <code className="text-[#94A3B8]">GET /api/model/status</code>{' '}
                  and <code className="text-[#94A3B8]">GET /api/health</code>
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${
                    modelStatus === 'Loaded'
                      ? 'border-[#22C55E]/35 bg-[#22C55E]/10 text-[#22C55E]'
                      : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      modelStatus === 'Loaded' ? 'bg-[#22C55E]' : 'bg-amber-400'
                    }`}
                  />
                  {modelStatus}
                </span>

                <button
                  type="button"
                  onClick={() => void checkBackendStatus()}
                  disabled={isCheckingBackend}
                  aria-label="Refresh backend status"
                  title="Check backend status"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#222C3D] bg-[#0D111B] text-[#94A3B8] hover:border-[#334155] hover:text-[#F1F5F9] transition-colors"
                >
                  <RefreshCw
                    size={13}
                    className={isCheckingBackend ? 'animate-spin' : ''}
                  />
                </button>
              </div>
            </div>

            <div className="divide-y divide-[#222C3D] text-xs">
              {summaryRows.map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <span className="text-[#64748B]">{row.label}</span>
                  <span className="text-right font-medium text-[#F1F5F9]">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>

            {backendConnected === false && (
              <div className="mt-4 rounded-lg border border-[#222C3D] bg-[#0D111B] px-3.5 py-2.5 text-xs leading-relaxed text-[#94A3B8]">
                <strong className="text-[#F1F5F9]">Backend offline:</strong> The
                FastAPI server did not respond. Start the backend server in{' '}
                <code className="text-[#CBD5E1]">backend/</code> to load
                DistilGPT2 and connect MongoDB.
              </div>
            )}

            {backendConnected === true && mongodbConnected === false && (
              <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-amber-200">
                <strong>MongoDB unavailable:</strong> The FastAPI backend is
                online, but MongoDB could not be reached. Verify{' '}
                <code className="text-amber-100">MONGODB_URI</code> and ensure
                MongoDB is running to persist conversations.
              </div>
            )}
          </section>

          {/* V1 Version Indicator */}
          <section className="flex flex-col justify-between rounded-xl border border-[#222C3D] bg-[#111827] p-6 lg:col-span-5">
            <div>
              <div className="inline-flex items-center gap-2 rounded-md border border-[#7965F5]/30 bg-[#7965F5]/10 px-2.5 py-1 text-[11px] font-semibold text-[#a594ff]">
                {V1_PROJECT_INFO.versionLabel}
              </div>

              <h2 className="mt-4 text-sm font-semibold text-[#F1F5F9]">
                Version 1 Scope
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                Focused on running and inspecting the locally fine-tuned
                DistilGPT2 model without external APIs.
              </p>

              <ul className="mt-4 space-y-2.5">
                {V1_SCOPE_FEATURES.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2.5 text-xs text-[#CBD5E1]"
                  >
                    <CheckCircle2
                      size={14}
                      className="shrink-0 text-[#38BDF8]"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 border-t border-[#222C3D] pt-4 flex items-center justify-between text-xs">
              <span className="text-[#64748B]">
                Saved conversations: {conversations.length}
              </span>
              <Link
                href="/dashboard/settings"
                className="text-link inline-flex items-center gap-1"
              >
                <SlidersHorizontal size={12} /> Settings
              </Link>
            </div>
          </section>
        </div>

        {/* Recorded Training Information */}
        <section className="rounded-xl border border-[#222C3D] bg-[#111827] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#222C3D]">
            <div>
              <h2 className="text-sm font-semibold text-[#F1F5F9]">
                Training Information
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Recorded from{' '}
                <code className="text-[#94A3B8]">
                  NeuralForge-Transformer/train.py
                </code>{' '}
                and{' '}
                <code className="text-[#94A3B8]">trainer_state.json</code>
              </p>
            </div>
            <Link
              href="/dashboard/chat"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9e8cfc] hover:text-[#c4b8ff]"
            >
              <MessageSquare size={13} /> Test model in Chat
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-xs sm:grid-cols-4">
            <div>
              <div className="text-[#64748B]">Epochs / Steps</div>
              <div className="mt-1 font-medium text-[#F1F5F9]">
                {V1_TRAINING_RECORD.epochs} epochs (
                {V1_TRAINING_RECORD.totalSteps} steps)
              </div>
            </div>
            <div>
              <div className="text-[#64748B]">Sequence Length</div>
              <div className="mt-1 font-medium text-[#F1F5F9]">
                {V1_TRAINING_RECORD.maxSequenceLength} tokens
              </div>
            </div>
            <div>
              <div className="text-[#64748B]">Train / Val / Test</div>
              <div className="mt-1 font-medium text-[#F1F5F9]">
                {V1_TRAINING_RECORD.trainSamples} /{' '}
                {V1_TRAINING_RECORD.validationSamples} /{' '}
                {V1_TRAINING_RECORD.testSamples} samples
              </div>
            </div>
            <div>
              <div className="text-[#64748B]">Final Train Loss</div>
              <div className="mt-1 font-medium text-[#F1F5F9]">
                {V1_TRAINING_RECORD.finalTrainLoss} (step{' '}
                {V1_TRAINING_RECORD.totalSteps})
              </div>
            </div>
          </div>
        </section>
      </PageTransition>
    </div>
  )
}
