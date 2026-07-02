// src/lib/validators/password.ts
// Canonical password policy — single source of truth for password length limits.
// Reused by: registration.ts (student self-chosen password), coach.ts (admin-set
// initial password), and both admin password-reset endpoints (student + coach).
// Policy locked 2026-07-02: length only, no complexity requirements.

import { z } from 'zod'

// ── Canonical Length Constants ──────────────────────────────────────────────
// Import these wherever a password length limit is needed — frontend validation,
// tests, documentation — instead of hardcoding 8 / 100 again.

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 100

// ── Shared Password Schema ──────────────────────────────────────────────────
// No complexity requirements beyond length, per locked policy.

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters`)
  .max(PASSWORD_MAX_LENGTH, `Password must not exceed ${PASSWORD_MAX_LENGTH} characters`)

// ── Shared Reset Password Schema ────────────────────────────────────────────
// Reused as-is by both the student and coach password-reset routes (Batches 4/5).
// The two API endpoints stay separate — only the validation logic is shared.

export const resetPasswordSchema = z.object({
  password: passwordSchema,
})

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>