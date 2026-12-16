import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PanelEmpty, PanelError } from '@/features/overview/panel-states'
import type { EntryExitRecord } from '@/lib/api/analytics'
import { formatDay } from '@/lib/time'
import { cn } from '@/lib/utils'
import { EMPTY_CELL, formatClockTime, formatDwellClock, formatSex, initials } from './format'
import type { CrowdEntriesData } from './use-crowd-entries'

const COLUMNS = ['Name', 'Sex', 'Entry', 'Exit', 'Dwell Time'] as const

// Column widths follow the design: a wider name column (real names run long), then four even columns.
const COL_CLASS = ['w-[34%] min-w-56', 'w-[12%]', 'w-[18%]', 'w-[18%]', 'w-[18%]']
const CELL_PAD = 'h-[58px] px-4 first:pl-5 sm:px-7 sm:first:pl-7'

// Below md the table becomes a list of cards: the name on its own line, then Sex / Entry / Exit /
// Dwell Time as labelled pairs. Cells carry data-label; the explicit roles keep the table
// semantics once the elements are no longer display:table.
const ROW_MOBILE = 'max-md:grid max-md:grid-cols-[1fr_1fr_1fr_auto] max-md:gap-x-3 max-md:gap-y-2.5 max-md:px-4 max-md:py-3'
const CELL_MOBILE =
  'max-md:h-auto max-md:p-0 max-md:first:pl-0 max-md:before:mb-0.5 max-md:before:block max-md:before:text-xs max-md:before:text-muted-foreground max-md:before:content-[attr(data-label)]'
const NAME_CELL_MOBILE = 'max-md:col-span-4 max-md:before:hidden'
// On phones Sex moves to the end of the stats row as M / F, after Dwell Time.
const SEX_CELL_MOBILE = 'max-md:order-last max-md:text-right'
const FULL_ROW_CELL_MOBILE = 'max-md:col-span-4 max-md:p-0'

/**
 * Exit cell. A session with no exit yet is someone still inside, which answers the brief's
 * "which visitors are still inside?". That only holds for today; on past days it means no exit
 * was recorded, so it keeps the design's dash.
 */
function ExitCell({ record, timeZone, isToday }: { record: EntryExitRecord; timeZone: string; isToday: boolean }) {
  if (record.exitUtc != null) return formatClockTime(record.exitUtc, timeZone)
  if (!isToday) {
    return (
      <>
        <span aria-hidden="true">{EMPTY_CELL}</span>
        <span className="sr-only">No exit recorded</span>
      </>
    )
  }
  return (
    <Badge variant="secondary" className="gap-1.5 bg-primary/10 font-medium text-primary">
      <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
      Inside
    </Badge>
  )
}

function EntryRow({ record, timeZone, isToday }: { record: EntryExitRecord; timeZone: string; isToday: boolean }) {
  return (
    <TableRow role="row" className={cn('hover:bg-muted/40', ROW_MOBILE)}>
      <TableCell role="cell" className={cn(CELL_PAD, CELL_MOBILE, NAME_CELL_MOBILE)} data-label="Name">
        <div className="flex items-center gap-2.5">
          <Avatar className="size-[30px]">
            <AvatarFallback className="bg-primary/12 text-[11px] font-medium text-primary">
              {initials(record.personName)}
            </AvatarFallback>
          </Avatar>
          <span className="truncate" title={record.personName}>
            {record.personName}
          </span>
        </div>
      </TableCell>
      <TableCell role="cell" className={cn(CELL_PAD, CELL_MOBILE, SEX_CELL_MOBILE)} data-label="Sex">
        <span className="max-md:sr-only">{formatSex(record.gender)}</span>
        <span className="md:hidden" aria-hidden="true">
          {formatSex(record.gender).charAt(0)}
        </span>
      </TableCell>
      <TableCell role="cell" className={cn(CELL_PAD, CELL_MOBILE, 'tabular-nums')} data-label="Entry">
        {formatClockTime(record.entryUtc, timeZone)}
      </TableCell>
      <TableCell role="cell" className={cn(CELL_PAD, CELL_MOBILE, 'tabular-nums')} data-label="Exit">
        <ExitCell record={record} timeZone={timeZone} isToday={isToday} />
      </TableCell>
      <TableCell role="cell" className={cn(CELL_PAD, CELL_MOBILE, 'tabular-nums')} data-label="Dwell Time">
        {formatDwellClock(record.dwellMinutes)}
      </TableCell>
    </TableRow>
  )
}

function SkeletonRows({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => (
    <TableRow key={i} role="row" className={cn('hover:bg-transparent', ROW_MOBILE)}>
      <TableCell role="cell" className={cn(CELL_PAD, CELL_MOBILE, NAME_CELL_MOBILE)}>
        <div className="flex items-center gap-2.5">
          <Skeleton className="size-[30px] rounded-full" />
          <Skeleton className="h-3.5 w-32" />
        </div>
      </TableCell>
      {[14, 16, 16, 12].map((w, j) => (
        <TableCell role="cell" key={j} className={cn(CELL_PAD, CELL_MOBILE, 'max-md:before:hidden')}>
          <Skeleton className="h-3.5" style={{ width: `${w * 4}px` }} />
        </TableCell>
      ))}
    </TableRow>
  ))
}

export function EntriesTable({ data }: { data: CrowdEntriesData }) {
  const { site, day, records, entries, page, totalPages, pageSize, isSwitching } = data
  const timeZone = site?.timezone ?? 'UTC'
  const isInitialLoad = entries.isPending
  const failed = entries.isError && !entries.data

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <Table
        role="table"
        className="text-[15px] md:table-fixed max-md:block"
        aria-busy={isInitialLoad || isSwitching}
      >
        <TableCaption className="sr-only">
          Crowd entries for {day.isToday ? 'today' : formatDay(day.date)}
          {totalPages > 0 && `, page ${page} of ${totalPages}`}
        </TableCaption>
        <TableHeader role="rowgroup" className="bg-muted max-md:sr-only [&_tr]:border-b-0">
          <TableRow role="row" className="hover:bg-transparent">
            {COLUMNS.map((label, i) => (
              <TableHead key={label} scope="col" role="columnheader" className={cn(CELL_PAD, 'h-[62px] font-semibold', COL_CLASS[i])}>
                {label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody
          role="rowgroup"
          className={cn(
            'text-foreground/70 transition-opacity max-md:block [&_tr]:border-border/70',
            isSwitching && 'opacity-60',
          )}
        >
          {isInitialLoad ? (
            <SkeletonRows count={pageSize} />
          ) : failed ? (
            <TableRow role="row" className={cn('hover:bg-transparent', ROW_MOBILE)}>
              <TableCell role="cell" colSpan={COLUMNS.length} className={FULL_ROW_CELL_MOBILE}>
                <PanelError onRetry={() => void entries.refetch()} className="h-72" />
              </TableCell>
            </TableRow>
          ) : records.length === 0 ? (
            <TableRow role="row" className={cn('hover:bg-transparent', ROW_MOBILE)}>
              <TableCell role="cell" colSpan={COLUMNS.length} className={FULL_ROW_CELL_MOBILE}>
                <PanelEmpty
                  className="h-72"
                  message={day.isToday ? 'No entries recorded yet today.' : 'No entries were recorded on this day.'}
                />
              </TableCell>
            </TableRow>
          ) : (
            records.map((record) => (
              <EntryRow
                key={`${record.personId}-${record.entryUtc}`}
                record={record}
                timeZone={timeZone}
                isToday={day.isToday}
              />
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}
