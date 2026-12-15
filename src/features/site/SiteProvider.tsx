import { useQuery } from '@tanstack/react-query'
import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { getSites } from '@/lib/api/sites'
import {
  PREFERRED_DEFAULT_SITE_ID,
  SITE_STORAGE_KEY,
  SiteContext,
  sitesQueryKey,
  type SiteContextValue,
} from './site-context'

function readStoredSiteId(): string | null {
  try {
    return localStorage.getItem(SITE_STORAGE_KEY)
  } catch {
    return null
  }
}

export function SiteProvider({ children }: { children: ReactNode }) {
  const [chosenId, setChosenId] = useState<string | null>(readStoredSiteId)
  const query = useQuery({
    queryKey: sitesQueryKey,
    queryFn: ({ signal }) => getSites(signal),
    staleTime: 10 * 60_000,
  })

  const sites = useMemo(() => query.data ?? [], [query.data])

  const site = useMemo(() => {
    if (sites.length === 0) return null
    return (
      sites.find((s) => s.siteId === chosenId) ??
      sites.find((s) => s.siteId === PREFERRED_DEFAULT_SITE_ID) ??
      sites[0]
    )
  }, [sites, chosenId])

  const selectSite = useCallback((siteId: string) => {
    setChosenId(siteId)
    try {
      localStorage.setItem(SITE_STORAGE_KEY, siteId)
    } catch {
      // Storage unavailable: the choice lasts until reload.
    }
  }, [])

  const { refetch } = query
  const value = useMemo<SiteContextValue>(
    () => ({
      sites,
      site,
      selectSite,
      isLoading: query.isPending,
      error: query.error,
      refetch: () => void refetch(),
    }),
    [sites, site, selectSite, query.isPending, query.error, refetch],
  )

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>
}
