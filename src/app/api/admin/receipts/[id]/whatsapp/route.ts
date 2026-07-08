// src/app/api/admin/receipts/[id]/whatsapp/route.ts
// POST /api/admin/receipts/[id]/whatsapp -- manually resend receipt via WhatsApp
// Admin only. Role enforcement handled by middleware (mirrors sibling
// /api/admin/receipts/[id]/route.ts).
// No ownership check -- admin can resend any receipt.
// Reuses sendReceiptDocument() via resendWhatsAppReceiptService --
// never regenerates the PDF.
// No business logic here -- all work is in receipt.service.ts.

import { NextRequest } from 'next/server'
import { idParamSchema } from '@/lib/validators/common'
import { resendWhatsAppReceiptService } from '@/lib/receipt/receipt.service'
import { handleApiError } from '@/lib/errors'
import { successResponse, errorResponse } from '@/lib/response'

// -- POST /api/admin/receipts/[id]/whatsapp ----------------------------------

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Validate route param
    const { id } = await params
    const parsed = idParamSchema.safeParse({ id })
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Invalid receipt ID'
      return errorResponse(message, 400)
    }

    // 2. Call service -- no studentId (admin action, no ownership check)
    //    -- throws NOT_FOUND (404) if receipt does not exist
    //    -- throws VALIDATION_ERROR (400) if no PDF exists yet
    //    -- throws WHATSAPP_SEND_FAILED (502) if the WhatsApp API call fails
    const receipt = await resendWhatsAppReceiptService(parsed.data.id)

    // 3. Return response -- lean payload, only the fields the resend affects
    return successResponse(
      {
        id:             receipt.id,
        receiptNumber:  receipt.receiptNumber,
        pdfUrl:         receipt.pdfUrl,
        whatsappSent:   receipt.whatsappSent,
        whatsappSentAt: receipt.whatsappSentAt,
      },
      'Receipt resent via WhatsApp successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}
