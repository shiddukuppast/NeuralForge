'use client'

import { motion } from 'motion/react'

const NODES = [
  { id: 'q', x: 76, y: 110, label: 'Query', accent: '#38BDF8', r: 7 },
  { id: 'e1', x: 185, y: 65, label: 'Embed', accent: '#7965F5', r: 6 },
  { id: 'e2', x: 185, y: 155, label: 'Context', accent: '#7965F5', r: 6 },
  { id: 'rag', x: 295, y: 110, label: 'Qdrant RAG', accent: '#38BDF8', r: 8 },
  { id: 'lora', x: 295, y: 225, label: 'LoRA Adapter', accent: '#7965F5', r: 7 },
  { id: 'llm', x: 405, y: 155, label: 'Qwen2.5-0.5B', accent: '#7965F5', r: 10 },
  { id: 'out', x: 488, y: 155, label: 'Response', accent: '#22C55E', r: 7 },
] as const

const EDGES = [
  { from: [76, 110], to: [185, 65], delay: 0 },
  { from: [76, 110], to: [185, 155], delay: 0.4 },
  { from: [185, 65], to: [295, 110], delay: 0.8 },
  { from: [185, 155], to: [295, 110], delay: 1.1 },
  { from: [185, 155], to: [295, 225], delay: 1.4 },
  { from: [295, 110], to: [405, 155], delay: 1.7 },
  { from: [295, 225], to: [405, 155], delay: 2.0 },
  { from: [405, 155], to: [488, 155], delay: 2.3 },
] as const

export function HeroArchitecture() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#222C3D] bg-[#0D111B] p-5 shadow-2xl">
      {/* Subtle architectural grid */}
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
            LOCAL INFERENCE GRAPH
          </span>
        </div>
        <span className="rounded-md border border-[#222C3D] bg-[#111827] px-2 py-0.5 font-mono text-[10px] text-[#94A3B8]">
          Qwen2.5-0.5B · LoRA
        </span>
      </div>

      <div className="relative my-3">
        <svg
          viewBox="0 0 540 280"
          className="h-auto w-full"
          role="img"
          aria-label="Abstract neural network and RAG retrieval architecture"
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

          {/* Background subtle rings around the Transformer core */}
          <circle
            cx="405"
            cy="155"
            r="46"
            fill="none"
            stroke="#222C3D"
            strokeDasharray="3 4"
            strokeWidth="1"
          />
          <circle
            cx="295"
            cy="110"
            r="34"
            fill="none"
            stroke="#222C3D"
            strokeWidth="1"
          />

          {/* Connection lines */}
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
              {/* Flowing data particle */}
              <motion.circle
                r="2.4"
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
                  duration: 2.2,
                  delay: edge.delay,
                  repeat: Infinity,
                  repeatDelay: 1.4,
                  ease: 'easeInOut',
                }}
              />
            </g>
          ))}

          {/* Neural nodes */}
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
                y={node.y + node.r + 18}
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

      {/* Bottom status strip */}
      <div className="relative grid grid-cols-3 gap-2 border-t border-[#222C3D] pt-3.5 text-[11px]">
        <div className="rounded-lg border border-[#222C3D] bg-[#111827] px-3 py-2">
          <div className="text-[#64748B]">Model</div>
          <div className="mt-0.5 font-medium text-[#F1F5F9]">LoRA Causal LM</div>
        </div>
        <div className="rounded-lg border border-[#222C3D] bg-[#111827] px-3 py-2">
          <div className="text-[#64748B]">Retrieval</div>
          <div className="mt-0.5 font-medium text-[#38BDF8]">Qdrant Vector</div>
        </div>
        <div className="rounded-lg border border-[#222C3D] bg-[#111827] px-3 py-2">
          <div className="text-[#64748B]">Execution</div>
          <div className="mt-0.5 font-medium text-[#F1F5F9]">Local CPU</div>
        </div>
      </div>
    </div>
  )
}
