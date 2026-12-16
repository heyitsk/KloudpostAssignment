import { PersonStandingIcon } from 'lucide-react'
import { useMemo } from 'react'
import { Pie, PieChart } from 'recharts'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { cn } from '@/lib/utils'
import { useRealtime } from '@/features/realtime/realtime-context'
import { demographicsSplit, elapsedBuckets, withLiveGenderReading } from './metrics'
import { ChartSkeleton, PANEL_CLASS, PanelEmpty, PanelError } from './panel-states'
import type { OverviewData } from './use-overview-data'

const config = {
  male: { label: 'Males', color: 'var(--chart-2)' },
  female: { label: 'Females', color: 'var(--chart-3)' },
} satisfies ChartConfig

export function DemographicsDonut({ data }: { data: OverviewData }) {
  const { day, now, demographics } = data
  const { liveOccupancy } = useRealtime()

  const split = useMemo(() => {
    const buckets = demographics.data?.buckets ?? []
    if (!day.isToday) return demographicsSplit(buckets)
    return demographicsSplit(withLiveGenderReading(elapsedBuckets(buckets, now), liveOccupancy))
  }, [demographics.data, day.isToday, now, liveOccupancy])

  const slices = [
    { gender: 'male', value: split.malePct, fill: 'var(--color-male)' },
    { gender: 'female', value: split.femalePct, fill: 'var(--color-female)' },
  ]

  return (
    <Card className={cn(PANEL_CLASS, 'p-3.5')}>
      <CardHeader className="px-0">
        <CardTitle className="text-sm font-medium">Chart of Demographics</CardTitle>
      </CardHeader>

      {demographics.isPending ? (
        <ChartSkeleton className="mx-auto mt-5 size-40 rounded-full" />
      ) : demographics.isError ? (
        <PanelError onRetry={() => void demographics.refetch()} className="h-56" />
      ) : split.total === 0 ? (
        <PanelEmpty message="No visitors recorded for this day." className="h-56" />
      ) : (
        <figure className="mt-3 flex flex-1 flex-col">
          {/* Card stretches to the Demographics Analysis height; the donut centres in the spare space. */}
          <div className="relative m-auto size-44">
            <ChartContainer config={config} className="aspect-square size-full">
              <PieChart>
                <ChartTooltip
                  content={<ChartTooltipContent hideLabel nameKey="gender" formatter={(v, n) => `${config[n as 'male' | 'female'].label}: ${v}%`} />}
                />
                <Pie
                  data={slices}
                  dataKey="value"
                  nameKey="gender"
                  innerRadius="72%"
                  outerRadius="100%"
                  startAngle={70}
                  endAngle={-290}
                  paddingAngle={3}
                  cornerRadius={8}
                  stroke="none"
                  isAnimationActive={false}
                />
              </PieChart>
            </ChartContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[11px] text-muted-foreground">Total Crowd</span>
              <span className="text-base font-semibold">100%</span>
            </div>
          </div>

          <figcaption>
            <ul className="mt-5 space-y-2.5 text-sm">
              <li className="flex items-center gap-2">
                <PersonStandingIcon className="size-5" style={{ color: 'var(--chart-2)' }} aria-hidden="true" />
                <span>
                  <span className="font-semibold tabular-nums">{split.malePct}%</span> Males
                </span>
              </li>
              <li className="flex items-center gap-2">
                <PersonStandingIcon className="size-5" style={{ color: 'var(--chart-3)' }} aria-hidden="true" />
                <span>
                  <span className="font-semibold tabular-nums">{split.femalePct}%</span> Females
                </span>
              </li>
            </ul>
          </figcaption>
        </figure>
      )}
    </Card>
  )
}
