// zod/mini: same validation as `zod`, a fraction of the bundle size.
import * as z from 'zod/mini'

export const loginSchema = z.object({
  // The API field is `email`, but the design labels it "Log In" and shows a plain
  // login ID (e.g. "Parking_solutions"), so any non-empty value is accepted.
  email: z.string().check(z.trim(), z.minLength(1, 'Login ID is required')),
  password: z.string().check(z.minLength(1, 'Password is required')),
})

export type LoginFormValues = z.infer<typeof loginSchema>
