// src/lib/validators/auth.ts
// Zod validation schemas for authentication endpoints

import { z } from 'zod'

// ── Login Schema ───────────────────────────────────────────────────────────────
// username is transformed to lowercase + trimmed before reaching the service.
// This enforces the FINAL_REQUIREMENTS_v1.0 rule:
//   "Username must always be converted to lowercase before lookup."
// Email login is permanently disallowed — no email field exists here.
// Note: Zod v4 removed required_error — use .min(1) to catch empty strings.

export const loginSchema = z.object({
  username: z
    .string()
    .min(1, 'Username is required')
    .transform((val) => val.toLowerCase().trim()),

  password: z
    .string()
    .min(1, 'Password is required'),
})

export type LoginInput = z.infer<typeof loginSchema>