import { useId, useMemo } from 'react'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { dayWindow, formatHour } from '@/lib/time'
import { cn } from '@/lib/utils'
import { useRealtime } from '@/features/realtime/realtime-context'
import { SeriesLegend } from './chart-parts'
import { elapsedBuckets, hourTicks } from './metrics'
import { ChartSkeleton, PANEL_CLASS, PanelEmpty, PanelError } from './panel-states'
import type { OverviewData } from './use-overview-data'

const config = {
  male: { label: 'Male', color: 'var(--chart-2)' },
  female: { label: 'Female', color: 'var(--chart-3)' },
} satisfies ChartConfig

interface Point {
  t: number
  male: number
  female: number
}

export function DemographicsChart({ data }: { data: OverviewData }) {
  const { site, day, now, demographics } = data
  const { liveOccupancy } = useRealtime()
  const id = useId().replace(/:/g, '')
  const timeZone = site?.timezone ?? 'UTC'

  const dayRange = useMemo(() => dayWindow(day.date, timeZone), [day.date, timeZone])
  const ticks = useMemo(() => hourTicks(dayRange.fromUtc, dayRange.toUtc, 2), [dayRange])
  const points = useMemo<Point[]>(() => {
    const buckets = demographics.data?.buckets ?? []
    const series = (day.isToday ? elapsedBuckets(buckets, now) : buckets).map((b) => ({
      t: b.utc,
      male: Math.round(b.male),
      female: Math.round(b.female),
    }))
    // Buckets sit at the start of their hour; carry today's lines on to "now", using the latest
    // socket reading (live_occupancy.genderCount) when there is one, as the occupancy chart does.
    const last = series.at(-1)
    if (day.isToday && last && now > last.t) {
      const live = liveOccupancy
      series.push(
        live && live.at > last.t && live.male !== null && live.female !== null
          ? { t: now, male: live.male, female: live.female }
          : { ...last, t: now },
      )
    }
    return series
  }, [demographics.data, day.isToday, now, liveOccupancy])

  const hasData = points.some((p) => p.male + p.female > 0)

  return (
    <Card className={cn(PANEL_CLASS, 'p-3.5')}>
      <CardHeader className="flex items-center justify-between px-0">
        <CardTitle className="text-sm font-medium">Demographics Analysis</CardTitle>
        <SeriesLegend
          items={[
            { label: 'Male', color: 'var(--chart-2)' },
            { label: 'Female', color: 'var(--chart-3)' },
          ]}
        />
      </CardHeader>

      {demographics.isPending ? (
        <ChartSkeleton className="mt-3 h-[280px]" />
      ) : demographics.isError ? (
        <PanelError onRetry={() => void demographics.refetch()} className="h-[280px]" />
      ) : !hasData ? (
        <PanelEmpty message="No visitors recorded for this day." className="h-[280px]" />
      ) : (
        <figure className="mt-2">
          <ChartContainer config={config} className="aspect-auto h-[280px] w-full">
            <AreaChart data={points} margin={{ top: 8, right: 12, bottom: 18, left: 6 }}>
              <defs>
                {(['male', 'female'] as const).map((key) => (
                  <linearGradient key={key} id={`${id}-${key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={`var(--color-${key})`} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={`var(--color-${key})`} stopOpacity={0.02} />
                  </linearGradient>
                ))}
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
                      return point ? formatHour(point.t, timeZone) : ''
                    }}
                  />
                }
              />
              {(['male', 'female'] as const).map((key) => (
                <Area
                  key={key}
                  dataKey={key}
                  type="monotone"
                  stroke={`var(--color-${key})`}
                  strokeWidth={2}
                  fill={`url(#${id}-${key})`}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--card)' }}
                  isAnimationActive={false}
                />
              ))}
            </AreaChart>
          </ChartContainer>
          <figcaption className="sr-only">
            Hourly male and female visitor counts for {site?.name} on {day.date}.
          </figcaption>
          <div className="sr-only">
            <table>
            <thead>
              <tr>
                <th scope="col">Time</th>
                <th scope="col">Male</th>
                <th scope="col">Female</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.t}>
                  <td>{formatHour(p.t, timeZone)}</td>
                  <td>{p.male}</td>
                  <td>{p.female}</td>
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
