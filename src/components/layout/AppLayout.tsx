import { useState } from 'react'
import { Outlet, useMatches } from 'react-router'
import type { RouteHandle } from '@/app/routes'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { RealtimeProvider } from '@/features/realtime/RealtimeProvider'
import { SiteProvider } from '@/features/site/SiteProvider'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { cn } from '@/lib/utils'
import { AppHeader } from './AppHeader'
import { AppSidebar } from './AppSidebar'

const COLLAPSED_STORAGE_KEY = 'cms.sidebar.collapsed'

function usePageTitle(): string | undefined {
  const matches = useMatches()
  for (let i = matches.length - 1; i >= 0; i--) {
    const title = (matches[i].handle as RouteHandle | undefined)?.title
    if (title) return title
  }
  return undefined
}

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSED_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export function AppLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(readCollapsed)
  useDocumentTitle(usePageTitle())

  const toggleCollapsed = () =>
    setCollapsed((value) => {
      try {
        localStorage.setItem(COLLAPSED_STORAGE_KEY, value ? '0' : '1')
      } catch {
        // Not persisted; fine.
      }
      return !value
    })

  return (
    <SiteProvider>
      <RealtimeProvider>
        <div className="flex min-h-svh bg-surface">
          {/* Desktop sidebar */}
          <aside
            className={cn(
              'sticky top-0 hidden h-svh shrink-0 transition-[width] duration-200 lg:block',
              collapsed ? 'w-16' : 'w-[200px]',
            )}
          >
            <AppSidebar collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
          </aside>

          {/* Mobile drawer */}
          <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
            <SheetContent side="left" className="w-[min(280px,85vw)] border-0 p-0" showCloseButton={false}>
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <SheetDescription className="sr-only">Move between dashboard pages</SheetDescription>
              <AppSidebar onNavigate={() => setMobileNavOpen(false)} showLanguage />
            </SheetContent>
          </Sheet>

          <div className="flex min-w-0 flex-1 flex-col">
            <AppHeader onOpenMobileNav={() => setMobileNavOpen(true)} />
            <main className="min-w-0 flex-1 px-4 py-5 sm:px-5">
              <Outlet />
            </main>
          </div>
        </div>
      </RealtimeProvider>
    </SiteProvider>
  )
}
