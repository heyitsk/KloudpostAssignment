import { CalendarIcon } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { formatDay, type IsoDate } from '@/lib/time'
import type { SelectedDay } from './use-selected-day'

// The calendar works with local-midnight Date objects; these convert to and from site-local days.
const toDate = (iso: IsoDate) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}
const toIso = (date: Date): IsoDate =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export function DayPicker({ day }: { day: SelectedDay }) {
  const [open, setOpen] = useState(false)
  const label = day.isToday ? 'Today' : formatDay(day.date)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="h-10 w-40 justify-start lg:h-9 gap-2 rounded-md bg-card font-normal"
          aria-label={`Showing ${day.isToday ? 'today' : formatDay(day.date)}. Change date`}
        >
          <CalendarIcon className="size-4" aria-hidden="true" />
          {label}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={toDate(day.date)}
          defaultMonth={toDate(day.date)}
          disabled={{ after: toDate(day.today) }}
          onSelect={(date) => {
            if (!date) return
            day.setDate(toIso(date))
            setOpen(false)
          }}
        />
        {!day.isToday && (
          <div className="border-t p-2">
            <Button
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => {
                day.setDate(null)
                setOpen(false)
              }}
            >
              Back to today
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
