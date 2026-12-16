import { ArrowDownLeftIcon, ArrowUpRightIcon, BellIcon, LogInIcon, LogOutIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { ALERT_ACTION_LABEL, type AlertEvent } from './events'
import { useRealtime } from './realtime-context'

const SEVERITY_STYLES: Record<string, string> = {
  high: 'bg-destructive/10 text-destructive',
  medium: 'bg-amber-500/15 text-amber-700',
  low: 'bg-primary/10 text-primary',
}

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto', style: 'short' })

function timeAgo(at: number): string {
  const seconds = Math.round((at - Date.now()) / 1000)
  if (Math.abs(seconds) < 60) return relative.format(seconds, 'second')
  const minutes = Math.round(seconds / 60)
  if (Math.abs(minutes) < 60) return relative.format(minutes, 'minute')
  return relative.format(Math.round(minutes / 60), 'hour')
}

function AlertRow({ alert }: { alert: AlertEvent }) {
  const isExit = alert.action === 'exit' || alert.action === 'zone-exit'
  const isZone = alert.action === 'zone-entry' || alert.action === 'zone-exit'
  // Door icons for crossing the venue boundary, arrows for moving between zones inside it.
  const Icon = isZone ? (isExit ? ArrowUpRightIcon : ArrowDownLeftIcon) : isExit ? LogOutIcon : LogInIcon
  const action = alert.action ? ALERT_ACTION_LABEL[alert.action] : 'Movement'

  return (
    <li className="flex items-start gap-3 px-2 py-2">
      <span
        className={cn(
          'mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full',
          isExit ? 'bg-muted text-muted-foreground' : 'bg-primary/10 text-primary',
        )}
      >
        <Icon className="size-3.5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-snug break-words">
          <span className="font-medium">{action}</span>
          {alert.zoneName && <span className="text-muted-foreground"> · {alert.zoneName}</span>}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {alert.personName && `${alert.personName} · `}
          <time dateTime={new Date(alert.at).toISOString()}>{timeAgo(alert.at)}</time>
        </p>
      </div>
      {alert.severity && (
        <span
          className={cn(
            'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium capitalize',
            SEVERITY_STYLES[alert.severity],
          )}
        >
          {alert.severity}
        </span>
      )}
    </li>
  )
}

export function AlertsBell() {
  const { alerts, unreadCount, markAlertsRead, clearAlerts, status } = useRealtime()

  return (
    <DropdownMenu onOpenChange={(open) => open && markAlertsRead()}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative rounded-full"
          aria-label={unreadCount > 0 ? `Alerts, ${unreadCount} unread` : 'Alerts'}
        >
          <BellIcon className="size-5" strokeWidth={1.6} aria-hidden="true" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-2 size-2 rounded-full bg-destructive ring-2 ring-background" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={14} collisionPadding={8} className="w-[min(22rem,calc(100vw-1rem))] p-1">
        <DropdownMenuLabel className="flex items-center justify-between text-sm">
          <span>Alerts</span>
          {alerts.length > 0 && (
            <button type="button" className="text-xs font-normal text-primary hover:underline" onClick={clearAlerts}>
              Clear all
            </button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {alerts.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">
            {status === 'connected'
              ? 'No alerts yet. Entries and exits will appear here live.'
              : 'Live alerts are unavailable right now.'}
          </p>
        ) : (
          <ul className="max-h-[min(24rem,60svh)] overflow-y-auto" aria-live="polite">
            {alerts.map((alert) => (
              <AlertRow key={alert.id} alert={alert} />
            ))}
          </ul>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
