'use client'

import { motion } from 'motion/react'

const NODES = [
  { id: 'prompt', x: 64, y: 140, label: 'Prompt', accent: '#38BDF8', r: 7 },
  { id: 'tok', x: 170, y: 140, label: 'BPE Tokens', accent: '#7965F5', r: 6 },
  { id: 'gpt', x: 286, y: 140, label: 'DistilGPT2', accent: '#7965F5', r: 10 },
  { id: 'sample', x: 398, y: 140, label: 'Sampling', accent: '#38BDF8', r: 7 },
  { id: 'out', x: 488, y: 140, label: 'Output', accent: '#22C55E', r: 7 },
] as const

const EDGES = [
  { from: [64, 140], to: [170, 140], delay: 0 },
  { from: [170, 140], to: [286, 140], delay: 0.55 },
  { from: [286, 140], to: [398, 140], delay: 1.1 },
  { from: [398, 140], to: [488, 140], delay: 1.65 },
] as const

export function HeroArchitecture() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#222C3D] bg-[#0D111B] p-5 shadow-2xl">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'radial-gradient(#222C3D 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />

      <div className="relative flex items-center justify-between border-b border-[#222C3D] pb-3.5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
          <span className="font-mono text-[11px] font-medium tracking-wider text-[#94A3B8]">
            V1 INFERENCE PIPELINE
          </span>
        </div>
        <span className="rounded-md border border-[#222C3D] bg-[#111827] px-2 py-0.5 font-mono text-[10px] text-[#94A3B8]">
          DistilGPT2 · Causal LM
        </span>
      </div>

      <div className="relative my-3">
        <svg
          viewBox="0 0 540 250"
          className="h-auto w-full"
          role="img"
          aria-label="DistilGPT2 local causal language model inference pipeline"
        >
          <defs>
            <filter id="nodeGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <circle
            cx="286"
            cy="140"
            r="46"
            fill="none"
            stroke="#222C3D"
            strokeDasharray="3 4"
            strokeWidth="1"
          />
          <circle
            cx="286"
            cy="140"
            r="72"
            fill="none"
            stroke="#222C3D"
            strokeOpacity="0.6"
            strokeWidth="1"
          />

          <text
            x="286"
            y="48"
            textAnchor="middle"
            fill="#64748B"
            fontSize="10"
            fontFamily="var(--font-geist-mono), monospace"
          >
            6 LAYERS · 12 HEADS · 768 DIM · NEXT-TOKEN PREDICTION
          </text>

          {EDGES.map((edge, idx) => (
            <g key={idx}>
              <line
                x1={edge.from[0]}
                y1={edge.from[1]}
                x2={edge.to[0]}
                y2={edge.to[1]}
                stroke="#222C3D"
                strokeWidth="1.5"
              />
              <motion.circle
                r="2.6"
                fill={idx % 2 === 0 ? '#38BDF8' : '#7965F5'}
                initial={{
                  cx: edge.from[0],
                  cy: edge.from[1],
                  opacity: 0,
                }}
                animate={{
                  cx: [edge.from[0], edge.to[0]],
                  cy: [edge.from[1], edge.to[1]],
                  opacity: [0, 1, 1, 0],
                }}
                transition={{
                  duration: 1.8,
                  delay: edge.delay,
                  repeat: Infinity,
                  repeatDelay: 1.2,
                  ease: 'easeInOut',
                }}
              />
            </g>
          ))}

          {NODES.map((node) => (
            <g key={node.id}>
              <circle
                cx={node.x}
                cy={node.y}
                r={node.r + 5}
                fill={node.accent}
                opacity="0.12"
              />
              <circle
                cx={node.x}
                cy={node.y}
                r={node.r}
                fill="#111827"
                stroke={node.accent}
                strokeWidth="2"
                filter="url(#nodeGlow)"
              />
              <text
                x={node.x}
                y={node.y + node.r + 20}
                textAnchor="middle"
                fill="#94A3B8"
                fontSize="10.5"
                fontFamily="var(--font-geist-mono), monospace"
              >
                {node.label}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="relative grid grid-cols-3 gap-2 border-t border-[#222C3D] pt-3.5 text-[11px]">
        <div className="rounded-lg border border-[#222C3D] bg-[#111827] px-3 py-2">
          <div className="text-[#64748B]">Model</div>
          <div className="mt-0.5 font-medium text-[#F1F5F9]">DistilGPT2</div>
        </div>
        <div className="rounded-lg border border-[#222C3D] bg-[#111827] px-3 py-2">
          <div className="text-[#64748B]">Corpus</div>
          <div className="mt-0.5 font-medium text-[#38BDF8]">AI, ML & IoT</div>
        </div>
        <div className="rounded-lg border border-[#222C3D] bg-[#111827] px-3 py-2">
          <div className="text-[#64748B]">Execution</div>
          <div className="mt-0.5 font-medium text-[#F1F5F9]">Local CPU</div>
        </div>
      </div>
    </div>
  )
}
