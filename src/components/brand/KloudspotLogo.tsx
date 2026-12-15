import { useId } from 'react'
import { cn } from '@/lib/utils'

/**
 * kloudspot wordmark: a location pin with signal arcs, then the name.
 * Drawn in `currentColor`, so set the colour with a text-* class.
 */
export function KloudspotLogo({ className }: { className?: string }) {
  const maskId = useId()

  return (
    <span className={cn('inline-flex items-center gap-1.5', className)}>
      <svg viewBox="0 0 24 26" className="h-[1.6em] w-auto shrink-0" aria-hidden="true">
        <mask id={maskId}>
          <rect width="24" height="26" fill="white" />
          <circle cx="9.2" cy="14.6" r="1.7" fill="black" />
          <g fill="none" stroke="black" strokeWidth="1.9" strokeLinecap="round">
            <path d="M9.2 10.2a4.4 4.4 0 0 1 4.4 4.4" />
            <path d="M9.2 6.2a8.4 8.4 0 0 1 8.4 8.4" />
          </g>
        </mask>
        <g fill="currentColor" mask={`url(#${maskId})`}>
          <circle cx="12.5" cy="11.5" r="10.5" />
          <path d="M4.2 16.5 3 25.5l7.4-4.8z" />
        </g>
      </svg>
      <span className="text-[1.15em] font-semibold tracking-tight">kloudspot</span>
    </span>
  )
}
