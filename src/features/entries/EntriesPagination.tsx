import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { useId, useState, type MouseEvent, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Pagination, PaginationContent, PaginationItem, PaginationLink } from '@/components/ui/pagination'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { pageItems } from './format'
import type { CrowdEntriesData } from './use-crowd-entries'

// The design's page buttons are plain numbers; the current one gets a teal underline.
const LINK_CLASS =
  'size-8 rounded-md border-transparent bg-transparent text-[15px] font-normal text-foreground/80 shadow-none hover:bg-muted hover:text-foreground'
const ACTIVE_CLASS =
  'relative font-medium text-foreground hover:bg-transparent after:absolute after:inset-x-2 after:-bottom-1 after:h-[3px] after:rounded-full after:bg-primary'

/** The "…" box: opens a small form to jump straight to any page. */
function JumpToPage({ totalPages, onJump }: { totalPages: number; onJump: (page: number) => void }) {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState('')
  const inputId = useId()
  const target = Number(value)
  const valid = Number.isInteger(target) && target >= 1 && target <= totalPages

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setValue('')
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="size-8 rounded-md border-foreground/40 bg-transparent px-0 text-[15px] font-normal shadow-none"
          aria-label="Jump to page"
        >
          …
        </Button>
      </PopoverTrigger>
      <PopoverContent align="center" className="w-56 p-3">
        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            if (!valid) return
            onJump(target)
            setOpen(false)
            setValue('')
          }}
        >
          <div className="grid flex-1 gap-1.5">
            <label htmlFor={inputId} className="text-xs text-muted-foreground">
              Go to page (1–{totalPages.toLocaleString()})
            </label>
            <Input
              id={inputId}
              type="number"
              inputMode="numeric"
              min={1}
              max={totalPages}
              value={value}
              onChange={(event) => setValue(event.target.value)}
              autoFocus
              className="h-8"
            />
          </div>
          <Button type="submit" size="sm" className="h-8" disabled={!valid}>
            Go
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  )
}

export function EntriesPagination({ data }: { data: CrowdEntriesData }) {
  const { page, totalPages, totalRecords, pageSize, setPage, hrefFor, records } = data
  if (totalPages <= 0 || totalRecords === 0) return null

  const current = Math.min(page, totalPages)
  const go = (target: number) => (event: MouseEvent<HTMLAnchorElement>) => {
    // Let modified clicks (new tab) use the href; plain clicks stay in the SPA.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    setPage(target)
  }
  const first = (current - 1) * pageSize + 1
  const last = first + Math.max(records.length, 1) - 1

  const step = (target: number, label: string, icon: ReactNode) => {
    const disabled = target < 1 || target > totalPages
    return (
      <PaginationItem>
        <PaginationLink
          href={disabled ? undefined : hrefFor(target)}
          onClick={disabled ? undefined : go(target)}
          aria-label={label}
          aria-disabled={disabled || undefined}
          tabIndex={disabled ? -1 : undefined}
          className={cn(LINK_CLASS, disabled && 'pointer-events-none opacity-40')}
        >
          {icon}
        </PaginationLink>
      </PaginationItem>
    )
  }

  return (
    <div className="mt-5 grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
      <p className="text-center text-sm text-muted-foreground tabular-nums sm:text-left" aria-live="polite">
        {first.toLocaleString()}–{last.toLocaleString()} of {totalRecords.toLocaleString()}
      </p>
      <Pagination className="mx-0 w-auto justify-self-center" aria-label="Crowd entries pages">
        <PaginationContent className="gap-2.5">
          {step(current - 1, 'Go to previous page', <ChevronLeftIcon className="size-4" />)}
          {pageItems(current, totalPages).map((item) =>
            typeof item === 'number' ? (
              <PaginationItem key={item}>
                <PaginationLink
                  href={hrefFor(item)}
                  onClick={go(item)}
                  isActive={item === current}
                  aria-label={`Page ${item}`}
                  className={cn(LINK_CLASS, item === current && ACTIVE_CLASS)}
                >
                  {item}
                </PaginationLink>
              </PaginationItem>
            ) : (
              <PaginationItem key={item}>
                <JumpToPage totalPages={totalPages} onJump={setPage} />
              </PaginationItem>
            ),
          )}
          {step(current + 1, 'Go to next page', <ChevronRightIcon className="size-4" />)}
        </PaginationContent>
      </Pagination>
    </div>
  )
}
