import { PageHeader } from '@/components/PageHeader'
import { PanelEmpty, PanelError } from '@/features/overview/panel-states'
import { DayPicker } from '@/features/overview/DayPicker'
import { DemographicsChart } from '@/features/overview/DemographicsChart'
import { DemographicsDonut } from '@/features/overview/DemographicsDonut'
import { OccupancyChart } from '@/features/overview/OccupancyChart'
import { OccupancySummary } from '@/features/overview/OccupancySummary'
import { useOverviewData } from '@/features/overview/use-overview-data'
import { useSite } from '@/features/site/site-context'

function SectionTitle({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="mb-2.5 text-[15px] font-medium">
      {children}
    </h2>
  )
}

export default function OverviewPage() {
  const data = useOverviewData()
  const { isLoading: sitesLoading, error: sitesError, refetch } = useSite()

  return (
    <>
      <PageHeader title="Overview" actions={data.site && <DayPicker day={data.day} />} />

      {!data.site ? (
        sitesError ? (
          <PanelError onRetry={refetch} className="h-64" />
        ) : (
          <PanelEmpty message={sitesLoading ? 'Loading sites…' : 'No sites are available for your account.'} className="h-64" />
        )
      ) : (
        <div className="space-y-6">
          <section aria-labelledby="occupancy-heading">
            <SectionTitle id="occupancy-heading">Occupancy</SectionTitle>
            <div className="space-y-2.5">
              <OccupancySummary data={data} />
              <OccupancyChart data={data} />
            </div>
          </section>

          <section aria-labelledby="demographics-heading">
            <SectionTitle id="demographics-heading">Demographics</SectionTitle>
            <div className="grid items-start gap-2.5 lg:grid-cols-[2fr_5fr]">
              <DemographicsDonut data={data} />
              <DemographicsChart data={data} />
            </div>
          </section>
        </div>
      )}
    </>
  )
}
