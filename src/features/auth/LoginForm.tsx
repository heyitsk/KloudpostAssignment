import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { AlertCircleIcon, EyeIcon, EyeOffIcon, Loader2Icon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldGroup } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { ApiError } from '@/lib/api/client'
import { cn } from '@/lib/utils'
import { useAuth } from './auth-context'
import { loginSchema, type LoginFormValues } from './schemas'

function getLoginErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 400) return 'Invalid login ID or password.'
    if (error.status === 429) return 'Too many login attempts. Please wait a moment and try again.'
    if (error.status === 0) return "Couldn't reach the server. Check your connection and try again."
  }
  return 'Something went wrong while signing in. Please try again.'
}

/** Label that sits in a notch on the input's top border, as in the design. */
function NotchedLabel({ htmlFor, children }: { htmlFor: string; children: string }) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn(
        'pointer-events-none absolute -top-2 left-2.5 z-10 bg-card px-1 text-xs leading-4 text-muted-foreground transition-colors',
        'group-focus-within:text-primary group-data-[invalid=true]:text-destructive',
      )}
    >
      {children}
      <span aria-hidden="true"> *</span>
    </label>
  )
}

// A 2px border on focus (instead of the default outer ring) keeps the notched label clean.
const OUTLINED_INPUT = cn(
  'h-12 rounded-md bg-card px-3 text-sm md:text-sm',
  'focus-visible:border-primary focus-visible:shadow-[inset_0_0_0_1px_var(--color-primary)] focus-visible:ring-0',
  'aria-invalid:ring-0 aria-invalid:focus-visible:shadow-[inset_0_0_0_1px_var(--color-destructive)]',
)

export function LoginForm() {
  const { login } = useAuth()
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    resetField,
    setFocus,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onTouched',
  })

  const mutation = useMutation({
    mutationFn: ({ email, password }: LoginFormValues) => login(email, password),
  })

  useEffect(() => setFocus('email'), [setFocus])

  // Hide a stale server error as soon as the user edits either field.
  const clearServerError = () => {
    if (mutation.isError) mutation.reset()
  }

  const onSubmit = handleSubmit(async (values) => {
    try {
      const user = await mutation.mutateAsync(values)
      toast.success(`Welcome, ${user.name}`)
      // Navigation is handled by <PublicOnlyRoute> once the session is set.
    } catch {
      resetField('password')
      setFocus('password')
    }
  })

  const isPending = mutation.isPending

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Log in">
      <FieldGroup>
        {mutation.isError && (
          <Alert variant="destructive" role="alert">
            <AlertCircleIcon />
            <AlertDescription>{getLoginErrorMessage(mutation.error)}</AlertDescription>
          </Alert>
        )}

        <Field data-invalid={!!errors.email}>
          <div className="group relative" data-invalid={!!errors.email}>
            <NotchedLabel htmlFor="email">Log In</NotchedLabel>
            <Input
              id="email"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              aria-required="true"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? 'email-error' : undefined}
              className={OUTLINED_INPUT}
              {...register('email', { onChange: clearServerError })}
            />
          </div>
          <FieldError id="email-error" errors={[errors.email]} />
        </Field>

        <Field data-invalid={!!errors.password}>
          <div className="group relative" data-invalid={!!errors.password}>
            <NotchedLabel htmlFor="password">Password</NotchedLabel>
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              aria-required="true"
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? 'password-error' : undefined}
              className={cn(OUTLINED_INPUT, 'pr-11')}
              {...register('password', { onChange: clearServerError })}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="absolute top-1/2 right-2 -translate-y-1/2 text-foreground/80 hover:text-foreground"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              aria-controls="password"
              // Keep focus (and the caret) in the password field while toggling.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => setShowPassword((visible) => !visible)}
            >
              {showPassword ? <EyeOffIcon /> : <EyeIcon />}
            </Button>
          </div>
          <FieldError id="password-error" errors={[errors.password]} />
        </Field>

        <Button
          type="submit"
          size="lg"
          className="mt-1 h-11 w-full rounded-md text-base font-normal"
          disabled={isPending}
        >
          {isPending && <Loader2Icon className="animate-spin" aria-hidden="true" />}
          {isPending ? 'Logging in…' : 'Login'}
        </Button>
      </FieldGroup>
    </form>
  )
}
