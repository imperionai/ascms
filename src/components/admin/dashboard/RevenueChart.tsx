// src/components/admin/dashboard/RevenueChart.tsx
//
// Revenue line chart with a client-side 7-day / 30-day toggle. Both
// datasets arrive pre-fetched in DashboardStats (revenueLast7Days,
// revenueLast30Days) — switching ranges only changes which array is
// rendered, it never triggers a new request.

'use client';

import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { format, parseISO } from 'date-fns';
import { cn } from '@/frontend/utils/cn';
import { formatCurrency } from '@/frontend/utils/currency';
import { Skeleton } from '@/components/shared/Skeleton';
import type { RevenueDataPoint } from '@/frontend/types/dashboard';

interface RevenueChartProps {
  /** revenueLast7Days from DashboardStats — used when the toggle is on "7d". */
  revenueLast7Days: RevenueDataPoint[];
  /** revenueLast30Days from DashboardStats — used when the toggle is on "30d". */
  revenueLast30Days: RevenueDataPoint[];
  /** True while the parent dashboard query is still pending. Shows a skeleton in place of the chart. */
  isLoading?: boolean;
  className?: string;
}

type RangeOption = '7d' | '30d';

/** Internal shape after parsing the API's string amounts into numbers for Recharts. */
interface ChartPoint {
  date: string;
  amount: number;
  count: number;
}

const RANGE_LABELS: Record<RangeOption, string> = {
  '7d': 'Last 7 Days',
  '30d': 'Last 30 Days',
};

// Centralized chart color tokens — all reference real CSS custom properties
// defined in globals.css (--primary, --border, --muted-foreground). Recharts'
// SVG primitives don't accept Tailwind utility classes for stroke/fill, so
// these are passed as raw CSS var() strings instead. Defined once here so no
// 'var(--...)' literal is repeated across the chart's JSX.
const CHART_COLORS = {
  primary: 'var(--primary)',
  border: 'var(--border)',
  mutedForeground: 'var(--muted-foreground)',
} as const;

export function RevenueChart({
  revenueLast7Days,
  revenueLast30Days,
  isLoading = false,
  className,
}: RevenueChartProps) {
  const [range, setRange] = useState<RangeOption>('7d');

  const rawData = range === '7d' ? revenueLast7Days : revenueLast30Days;

  // Recharts needs numeric values to plot — parsing happens only here,
  // at the chart boundary. DashboardStats itself still carries strings.
  const chartData: ChartPoint[] = useMemo(
    () =>
      rawData.map((point) => ({
        date: point.date,
        amount: parseFloat(point.amount) || 0,
        count: point.count,
      })),
    [rawData],
  );

  const isEmpty = !isLoading && chartData.length === 0;

  return (
    <div className={cn('rounded-lg border border-border bg-card p-4', className)}>
      {/* Header: title + range toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Revenue
        </h3>
        <div
          className="flex rounded-md border border-border p-0.5"
          role="group"
          aria-label="Revenue period"
        >
          {(Object.keys(RANGE_LABELS) as RangeOption[]).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setRange(option)}
              disabled={isLoading}
              aria-pressed={range === option}
              className={cn(
                'rounded px-3 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                range === option
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
              )}
            >
              {RANGE_LABELS[option]}
            </button>
          ))}
        </div>
      </div>

      {/* Chart / loading / empty */}
      <div className="mt-4 h-64">
        {isLoading ? (
          <Skeleton className="h-full w-full" />
        ) : isEmpty ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            No revenue recorded in this period.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
              <CartesianGrid stroke={CHART_COLORS.border} strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={(value: string) => format(parseISO(value), 'MMM d')}
                tick={{ fill: CHART_COLORS.mutedForeground, fontSize: 12 }}
                axisLine={{ stroke: CHART_COLORS.border }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(value: number) => formatCurrency(value)}
                tick={{ fill: CHART_COLORS.mutedForeground, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={72}
              />
              <Tooltip content={<RevenueTooltip />} />
              <Line
                type="monotone"
                dataKey="amount"
                stroke={CHART_COLORS.primary}
                strokeWidth={2}
                dot={{ r: 3, fill: CHART_COLORS.primary }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Custom tooltip — styled with the same card/border tokens as the rest of
// the dashboard rather than Recharts' default white box, and shows both
// the formatted amount and the payment count behind it.
// ---------------------------------------------------------------------------

// Local, minimal props shape for the custom tooltip — deliberately not
// importing recharts' own TooltipProps generic, since its exact shape
// has changed across recharts major versions and isn't worth coupling to.
// Only the three fields actually used here are declared.
interface RevenueTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{ payload: ChartPoint }>;
}

function RevenueTooltip({ active, payload, label }: RevenueTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const point = payload[0].payload as ChartPoint;

  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 text-xs shadow-sm">
      <p className="font-medium text-foreground">
        {format(parseISO(label ?? ''), 'MMM d, yyyy')}
      </p>
      <p className="mt-1 text-muted-foreground">
        {formatCurrency(point.amount)} · {point.count} payment{point.count === 1 ? '' : 's'}
      </p>
    </div>
  );
}