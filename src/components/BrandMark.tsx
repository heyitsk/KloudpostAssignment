import { ActivityIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export function BrandMark({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5 font-semibold', className)}>
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary-foreground/10 ring-1 ring-current/20">
        <ActivityIcon className="size-4" aria-hidden="true" />
      </span>
      <span className="leading-tight">Crowd Management</span>
    </div>
  )
}
