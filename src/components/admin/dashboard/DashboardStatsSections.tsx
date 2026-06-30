// src/components/admin/dashboard/DashboardStatsSections.tsx
//
// All seven dashboard stat sections in one file (Students, Coaches,
// Sports, Batches, Fees, Payments, Receipts). Kept together deliberately —
// each section is a thin wrapper around DashboardSection + StatCard with
// no independent logic, so splitting into seven files now would just be
// boilerplate. Extract individually later if a section grows real logic.
//
// Data ownership: this component does NOT call useDashboardStats() itself.
// DashboardPageContent is the single owner of that hook and passes data +
// isLoading down as props — centralizes loading/error/retry handling at
// the page level instead of duplicating the query subscription here.
//
// Page-level error/retry handling still lives in DashboardPageContent,
// not here. This component only distinguishes loading vs. loaded.

import { DashboardSection } from './DashboardSection';
import { StatCard } from './StatCard';
import { CurrencyValue } from './CurrencyValue';
import { DashboardSectionSkeleton } from './skeletons/DashboardSectionSkeleton';
import type { DashboardStats } from '@/frontend/types/dashboard';

interface DashboardStatsSectionsProps {
  /** Full dashboard snapshot. Undefined while the parent query is pending or has not yet resolved. */
  data?: DashboardStats;
  isLoading: boolean;
}

export function DashboardStatsSections({ data, isLoading }: DashboardStatsSectionsProps) {
  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        <DashboardSectionSkeleton count={5} />
        <DashboardSectionSkeleton count={3} />
        <DashboardSectionSkeleton count={2} />
        <DashboardSectionSkeleton count={3} />
        <DashboardSectionSkeleton count={4} />
        <DashboardSectionSkeleton count={4} />
        <DashboardSectionSkeleton count={4} />
      </div>
    );
  }

  const { students, coaches, sports, batches, fees, payments, receipts } = data;

  return (
    <div className="space-y-6">
      {/* ── Students ──────────────────────────────────────────────────── */}
      <DashboardSection title="Students">
        <StatCard label="Total Students" value={students.total} />
        <StatCard label="Active" value={students.active} />
        <StatCard label="Inactive" value={students.inactive} />
        <StatCard label="Suspended" value={students.suspended} />
        <StatCard label="New (Last 30 Days)" value={students.newLast30Days} />
      </DashboardSection>

      {/* ── Coaches ───────────────────────────────────────────────────── */}
      <DashboardSection title="Coaches">
        <StatCard label="Total Coaches" value={coaches.total} />
        <StatCard label="Active" value={coaches.active} />
        <StatCard label="Inactive" value={coaches.inactive} />
      </DashboardSection>

      {/* ── Sports ────────────────────────────────────────────────────── */}
      <DashboardSection title="Sports">
        <StatCard label="Total Sports" value={sports.total} />
        <StatCard label="Active" value={sports.active} />
      </DashboardSection>

      {/* ── Batches ───────────────────────────────────────────────────── */}
      <DashboardSection title="Batches">
        <StatCard label="Total Batches" value={batches.total} />
        <StatCard label="Active" value={batches.active} />
        <StatCard label="Inactive" value={batches.inactive} />
      </DashboardSection>

      {/* ── Fees ──────────────────────────────────────────────────────── */}
      <DashboardSection title="Fees">
        <StatCard
          label="Pending"
          value={<CurrencyValue amount={fees.totalPending} />}
        />
        <StatCard
          label="Overdue"
          value={<CurrencyValue amount={fees.totalOverdue} />}
        />
        <StatCard
          label="Collected This Month"
          value={<CurrencyValue amount={fees.totalCollectedThisMonth} />}
        />
        <StatCard
          label="Collected All Time"
          value={<CurrencyValue amount={fees.totalCollectedAllTime} />}
        />
      </DashboardSection>

      {/* ── Payments ──────────────────────────────────────────────────── */}
      {/* One metric per card, matching every other section. */}
      <DashboardSection title="Payments">
        <StatCard
          label="Online Amount"
          value={<CurrencyValue amount={payments.totalOnline} />}
        />
        <StatCard
          label="Offline Amount"
          value={<CurrencyValue amount={payments.totalOffline} />}
        />
        <StatCard label="Online Transactions" value={payments.countOnline} />
        <StatCard label="Offline Transactions" value={payments.countOffline} />
      </DashboardSection>

      {/* ── Receipts ──────────────────────────────────────────────────── */}
      <DashboardSection title="Receipts">
        <StatCard label="Total Receipts" value={receipts.total} />
        <StatCard label="PDF Generated" value={receipts.pdfGenerated} />
        <StatCard label="WhatsApp Sent" value={receipts.whatsappSent} />
        <StatCard label="WhatsApp Pending" value={receipts.whatsappPending} />
      </DashboardSection>
    </div>
  );
}