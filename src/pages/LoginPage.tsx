import { ClockIcon, UsersIcon } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { BrandMark } from '@/components/BrandMark'
import { useAuth } from '@/features/auth/auth-context'
import { LoginForm } from '@/features/auth/LoginForm'
import { useDocumentTitle } from '@/hooks/use-document-title'

const CURRENT_YEAR = new Date().getFullYear()

export default function LoginPage() {
  const { sessionExpired } = useAuth()
  useDocumentTitle('Log in')

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      {/* Branding panel (hidden on small screens) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary p-10 text-primary-foreground lg:flex">
        <BrandMark className="text-primary-foreground" />
        <div className="max-w-md space-y-4">
          <h2 className="text-3xl font-semibold tracking-tight">
            Know how crowded your venue is, right now.
          </h2>
          <p className="text-primary-foreground/75">
            Live occupancy, footfall, dwell time and demographics for every site, in a single view.
          </p>
        </div>
        <p className="text-sm text-primary-foreground/60">© {CURRENT_YEAR} Kloudspot</p>
      </aside>

      {/* Login card */}
      <main className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm space-y-8">
          <BrandMark className="lg:hidden" />

          <header className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              Welcome to the Crowd Management System
            </h1>
            <p className="text-sm text-muted-foreground">Log in with your account to continue.</p>
          </header>

          {sessionExpired && (
            <Alert role="status">
              <ClockIcon />
              <AlertDescription>Your session has expired. Please log in again.</AlertDescription>
            </Alert>
          )}

          <LoginForm />

          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <UsersIcon className="size-3.5" aria-hidden="true" />
            Access is limited to authorised operators.
          </p>
        </div>
      </main>
    </div>
  )
}
