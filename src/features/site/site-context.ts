import { createContext, useContext } from 'react'
import type { Site } from '@/lib/api/sites'

export const SITE_STORAGE_KEY = 'cms.site'

/** Site used in the design's reference requests; preferred when nothing is stored. */
export const PREFERRED_DEFAULT_SITE_ID = 'b0fa4e2a-2159-42e7-b97b-2a9d481158f6'

export const sitesQueryKey = ['sites'] as const

export interface SiteContextValue {
  sites: Site[]
  /** The selected site; `null` while sites are loading or if none exist. */
  site: Site | null
  selectSite: (siteId: string) => void
  isLoading: boolean
  error: unknown
  refetch: () => void
}

export const SiteContext = createContext<SiteContextValue | null>(null)

export function useSite(): SiteContextValue {
  const context = useContext(SiteContext)
  if (!context) throw new Error('useSite must be used within <SiteProvider>')
  return context
}
