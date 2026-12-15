import { TrendingDownIcon, TrendingUpIcon } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { PanelError } from './panel-states'

interface KpiStatProps {
  label: string
  /** Formatted headline value; `null` shows a dash. */
  value: string | null
  /** Change vs the comparison day in percent; `null` hides the trend line. */
  change: number | null
  /** e.g. "yesterday" or "previous day". */
  comparedTo: string
  isLoading: boolean
  isError: boolean
  onRetry: () => void
  /** Optional marker shown next to the label (e.g. the live dot). */
  badge?: React.ReactNode
  className?: string
}

function Trend({ change, comparedTo }: { change: number; comparedTo: string }) {
  const rounded = Math.round(Math.abs(change))
  if (rounded === 0) {
    return <p className="text-xs text-muted-foreground">Same as {comparedTo}</p>
  }
  const up = change > 0
  const Icon = up ? TrendingUpIcon : TrendingDownIcon
  return (
    <div className="space-y-0.5">
      <Icon className={cn('size-4', up ? 'text-success' : 'text-destructive')} aria-hidden="true" />
      <p className="text-xs text-foreground/80">
        {rounded}% {up ? 'More' : 'Less'} than {comparedTo}
      </p>
    </div>
  )
}

/** One headline number with its comparison line, as in the design's occupancy cards. */
export function KpiStat({
  label,
  value,
  change,
  comparedTo,
  isLoading,
  isError,
  onRetry,
  badge,
  className,
}: KpiStatProps) {
  return (
    <section aria-label={label} className={cn('flex min-h-[110px] flex-col gap-2 p-3.5', className)}>
      <h3 className="flex items-center gap-2 text-sm font-medium">
        {label}
        {badge}
      </h3>
      {isLoading ? (
        <div className="space-y-2" aria-busy="true">
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-3.5 w-40" />
        </div>
      ) : isError ? (
        <PanelError onRetry={onRetry} className="items-start text-left" />
      ) : (
        <>
          <p className="text-2xl leading-8 font-semibold tabular-nums">{value ?? '—'}</p>
          <div className="mt-auto">
            {change === null ? (
              <p className="text-xs text-muted-foreground">No data for {comparedTo} to compare</p>
            ) : (
              <Trend change={change} comparedTo={comparedTo} />
            )}
          </div>
        </>
      )}
    </section>
  )
}
