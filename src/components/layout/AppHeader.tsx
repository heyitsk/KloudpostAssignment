import { MenuIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AlertsBell } from '@/features/realtime/AlertsBell'
import { LanguageToggle } from './LanguageToggle'
import { SiteSelector } from './SiteSelector'
import { UserMenu } from './UserMenu'

export function AppHeader({ onOpenMobileNav }: { onOpenMobileNav: () => void }) {
  return (
    <header className="sticky top-0 z-20 flex h-[52px] shrink-0 items-center gap-2 border-b bg-background px-2 sm:gap-3 sm:px-5">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        aria-label="Open navigation"
        onClick={onOpenMobileNav}
      >
        <MenuIcon />
      </Button>

      <p className="hidden text-[15px] font-medium whitespace-nowrap md:block">Crowd Solutions</p>
      <span aria-hidden="true" className="hidden h-6 w-px bg-border md:block" />
      <SiteSelector />

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <div className="hidden lg:block">
          <LanguageToggle />
        </div>
        <AlertsBell />
        <UserMenu />
      </div>
    </header>
  )
}
