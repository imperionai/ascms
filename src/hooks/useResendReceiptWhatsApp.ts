// src/hooks/useResendReceiptWhatsApp.ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { resendReceiptWhatsApp } from '@/frontend/api/receipt';
import type { ResendWhatsAppResult } from '@/frontend/types/receipt';

/**
 * Manually resends an already-generated PDF receipt via WhatsApp.
 * Invalidates the admin receipts list query prefix on success so the
 * whatsappSent / whatsappSentAt fields refresh across all page/filter
 * variations without needing to track each cached key individually.
 */
export function useResendReceiptWhatsApp() {
  const queryClient = useQueryClient();

  return useMutation<ResendWhatsAppResult, unknown, number>({
    mutationFn: (receiptId: number) => resendReceiptWhatsApp(receiptId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['receipts', 'list'] });
    },
  });
}
