import { RefreshCwIcon } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { DayPicker } from '@/features/day/DayPicker'
import { useNow, useSelectedDay, type SelectedDay } from '@/features/day/use-selected-day'
import { EntriesPagination } from '@/features/entries/EntriesPagination'
import { EntriesTable } from '@/features/entries/EntriesTable'
import { useCrowdEntries, useResetPageOnSiteChange } from '@/features/entries/use-crowd-entries'
import { PanelEmpty, PanelError } from '@/features/overview/panel-states'
import { useSite } from '@/features/site/site-context'
import type { Site } from '@/lib/api/sites'

function EntriesView({ site, day }: { site: Site; day: SelectedDay }) {
  const data = useCrowdEntries(site, day)

  return (
    <>
      <PageHeader
        title="Crowd Entries"
        actions={
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            {data.newEntries > 0 && (
              <Button variant="ghost" size="sm" className="h-9 text-primary hover:text-primary" onClick={data.showLatest}>
                <RefreshCwIcon aria-hidden="true" />
                {data.newEntries.toLocaleString()} new {data.newEntries === 1 ? 'entry' : 'entries'}
              </Button>
            )}
            {/* ml-auto keeps the date picker on the right edge when the actions wrap onto their own line. */}
            <div className="ml-auto">
              <DayPicker day={day} />
            </div>
          </div>
        }
      />
      <EntriesTable data={data} />
      <EntriesPagination data={data} />
    </>
  )
}

export default function CrowdEntriesPage() {
  const { site, isLoading, error, refetch } = useSite()
  const now = useNow()
  // Changing the day goes back to page 1.
  const day = useSelectedDay(site, now, ['page'])
  useResetPageOnSiteChange(site?.siteId)

  if (!site) {
    return (
      <>
        <PageHeader title="Crowd Entries" />
        {error ? (
          <PanelError onRetry={refetch} className="h-64" />
        ) : (
          <PanelEmpty message={isLoading ? 'Loading sites…' : 'No sites are available for your account.'} className="h-64" />
        )}
      </>
    )
  }

  // Remounting per site and day gives each view its own snapshot time.
  return <EntriesView key={`${site.siteId}|${day.date}`} site={site} day={day} />
}
