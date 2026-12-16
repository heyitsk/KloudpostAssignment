import { MenuIcon, PowerIcon } from 'lucide-react'
import { NavLink } from 'react-router'
import { KloudspotLogo } from '@/components/brand/KloudspotLogo'
import { NetworkPattern } from '@/components/brand/NetworkPattern'
import { useAuth } from '@/features/auth/auth-context'
import { cn } from '@/lib/utils'
import { LanguageToggle } from './LanguageToggle'
import { NAV_ITEMS } from './nav-items'

interface AppSidebarProps {
  /** Icon-only rail (desktop). */
  collapsed?: boolean
  /** Shows the ≡ button that collapses/expands the rail; omitted in the mobile drawer. */
  onToggleCollapsed?: () => void
  /** Called after navigating, e.g. to close the mobile drawer. */
  onNavigate?: () => void
  /** Shows the language switch above Logout; the header hides it below lg, so the drawer carries it. */
  showLanguage?: boolean
  className?: string
}

const itemClass = (collapsed: boolean) =>
  cn(
    'relative flex h-10 items-center gap-3 rounded-md text-sm text-sidebar-foreground/85 transition-colors',
    'hover:bg-sidebar-accent hover:text-sidebar-foreground',
    'focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none',
    collapsed ? 'justify-center px-0' : 'px-3',
  )

export function AppSidebar({ collapsed = false, onToggleCollapsed, onNavigate, showLanguage, className }: AppSidebarProps) {
  const { logout } = useAuth()

  return (
    <div
      className={cn(
        'relative isolate flex h-full flex-col overflow-hidden bg-(image:--sidebar-gradient) text-sidebar-foreground',
        className,
      )}
    >
      <NetworkPattern className="absolute inset-0 -z-10 size-full text-white/[0.07]" />

      <div className={cn('flex h-[52px] shrink-0 items-center', collapsed ? 'justify-center' : 'justify-between pr-2 pl-4')}>
        {!collapsed && <KloudspotLogo className="text-base text-white" />}
        {onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="flex size-8 items-center justify-center rounded-md text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
          >
            <MenuIcon className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav aria-label="Main" className="mt-1 flex flex-col gap-1.5 px-2.5">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            title={collapsed ? label : undefined}
            aria-label={collapsed ? label : undefined}
            className={({ isActive }) =>
              cn(
                itemClass(collapsed),
                isActive &&
                  'bg-white/20 text-sidebar-foreground before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-full before:bg-white',
              )
            }
          >
            <Icon className="size-[18px] shrink-0" strokeWidth={1.6} aria-hidden="true" />
            {!collapsed && <span className="truncate">{label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto px-2.5 pb-5">
        {showLanguage && (
          <div className="mb-3 flex justify-start px-1">
            <LanguageToggle />
          </div>
        )}
        <button
          type="button"
          onClick={() => logout('manual')}
          title={collapsed ? 'Logout' : undefined}
          aria-label={collapsed ? 'Logout' : undefined}
          className={cn(itemClass(collapsed), 'w-full')}
        >
          <PowerIcon className="size-[18px] shrink-0" strokeWidth={1.6} aria-hidden="true" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  )
}
