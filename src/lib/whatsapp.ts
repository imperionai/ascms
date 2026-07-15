// src/lib/whatsapp.ts
// WhatsApp Cloud API client for sending receipt notifications.
// sendReceiptWhatsApp — sends a pre-approved template text message (Phase 3.4)
// sendReceiptDocument — sends the PDF receipt as a WhatsApp document (Phase 4.1B)

import axios from 'axios'

const WHATSAPP_BASE_URL = `https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION}`

// ── sendReceiptWhatsApp ─────────────────────────────────────────────────────────
// Sends a pre-approved WhatsApp template text message with payment details.
// Template name: ascms_payment_receipt (must be approved in Meta Business Manager).
// pdfUrl is accepted for future use but not included in this message type.

export interface WhatsAppReceiptPayload {
  recipientPhone: string // Format: 91XXXXXXXXXX (country code + number, no +)
  studentName: string
  receiptNumber: string
  amount: string
  month: string
  year: number
  pdfUrl?: string
}

export async function sendReceiptWhatsApp(
  payload: WhatsAppReceiptPayload
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    // WhatsApp template must be pre-approved in Meta Business Manager
    // Template name: ascms_payment_receipt (to be submitted for approval)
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
                { type: 'text', text: payload.receiptNumber },
                { type: 'text', text: payload.amount },
                { type: 'text', text: `${payload.month} ${payload.year}` },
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
// Uses type: 'document' — no template approval required within session window.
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