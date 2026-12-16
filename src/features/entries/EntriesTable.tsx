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
const COL_CLASS = ['w-[28%] min-w-56', 'w-[18%]', 'w-[18%]', 'w-[18%]', 'w-[18%]']
const CELL_PAD = 'h-[58px] px-4 first:pl-5 sm:px-7 sm:first:pl-7'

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
    <TableRow className="hover:bg-muted/40">
      <TableCell className={CELL_PAD}>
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
      <TableCell className={CELL_PAD}>{formatSex(record.gender)}</TableCell>
      <TableCell className={cn(CELL_PAD, 'tabular-nums')}>{formatClockTime(record.entryUtc, timeZone)}</TableCell>
      <TableCell className={cn(CELL_PAD, 'tabular-nums')}>
        <ExitCell record={record} timeZone={timeZone} isToday={isToday} />
      </TableCell>
      <TableCell className={cn(CELL_PAD, 'tabular-nums')}>{formatDwellClock(record.dwellMinutes)}</TableCell>
    </TableRow>
  )
}

function SkeletonRows({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => (
    <TableRow key={i} className="hover:bg-transparent">
      <TableCell className={CELL_PAD}>
        <div className="flex items-center gap-2.5">
          <Skeleton className="size-[30px] rounded-full" />
          <Skeleton className="h-3.5 w-32" />
        </div>
      </TableCell>
      {[14, 16, 16, 12].map((w, j) => (
        <TableCell key={j} className={CELL_PAD}>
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
        className="table-fixed text-[15px] max-md:min-w-[680px]"
        aria-busy={isInitialLoad || isSwitching}
      >
        <TableCaption className="sr-only">
          Crowd entries for {day.isToday ? 'today' : formatDay(day.date)}
          {totalPages > 0 && `, page ${page} of ${totalPages}`}
        </TableCaption>
        <TableHeader className="bg-muted [&_tr]:border-b-0">
          <TableRow className="hover:bg-transparent">
            {COLUMNS.map((label, i) => (
              <TableHead key={label} scope="col" className={cn(CELL_PAD, 'h-[62px] font-semibold', COL_CLASS[i])}>
                {label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody
          className={cn(
            'text-foreground/70 transition-opacity [&_tr]:border-border/70',
            isSwitching && 'opacity-60',
          )}
        >
          {isInitialLoad ? (
            <SkeletonRows count={pageSize} />
          ) : failed ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={COLUMNS.length}>
                <PanelError onRetry={() => void entries.refetch()} className="h-72" />
              </TableCell>
            </TableRow>
          ) : records.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={COLUMNS.length}>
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
