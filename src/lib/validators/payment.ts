// src/lib/validators/payment.ts
import { z } from 'zod'

export const createOrderSchema = z.object({
  feeRecordId: z.number().int().positive(),
})

export const verifyPaymentSchema = z.object({
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
  feeRecordId: z.number().int().positive(),
})

export const offlinePaymentSchema = z.object({
  feeRecordId: z.number().int().positive(),
  amount: z.number().positive(),
  notes: z.string().max(500).optional(),
})