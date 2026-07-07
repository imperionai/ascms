// src/hooks/useSubmitRegistration.ts

import { useMutation } from '@tanstack/react-query'
import { submitRegistration } from '@/frontend/api/registration'
import type {
  SubmitRegistrationInput,
  SubmitRegistrationResult,
} from '@/frontend/types/registration'

/**
 * No invalidateQueries here, unlike useCreateSport — an anonymous
 * registrant's session has no "my registrations" list or any other
 * query that submission would affect. The admin registrations list
 * (Phase 5.9C) lives in a separate admin session entirely.
 */
export function useSubmitRegistration() {
  return useMutation({
    mutationFn: (input: SubmitRegistrationInput): Promise<SubmitRegistrationResult> =>
      submitRegistration(input),
  })
}