// src/lib/validators/student.ts
import { z } from 'zod'

const usernameSchema = z
  .string()
  .min(3, 'Username must be at least 3 characters')
  .max(20, 'Username must be at most 20 characters')
  .regex(/^[a-zA-Z][a-zA-Z0-9_]*$/, 'Username must start with a letter and contain only letters, numbers, and underscores')
  .transform((val) => val.toLowerCase())

export const registrationRequestSchema = z.object({
  username: usernameSchema,
  sportId:  z.number().int().positive(),
  batchId:  z.number().int().positive(),
  fullName: z.string().min(2).max(100),
  gender:   z.enum(['MALE', 'FEMALE']),
  phone:    z.string().min(10).max(15),
  address:  z.string().max(500).optional(),
  guardianName:  z.string().max(100).optional(),
  guardianPhone: z.string().max(15).optional(),
})

export type RegistrationRequestInput = z.infer<typeof registrationRequestSchema>