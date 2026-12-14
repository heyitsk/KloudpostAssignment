// zod/mini: same validation as `zod`, a fraction of the bundle size.
import * as z from 'zod/mini'

export const loginSchema = z.object({
  email: z
    .string()
    .check(
      z.trim(),
      z.minLength(1, 'Email is required'),
      z.email('Enter a valid email address'),
    ),
  password: z.string().check(z.minLength(1, 'Password is required')),
})

export type LoginFormValues = z.infer<typeof loginSchema>
