import Link from 'next/link'

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      className="inline-flex items-center text-[16px] font-semibold tracking-[-0.025em] text-[#f1f5f9] whitespace-nowrap"
      title="NeuralForge"
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#7965f5]/40 bg-[#7965f5]/15 text-[#9e8cfc]">
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="6" cy="7" r="2.2" fill="currentColor" />
          <circle cx="18" cy="7" r="2.2" fill="#38BDF8" />
          <circle cx="12" cy="17" r="2.4" fill="currentColor" />
          <path
            d="M7.9 8.4L10.7 14.8M16.1 8.4L13.3 14.8M8.3 7H15.7"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.85"
          />
        </svg>
      </span>
      <span
        aria-hidden={compact}
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          compact
            ? 'pointer-events-none ml-0 max-w-0 opacity-0'
            : 'ml-2.5 max-w-[140px] opacity-100'
        }`}
      >
        NeuralForge
      </span>
      <span className="sr-only">NeuralForge home</span>
    </Link>
  )
}
