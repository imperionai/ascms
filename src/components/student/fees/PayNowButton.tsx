// src/components/student/fees/PayNowButton.tsx
//
// Presentational only in this batch -- onClick is a required prop so
// Batch 5 (Razorpay actions) wires the real create-order -> checkout ->
// verify flow without touching this component's markup. Mirrors the
// inert-placeholder pattern already used for ReceiptTableRow's Download/
// Share buttons ahead of Phase 7.1.

import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface PayNowButtonProps {
  onClick: () => void;
  isLoading?: boolean;
  disabled?: boolean;
}

export function PayNowButton({ onClick, isLoading = false, disabled = false }: PayNowButtonProps) {
  return (
    <Button
      type="button"
      variant="default"
      size="sm"
      onClick={onClick}
      disabled={disabled || isLoading}
    >
      {isLoading ? <Loader2 className="animate-spin" /> : null}
      {isLoading ? 'Processing…' : 'Pay Now'}
    </Button>
  );
}
