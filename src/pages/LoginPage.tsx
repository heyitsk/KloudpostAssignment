import { ClockIcon } from 'lucide-react'
import { KloudspotLogo } from '@/components/brand/KloudspotLogo'
import { NetworkPattern } from '@/components/brand/NetworkPattern'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useAuth } from '@/features/auth/auth-context'
import { LoginForm } from '@/features/auth/LoginForm'
import { useDocumentTitle } from '@/hooks/use-document-title'

/** Office photo from the Figma design, served from `public/`. A dark fallback shows until it loads. */
const BACKGROUND_IMAGE = '/images/login-bg.jpg'

export default function LoginPage() {
  const { sessionExpired } = useAuth()
  useDocumentTitle('Log in')

  return (
    <div className="relative isolate min-h-svh overflow-hidden bg-neutral-800">
      {/* Background: grayscale photo, darkened so the heading and card stand out. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 scale-105 bg-cover bg-center blur-[2px] grayscale"
        style={{ backgroundImage: `url(${BACKGROUND_IMAGE})` }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-r from-black/65 via-black/45 to-black/35"
      />

      <div className="mx-auto flex min-h-svh w-full max-w-7xl flex-col items-center justify-center gap-10 px-6 py-12 lg:flex-row lg:justify-between lg:gap-16 lg:px-20">
        <h1 className="text-center text-3xl leading-tight font-medium tracking-tight text-white drop-shadow-md sm:text-4xl lg:text-left lg:text-[2.6rem]">
          Welcome to the <span className="block">Crowd Management System</span>
        </h1>

        <section
          aria-label="Log in to your account"
          className="w-full max-w-[380px] shrink-0 overflow-hidden rounded-lg bg-card text-card-foreground shadow-2xl"
        >
          <header className="relative flex h-28 items-center justify-center overflow-hidden bg-gradient-to-br from-brand-dark to-brand-deep">
            <NetworkPattern className="absolute inset-0 size-full text-white/15" />
            <KloudspotLogo className="relative text-lg text-white" />
          </header>

          <div className="space-y-4 px-6 pt-7 pb-6">
            {sessionExpired && (
              <Alert role="status">
                <ClockIcon />
                <AlertDescription>Your session has expired. Please log in again.</AlertDescription>
              </Alert>
            )}
            <LoginForm />
          </div>
        </section>
      </div>
    </div>
  )
}
