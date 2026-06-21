// src/lib/whatsapp.ts
// WhatsApp Cloud API client for sending receipt notifications

import axios from 'axios'

const WHATSAPP_BASE_URL = `https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION}`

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

    return {
      success: true,
      messageId: response.data.messages?.[0]?.id,
    }
  } catch (error: unknown) {
    const message =
      axios.isAxiosError(error)
        ? error.response?.data?.error?.message ?? error.message
        : 'Unknown WhatsApp API error'

    return { success: false, error: message }
  }
}