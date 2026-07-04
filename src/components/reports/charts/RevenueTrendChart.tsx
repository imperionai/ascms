// src/components/reports/charts/RevenueTrendChart.tsx
//
// Shared line chart for Financial Report's `breakdown` and Payment Report's
// `trend` -- both share an identical { label, amount, count } shape, with
// financial breakdown additionally carrying `online`/`offline` (payment
// trend does not). One component, conditionally rendering the online/
// offline split when present, per Phase 5.8 planning (section 7).
//
// Unlike the Phase 5.2 dashboard's RevenueChart, `label` here is NOT an ISO
// date string -- it's already a human-readable string produced server-side
// by report.service.ts's dateLabel/weekLabel/monthLabel/yearLabel helpers
// (e.g. "2026-07-04", "Week of 2026-01-05", "July 2026", "2026"). So there
// is no date parsing/formatting on the X axis here -- the label is rendered
// as-is, unlike RevenueChart's parseISO/format usage.
//
// Only CSS var tokens confirmed to exist in globals.css are used
// (--primary, --border, --muted-foreground) -- same convention as
// RevenueChart. No new color tokens are introduced: when the online/
// offline split is shown, the total `amount` line is intentionally omitted
// (it's a redundant sum, visible via the tooltip instead) rather than
// invented a third unconfirmed color for it.

'use client';

import { useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { cn } from '@/frontend/utils/cn';
import { formatCurrency } from '@/frontend/utils/currency';
import { Skeleton } from '@/components/shared/Skeleton';

/**
 * Structural shape accepted by this chart -- deliberately not imported from
 * @/frontend/types/report, since both FinancialBreakdownItem and
 * PaymentTrendItem satisfy this shape (the latter simply lacks online/
 * offline, which are optional here).
 */
export interface RevenueTrendPoint {
  label: string;
  amount: string;
  count: number;
  online?: string;
  offline?: string;
}

interface RevenueTrendChartProps {
  data: RevenueTrendPoint[];
  isLoading?: boolean;
  /** Shown as the chart's header. Callers pass a report-specific title
   * (e.g. "Collections by Period", "Revenue Trend"). */
  title: string;
  className?: string;
}

/** Internal shape after parsing the API's string amounts into numbers for Recharts. */
interface ChartPoint {
  label: string;
  amount: number;
  count: number;
  online?: number;
  offline?: number;
}

const CHART_COLORS = {
  primary: 'var(--primary)',
  border: 'var(--border)',
  mutedForeground: 'var(--muted-foreground)',
} as const;

export function RevenueTrendChart({
  data,
  isLoading = false,
  title,
  className,
}: RevenueTrendChartProps) {
  // Recharts needs numeric values to plot -- parsing happens only here, at
  // the chart boundary, same convention as RevenueChart.
  const chartData: ChartPoint[] = useMemo(
    () =>
      data.map((point) => ({
        label: point.label,
        amount: parseFloat(point.amount) || 0,
        count: point.count,
        online: point.online !== undefined ? parseFloat(point.online) || 0 : undefined,
        offline: point.offline !== undefined ? parseFloat(point.offline) || 0 : undefined,
      })),
    [data],
  );

  // Split is shown only when every point actually carries both fields --
  // a partially-populated split would be misleading rather than useful.
  const hasSplit = chartData.length > 0 && chartData.every(
    (point) => point.online !== undefined && point.offline !== undefined,
  );

  const isEmpty = !isLoading && chartData.length === 0;

  return (
    <div className={cn('rounded-lg border border-border bg-card p-4', className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          {title}
        </h3>
        {hasSplit && (
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: CHART_COLORS.primary }}
              />
              Online
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: CHART_COLORS.mutedForeground }}
              />
              Offline
            </span>
          </div>
        )}
      </div>

      <div className="mt-4 h-64">
        {isLoading ? (
          <Skeleton className="h-full w-full" />
        ) : isEmpty ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            No data available for this period.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
              <CartesianGrid stroke={CHART_COLORS.border} strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="label"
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
              <Tooltip content={<RevenueTrendTooltip hasSplit={hasSplit} />} />
              {hasSplit ? (
                <>
                  <Line
                    type="monotone"
                    dataKey="online"
                    stroke={CHART_COLORS.primary}
                    strokeWidth={2}
                    dot={{ r: 3, fill: CHART_COLORS.primary }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="offline"
                    stroke={CHART_COLORS.mutedForeground}
                    strokeWidth={2}
                    dot={{ r: 3, fill: CHART_COLORS.mutedForeground }}
                    activeDot={{ r: 5 }}
                  />
                </>
              ) : (
                <Line
                  type="monotone"
                  dataKey="amount"
                  stroke={CHART_COLORS.primary}
                  strokeWidth={2}
                  dot={{ r: 3, fill: CHART_COLORS.primary }}
                  activeDot={{ r: 5 }}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Custom tooltip -- styled with the same card/border tokens as RevenueChart's,
// shows label, total amount, count, and the online/offline split when present.
// ---------------------------------------------------------------------------

interface RevenueTrendTooltipProps {
  hasSplit: boolean;
  active?: boolean;
  payload?: Array<{ payload: ChartPoint }>;
}

function RevenueTrendTooltip({ hasSplit, active, payload }: RevenueTrendTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const point = payload[0].payload as ChartPoint;
  const total = hasSplit ? (point.online ?? 0) + (point.offline ?? 0) : point.amount;

  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 text-xs shadow-sm">
      <p className="font-medium text-foreground">{point.label}</p>
      <p className="mt-1 text-muted-foreground">
        {formatCurrency(total)} · {point.count} payment{point.count === 1 ? '' : 's'}
      </p>
      {hasSplit && (
        <p className="mt-1 text-muted-foreground">
          Online {formatCurrency(point.online ?? 0)} · Offline {formatCurrency(point.offline ?? 0)}
        </p>
      )}
    </div>
  );
}