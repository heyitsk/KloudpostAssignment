import { MenuIcon } from 'lucide-react'
import { useState } from 'react'
import { Outlet, useMatches } from 'react-router'
import type { RouteHandle } from '@/app/routes'
import { BrandMark } from '@/components/BrandMark'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { SidebarNav } from './SidebarNav'
import { UserMenu } from './UserMenu'

function usePageTitle(): string | undefined {
  const matches = useMatches()
  for (let i = matches.length - 1; i >= 0; i--) {
    const title = (matches[i].handle as RouteHandle | undefined)?.title
    if (title) return title
  }
  return undefined
}

export function AppLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const title = usePageTitle()
  useDocumentTitle(title)

  return (
    <div className="flex min-h-svh bg-muted/40">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-svh w-60 shrink-0 flex-col gap-6 border-r bg-sidebar p-4 text-sidebar-foreground md:flex">
        <BrandMark className="px-2 pt-1" />
        <SidebarNav />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:px-6">
          {/* Mobile navigation drawer */}
          <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open navigation">
                <MenuIcon />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 gap-6 bg-sidebar p-4">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <SheetDescription className="sr-only">Move between dashboard pages</SheetDescription>
              <BrandMark className="px-2 pt-1" />
              <SidebarNav onNavigate={() => setMobileNavOpen(false)} />
            </SheetContent>
          </Sheet>

          <h1 className="truncate text-base font-semibold">{title}</h1>
          <div className="ml-auto">
            <UserMenu />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
