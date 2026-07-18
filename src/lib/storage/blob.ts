// src/lib/storage/blob.ts
// Uploads PDF receipt buffers to Vercel Blob Storage.
// Returns the public HTTPS URL of the uploaded file.
// Path convention: receipts/{year}/{receiptNumber}.pdf
// Uses @vercel/blob — must be installed: npm install @vercel/blob
// Requires env var: BLOB_READ_WRITE_TOKEN

import { put } from '@vercel/blob'

// ── uploadReceiptPdf ─────────────────────────────────────────────────────────────
// Uploads a PDF buffer to Vercel Blob and returns the permanent public URL.
// addRandomSuffix: false — receipt numbers are globally unique, no suffix needed.
// contentType: application/pdf — correct MIME type for WhatsApp document delivery.
// access: public — URL must be publicly accessible for WhatsApp document messages.

export async function uploadReceiptPdf(
  buffer:        Buffer,
  receiptNumber: string,
  year:          number
): Promise<string> {

  const pathname = `receipts/${year}/${receiptNumber}.pdf`

  const blob = await put(pathname, buffer, {
    access:          'public',
    contentType:     'application/pdf',
    addRandomSuffix: false,
    allowOverwrite:  true,
  })

  return blob.url
}