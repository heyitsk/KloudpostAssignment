import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { AlertCircleIcon, EyeIcon, EyeOffIcon, Loader2Icon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { ApiError } from '@/lib/api/client'
import { useAuth } from './auth-context'
import { loginSchema, type LoginFormValues } from './schemas'

function getLoginErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 400) return 'Invalid email or password.'
    if (error.status === 429) return 'Too many login attempts. Please wait a moment and try again.'
    if (error.status === 0) return "Couldn't reach the server. Check your connection and try again."
  }
  return 'Something went wrong while signing in. Please try again.'
}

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
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="username"
            placeholder="you@company.com"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'email-error' : undefined}
            className="h-10"
            {...register('email', { onChange: clearServerError })}
          />
          <FieldError id="email-error" errors={[errors.email]} />
        </Field>

        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? 'password-error' : undefined}
              className="h-10 pr-10"
              {...register('password', { onChange: clearServerError })}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground"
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

        <Button type="submit" size="lg" className="h-10 w-full" disabled={isPending}>
          {isPending && <Loader2Icon className="animate-spin" aria-hidden="true" />}
          {isPending ? 'Logging in…' : 'Log in'}
        </Button>
      </FieldGroup>
    </form>
  )
}
