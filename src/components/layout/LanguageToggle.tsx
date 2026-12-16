import { cn } from '@/lib/utils'

const LANGUAGES = [
  { code: 'en', label: 'En', name: 'English', available: true },
  { code: 'ar', label: 'ع', name: 'Arabic (coming soon)', available: false },
] as const

/** En / ع switch from the design. Only English exists so far; Arabic is shown but disabled. */
export function LanguageToggle() {
  const current = 'en'

  return (
    <div role="group" aria-label="Language" className="flex items-center gap-0.5 rounded-full border bg-card p-1">
      {LANGUAGES.map(({ code, label, name, available }) => {
        const active = code === current
        return (
          <button
            key={code}
            type="button"
            lang={code}
            disabled={!available}
            aria-pressed={active}
            aria-label={name}
            title={name}
            className={cn(
              'flex size-7 items-center justify-center rounded-full text-xs transition-colors',
              // ع comes from the bundled IBM Plex Sans Arabic (see index.css); Arabic glyphs sit smaller
              // than Latin at the same size, so bump it to read at the same visual size as "En".
              code === 'ar' && 'pb-0.5 text-base leading-none',
              active ? 'bg-primary text-primary-foreground' : 'text-foreground/70',
              !available && 'cursor-not-allowed',
            )}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}
