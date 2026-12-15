import { AlertCircleIcon, RotateCwIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

/** Card chrome shared by every overview panel: flat white, as in the design. */
export const PANEL_CLASS = 'gap-0 rounded-lg py-0 ring-0 shadow-[0_1px_2px_rgb(0_0_0/0.05)]'

export function PanelError({ onRetry, className }: { onRetry: () => void; className?: string }) {
  return (
    <div role="alert" className={cn('flex flex-col items-center justify-center gap-2 text-center', className)}>
      <AlertCircleIcon className="size-5 text-destructive" aria-hidden="true" />
      <p className="text-sm text-muted-foreground">Couldn't load this data.</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <RotateCwIcon aria-hidden="true" />
        Retry
      </Button>
    </div>
  )
}

export function PanelEmpty({ message, className }: { message: string; className?: string }) {
  return (
    <div className={cn('flex items-center justify-center text-center text-sm text-muted-foreground', className)}>
      {message}
    </div>
  )
}

export function ChartSkeleton({ className }: { className?: string }) {
  return <Skeleton className={cn('w-full rounded-md', className)} aria-label="Loading chart" />
}
