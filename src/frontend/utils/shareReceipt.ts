// src/frontend/utils/shareReceipt.ts
//
// Shared "Manual Share" logic for receipt actions -- used by the Admin
// ReceiptTableRow and the Student receipt views (StudentReceiptTableRow,
// StudentReceiptDetailView). Extracted here rather than duplicated across
// three components, since it is pure client logic with no component state
// and no backend dependency -- operates entirely on the already-known
// pdfUrl.
//
// Priority order (Phase 7.1 decision):
//   1. navigator.share() -- native OS share sheet, when available
//   2. navigator.clipboard.writeText() -- copy the PDF URL as fallback

import { toast } from 'sonner'

export async function shareReceiptPdf(pdfUrl: string, receiptNumber: string): Promise<void> {
  const shareData = {
    title: `Receipt ${receiptNumber}`,
    text: `Fee payment receipt ${receiptNumber}`,
    url: pdfUrl,
  }

  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share(shareData)
      // No success toast here -- the native share sheet itself confirms
      // the action; a toast on top of it would be redundant.
      return
    } catch (error) {
      // User cancelling the native share sheet throws AbortError -- not a
      // real failure, so it should not be surfaced as one.
      if (error instanceof Error && error.name === 'AbortError') {
        return
      }
      toast.error('Could not share the receipt')
      return
    }
  }

  // Fallback: copy the PDF URL to the clipboard
  try {
    await navigator.clipboard.writeText(pdfUrl)
    toast.success('Receipt link copied to clipboard')
  } catch {
    toast.error('Could not copy the receipt link')
  }
}
