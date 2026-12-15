import { useId, useMemo } from 'react'
import { Area, AreaChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from 'recharts'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { useRealtime } from '@/features/realtime/realtime-context'
import { dayWindow, formatHour } from '@/lib/time'
import { cn } from '@/lib/utils'
import { elapsedBuckets, hourTicks } from './metrics'
import { ChartSkeleton, PANEL_CLASS, PanelEmpty, PanelError } from './panel-states'
import { SeriesLegend } from './chart-parts'
import type { OverviewData } from './use-overview-data'

const config = {
  occupancy: { label: 'Occupancy', color: 'var(--chart-1)' },
} satisfies ChartConfig

interface Point {
  t: number
  occupancy: number
  live?: boolean
}

/** The red "LIVE" tag at the top of the now-line. */
function LiveTag({ viewBox }: { viewBox?: { x?: number; y?: number } }) {
  const x = viewBox?.x ?? 0
  const y = viewBox?.y ?? 0
  return (
    <g transform={`translate(${x}, ${y - 2})`} aria-hidden="true">
      <rect x={-8} y={-30} width={16} height={30} rx={3} fill="var(--chart-5)" />
      <text
        transform="rotate(-90)"
        x={15}
        y={3}
        textAnchor="middle"
        fill="white"
        fontSize={8}
        fontWeight={700}
        letterSpacing={0.5}
      >
        LIVE
      </text>
    </g>
  )
}

export function OccupancyChart({ data }: { data: OverviewData }) {
  const { site, day, now, occupancy } = data
  const { liveOccupancy } = useRealtime()
  const gradientId = useId().replace(/:/g, '')
  const timeZone = site?.timezone ?? 'UTC'

  const dayRange = useMemo(() => dayWindow(day.date, timeZone), [day.date, timeZone])
  const points = useMemo<Point[]>(() => {
    const buckets = occupancy.data?.buckets ?? []
    const shown = day.isToday ? elapsedBuckets(buckets, now) : buckets
    const series: Point[] = shown.map((b) => ({ t: b.utc, occupancy: Math.round(b.avg * 10) / 10 }))
    // Buckets sit at the start of their hour; carry the line on to "now" (the LIVE marker),
    // using the latest socket reading when there is one, else the current hour's average.
    const last = series.at(-1)
    if (day.isToday && last && now > last.t) {
      series.push(
        liveOccupancy && liveOccupancy.at > last.t
          ? { t: now, occupancy: liveOccupancy.count, live: true }
          : { t: now, occupancy: last.occupancy },
      )
    }
    return series
  }, [occupancy.data, day.isToday, now, liveOccupancy])

  const hasData = points.some((p) => p.occupancy > 0)
  const ticks = useMemo(() => hourTicks(dayRange.fromUtc, dayRange.toUtc, 2), [dayRange])

  return (
    <Card className={cn(PANEL_CLASS, 'p-3.5')}>
      <CardHeader className="flex items-center justify-between px-0">
        <CardTitle className="text-sm font-medium">Overall Occupancy</CardTitle>
        <SeriesLegend items={[{ label: 'Occupancy', color: 'var(--chart-1)' }]} />
      </CardHeader>

      {occupancy.isPending ? (
        <ChartSkeleton className="mt-3 h-[230px]" />
      ) : occupancy.isError ? (
        <PanelError onRetry={() => void occupancy.refetch()} className="h-[230px]" />
      ) : !hasData ? (
        <PanelEmpty message="No occupancy recorded for this day." className="h-[230px]" />
      ) : (
        <figure className="mt-2">
          <ChartContainer config={config} className="aspect-auto h-[230px] w-full">
            <AreaChart data={points} margin={{ top: 34, right: 12, bottom: 18, left: 6 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-occupancy)" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="var(--color-occupancy)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="4 4" />
              <XAxis
                dataKey="t"
                type="number"
                domain={[dayRange.fromUtc, dayRange.toUtc]}
                ticks={ticks}
                tickFormatter={(t: number) => formatHour(t, timeZone)}
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={16}
                interval="preserveStartEnd"
                label={{ value: 'Time', position: 'insideBottom', offset: -14, className: 'fill-foreground text-xs' }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={44}
                allowDecimals={false}
                label={{ value: 'Count', angle: -90, position: 'insideLeft', offset: 8, className: 'fill-foreground text-xs' }}
              />
              <ChartTooltip
                cursor={{ strokeDasharray: '3 3' }}
                content={
                  <ChartTooltipContent
                    indicator="line"
                    labelFormatter={(_, payload) => {
                      const point = payload?.[0]?.payload as Point | undefined
                      return point ? `${formatHour(point.t, timeZone)}${point.live ? ' · live' : ''}` : ''
                    }}
                  />
                }
              />
              <Area
                dataKey="occupancy"
                type="monotone"
                stroke="var(--color-occupancy)"
                strokeWidth={2}
                fill={`url(#${gradientId})`}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--card)' }}
                isAnimationActive={false}
              />
              {day.isToday && (
                <ReferenceLine
                  x={now}
                  stroke="var(--chart-5)"
                  strokeDasharray="3 3"
                  strokeWidth={1.5}
                  ifOverflow="extendDomain"
                  label={<LiveTag />}
                />
              )}
            </AreaChart>
          </ChartContainer>
          <figcaption className="sr-only">
            Hourly average occupancy for {site?.name} on {day.date}
            {day.isToday && liveOccupancy ? `; live occupancy now ${liveOccupancy.count}` : ''}.
          </figcaption>
          <div className="sr-only">
            <table>
            <thead>
              <tr>
                <th scope="col">Time</th>
                <th scope="col">Occupancy</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.t}>
                  <td>{formatHour(p.t, timeZone)}</td>
                  <td>{p.occupancy}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </figure>
      )}
    </Card>
  )
}
