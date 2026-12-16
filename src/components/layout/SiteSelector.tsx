import { ChevronDownIcon, MapPinIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useSite } from '@/features/site/site-context'

export function SiteSelector() {
  const { sites, site, selectSite, isLoading, error, refetch } = useSite()

  const label = site?.name ?? (isLoading ? 'Loading sites…' : error ? 'Sites unavailable' : 'No sites')

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="h-10 max-w-56 gap-1.5 lg:h-8 rounded-md bg-card px-2.5 text-sm font-normal"
          aria-label={site ? `Site: ${site.name}. Change site` : label}
          disabled={isLoading}
        >
          <MapPinIcon className="size-4 text-foreground" aria-hidden="true" />
          <span className="truncate">{label}</span>
          <ChevronDownIcon className="size-4 text-muted-foreground" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Select a site</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {error && sites.length === 0 ? (
          <button
            type="button"
            className="w-full px-2 py-1.5 text-left text-sm text-destructive hover:underline"
            onClick={refetch}
          >
            Couldn't load sites. Retry
          </button>
        ) : (
          <DropdownMenuRadioGroup value={site?.siteId} onValueChange={selectSite}>
            {sites.map((s) => (
              <DropdownMenuRadioItem key={s.siteId} value={s.siteId} className="flex-col items-start gap-0">
                <span>{s.name}</span>
                <span className="text-xs text-muted-foreground">
                  {[s.city, s.country].filter(Boolean).join(', ')}
                </span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
