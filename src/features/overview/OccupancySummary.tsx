import { Card } from '@/components/ui/card'
import { useRealtime } from '@/features/realtime/realtime-context'
import { formatDwell } from '@/lib/time'
import { cn } from '@/lib/utils'
import { KpiStat } from './KpiStat'
import { liveOccupancyHeadline, peakOccupancyHeadline, percentChange } from './metrics'
import { PANEL_CLASS } from './panel-states'
import type { OverviewData } from './use-overview-data'

const number = new Intl.NumberFormat('en-US')

function LiveDot({ connected }: { connected: boolean }) {
  return (
    <span
      className={cn('relative flex size-2', !connected && 'opacity-40')}
      title={connected ? 'Updating live' : 'Live updates paused'}
    >
      {connected && <span className="absolute inset-0 animate-ping rounded-full bg-success/60 motion-reduce:hidden" />}
      <span className="relative size-2 rounded-full bg-success" />
      <span className="sr-only">{connected ? 'Updating live' : 'Live updates paused'}</span>
    </span>
  )
}

export function OccupancySummary({ data }: { data: OverviewData }) {
  const { day, now, footfall, footfallPrev, dwell, dwellPrev, occupancy, occupancyPrev } = data
  const { liveOccupancy, status } = useRealtime()
  const comparedTo = day.isToday ? 'yesterday' : 'previous day'

  const occupancyBuckets = occupancy.data?.buckets ?? []
  const previousBuckets = occupancyPrev.data?.buckets ?? []
  const headline = day.isToday
    ? liveOccupancyHeadline(occupancyBuckets, previousBuckets, now, liveOccupancy?.count ?? null)
    : peakOccupancyHeadline(occupancyBuckets, previousBuckets)

  const footfallValue = footfall.data?.footfall ?? null
  const dwellValue = dwell.data?.avgDwellMinutes ?? null

  return (
    <div className="grid gap-2.5 lg:grid-cols-3">
      <Card className={cn(PANEL_CLASS, 'grid sm:grid-cols-2 lg:col-span-2')}>
        <KpiStat
          label={day.isToday ? 'Live Occupancy' : 'Peak Occupancy'}
          badge={day.isToday ? <LiveDot connected={status === 'connected'} /> : undefined}
          value={headline.value === null ? null : number.format(headline.value)}
          change={percentChange(headline.value, headline.previous)}
          comparedTo={comparedTo}
          isLoading={occupancy.isPending}
          isError={occupancy.isError && headline.value === null}
          onRetry={() => void occupancy.refetch()}
        />
        <div className="relative">
          {/* Divider between the two stats, inset from the card edges like the design. */}
          <span aria-hidden="true" className="absolute inset-y-3.5 left-0 hidden w-px bg-border sm:block" />
          <span aria-hidden="true" className="absolute inset-x-3.5 top-0 h-px bg-border sm:hidden" />
          <KpiStat
            label={day.isToday ? 'Today’s Footfall' : 'Footfall'}
            value={footfallValue === null ? null : number.format(footfallValue)}
            change={percentChange(footfallValue, footfallPrev.data?.footfall)}
            comparedTo={comparedTo}
            isLoading={footfall.isPending}
            isError={footfall.isError}
            onRetry={() => void footfall.refetch()}
            className="sm:pl-[4.5rem]"
          />
        </div>
      </Card>

      <Card className={PANEL_CLASS}>
        <KpiStat
          label="Avg Dwell Time"
          value={dwellValue === null ? null : formatDwell(dwellValue)}
          change={percentChange(dwellValue, dwellPrev.data?.avgDwellMinutes)}
          comparedTo={comparedTo}
          isLoading={dwell.isPending}
          isError={dwell.isError}
          onRetry={() => void dwell.refetch()}
        />
      </Card>
    </div>
  )
}
