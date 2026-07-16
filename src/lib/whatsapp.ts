// src/lib/whatsapp.ts
// WhatsApp Cloud API client for sending receipt notifications.
// sendReceiptWhatsApp — sends the approved template message (primary,
//   reliable path — exempt from the 24-hour customer-service window)
// sendReceiptDocument — sends the PDF receipt as a WhatsApp document
//   (Phase 4.1B) — best-effort only; restricted to the 24-hour window,
//   so never relied on as the sole notification.

import axios from 'axios'

const WHATSAPP_BASE_URL = `https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION}`

// ── sendReceiptWhatsApp ─────────────────────────────────────────────────────────
// Sends the approved WhatsApp template with payment details and a
// "Visit website" button linking to the PDF receipt.
// Template name: ascms_payment_receipt (Utility category, approved in
// Meta Business Manager).
// Body variables:  {{1}} studentName, {{2}} month, {{3}} year,
//                   {{4}} receiptNumber, {{5}} amount
// Button variable: {{1}} dynamic URL suffix appended to the template's
//                   configured static base (https://.../receipts/) —
//                   e.g. "2026/ASC-2026-000011.pdf", NOT the full URL.

export interface WhatsAppReceiptPayload {
  recipientPhone: string   // Format: 91XXXXXXXXXX (country code + number, no +)
  studentName: string
  receiptNumber: string
  amount: string
  month: string
  year: number
  pdfUrlPath: string       // e.g. "2026/ASC-2026-000011.pdf" -- suffix only, not the full URL
}

export async function sendReceiptWhatsApp(
  payload: WhatsAppReceiptPayload
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    const response = await axios.post(
      `${WHATSAPP_BASE_URL}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: payload.recipientPhone,
        type: 'template',
        template: {
          name: 'ascms_payment_receipt',
          language: { code: 'en' },
          components: [
            {
              type: 'body',
              parameters: [
                { type: 'text', text: payload.studentName },
                { type: 'text', text: payload.month },
                { type: 'text', text: payload.year.toString() },
                { type: 'text', text: payload.receiptNumber },
                { type: 'text', text: payload.amount },
              ],
            },
            {
              type: 'button',
              sub_type: 'url',
              index: '0',
              parameters: [
                { type: 'text', text: payload.pdfUrlPath },
              ],
            },
          ],
        },
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    )

    const messageId = response.data.messages?.[0]?.id

    if (!messageId) {
      return {
        success: false,
        error: 'WhatsApp API accepted the request but did not confirm a message ID',
      }
    }

    return { success: true, messageId }
  } catch (error: unknown) {
    const message =
      axios.isAxiosError(error)
        ? error.response?.data?.error?.message ?? error.message
        : 'Unknown WhatsApp API error'

    return { success: false, error: message }
  }
}

// ── sendReceiptDocument ─────────────────────────────────────────────────────────
// Sends the PDF receipt as a WhatsApp document message.
// Uses type: 'document' — no template approval required, but ONLY
// deliverable within Meta's 24-hour customer-service window (i.e. the
// recipient must have messaged the business number within the last 24h).
// Outside that window, Meta accepts the request and returns a valid
// message ID, but never delivers it -- confirmed via manual testing.
// For this reason this function is never the sole notification path;
// sendReceiptWhatsApp (template) is always sent first as the reliable
// channel, and this is attempted as a best-effort bonus.
// link must be a publicly accessible HTTPS URL (Vercel Blob URLs qualify).
// filename format: ABC-YYYY-000001_FeeReceipt.pdf

export interface WhatsAppDocumentPayload {
  recipientPhone: string   // Format: 91XXXXXXXXXX (country code + number, no +)
  pdfUrl:         string   // Vercel Blob public URL
  receiptNumber:  string   // e.g. ABC-2026-000001
  studentName:    string
  amount:         string   // pre-serialised e.g. "1500.00"
  month:          string   // full month name e.g. "June"
  year:           number
}

export async function sendReceiptDocument(
  payload: WhatsAppDocumentPayload
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    const filename = `${payload.receiptNumber}_FeeReceipt.pdf`
    const caption  = [
      `Dear ${payload.studentName},`,
      `Your fee payment receipt for ${payload.month} ${payload.year} is attached.`,
      `Receipt No: ${payload.receiptNumber}`,
      `Amount Paid: ₹${payload.amount}`,
      `Thank you — Arjuna Badminton Club`,
    ].join('\n')

    const response = await axios.post(
      `${WHATSAPP_BASE_URL}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: 'whatsapp',
        recipient_type:    'individual',
        to:                payload.recipientPhone,
        type:              'document',
        document: {
          link:     payload.pdfUrl,
          filename,
          caption,
        },
      },
      {
        headers: {
          Authorization:  `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    )

    const messageId = response.data.messages?.[0]?.id

    if (!messageId) {
      return {
        success: false,
        error: 'WhatsApp API accepted the request but did not confirm a message ID',
      }
    }

    return { success: true, messageId }
  } catch (error: unknown) {
    const message =
      axios.isAxiosError(error)
        ? error.response?.data?.error?.message ?? error.message
        : 'Unknown WhatsApp API error'

    return { success: false, error: message }
  }
}