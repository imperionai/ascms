// src/frontend/utils/currency.ts
//
// Single source of truth for currency formatting across the app.
// API responses carry monetary values as strings (Prisma.Decimal
// serialized via .toString()) — this utility is the only place that
// parses them into a display format.

/**
 * Formats a monetary value (string from the API, or number) as INR.
 * Returns '₹0' for null/undefined/unparseable input rather than throwing,
 * since dashboard fields can legitimately be null (e.g. no payments yet).
 */
export function formatCurrency(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '₹0';

  const numeric = typeof value === 'string' ? parseFloat(value) : value;
  if (Number.isNaN(numeric)) return '₹0';

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(numeric);
}