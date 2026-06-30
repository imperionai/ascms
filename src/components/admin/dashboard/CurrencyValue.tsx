// src/components/admin/dashboard/CurrencyValue.tsx
//
// Renders a monetary amount. Takes the raw string straight from the API
// (DashboardFeeStats, DashboardPaymentStats, TopStudentDue.totalDue, etc.)
// and formats only at render time via the shared currency utility —
// no parsing happens anywhere upstream of this component.

import { formatCurrency } from '@/frontend/utils/currency';
import { cn } from '@/frontend/utils/cn';

interface CurrencyValueProps {
  /** Raw amount as received from the API — string, possibly null. */
  amount: string | null | undefined;
  className?: string;
}

export function CurrencyValue({ amount, className }: CurrencyValueProps) {
  return <span className={cn(className)}>{formatCurrency(amount)}</span>;
}