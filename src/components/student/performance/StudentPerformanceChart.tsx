// src/components/student/performance/StudentPerformanceChart.tsx
//
// Line chart showing the trend of all four rating metrics (punctuality,
// technique, fitness, discipline) across evaluation dates, so a student
// can see improvement (or decline) over time at a glance.
//
// Deliberately fetches its own larger batch (up to 100 records) via
// useMyPerformance, independent of the table's paginated view -- the
// table only shows 20 records per page, but the trend should reflect the
// student's full evaluation history regardless of which page the table
// is currently showing.

'use client';

import { format, parseISO } from 'date-fns';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { useMyPerformance } from '@/hooks/useMyPerformance';

const CHART_FETCH_LIMIT = 100;

export function StudentPerformanceChart() {
  const { data, isPending, isError } = useMyPerformance({
    page: 1,
    limit: CHART_FETCH_LIMIT,
  });

  // Silently hide the chart on error or while the page's own table fetch
  // is still the primary loading state -- this is a supplementary visual,
  // not critical path.
  if (isError) {
    return null;
  }

  const performances = data?.performances ?? [];

  if (!isPending && performances.length < 1) {
    // A trend line needs at least 2 points to show anything meaningful.
    return null;
  }

  // Chart reads left-to-right as oldest-to-newest, opposite of the
  // table's most-recent-first ordering -- reverse a shallow copy.
  const chartData = [...performances]
    .reverse()
    .map((p) => ({
      date: format(parseISO(p.evaluationDate), 'MMM d'),
      Punctuality: p.punctuality,
      Technique: p.technique,
      Fitness: p.fitness,
      Discipline: p.discipline,
    }));

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <h3 className="mb-4 text-sm font-semibold text-foreground">
        Performance Trend
      </h3>
      {isPending ? (
        <div className="h-72 animate-pulse rounded-md bg-muted" />
      ) : (
        <ResponsiveContainer width="100%" height={288}>
          <LineChart data={chartData} margin={{ top: 4, right: 16, left: -16, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 12 }}
              className="fill-muted-foreground"
            />
            <YAxis
              domain={[0, 5]}
              allowDecimals={false}
              tick={{ fontSize: 12 }}
              className="fill-muted-foreground"
            />
            <Tooltip
              contentStyle={{
                fontSize: '0.8rem',
                borderRadius: '0.5rem',
                border: '1px solid hsl(var(--border))',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '0.8rem' }} />
            <Line type="monotone" dataKey="Punctuality" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="Technique" stroke="#0ea5e9" strokeWidth={2} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="Fitness" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="Discipline" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}