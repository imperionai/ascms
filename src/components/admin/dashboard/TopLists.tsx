// src/components/admin/dashboard/TopLists.tsx
//
// The four top-list widgets (Top Sports, Top Coaches, Top Batches by
// Occupancy, Top Students by Pending Dues), kept in one file for the
// same reason as DashboardStatsSections.tsx: each is a thin wrapper
// around TopListCard + TopListRow with no independent logic. Split
// individually later if one of them grows real behavior.
//
// TopListsSection composes all four into a DashboardSection, ready to be
// dropped into the dashboard page in Batch 6 — not assembled there yet.

'use client';

import { TopListCard } from './TopListCard';
import { TopListRow } from './TopListRow';
import { OccupancyBar } from './OccupancyBar';
import { CurrencyValue } from './CurrencyValue';
import { DashboardSection } from './DashboardSection';
import type {
  TopSport,
  TopCoach,
  TopBatchOccupancy,
  TopStudentDue,
} from '@/frontend/types/dashboard';

// ---------------------------------------------------------------------------
// Top Sports by Students  →  DashboardStats.topLists.topSportsByStudents
// ---------------------------------------------------------------------------

interface TopSportsListProps {
  data: TopSport[];
  isLoading?: boolean;
}

export function TopSportsList({ data, isLoading = false }: TopSportsListProps) {
  return (
    <TopListCard
      title="Top Sports by Students"
      isLoading={isLoading}
      isEmpty={!isLoading && data.length === 0}
      emptyMessage="No active sports with enrolled students yet."
    >
      {data.map((sport, index) => (
        <TopListRow
          key={sport.id}
          rank={index + 1}
          label={sport.name}
          value={sport.studentCount}
          valueSubLabel={sport.studentCount === 1 ? 'student' : 'students'}
        />
      ))}
    </TopListCard>
  );
}

// ---------------------------------------------------------------------------
// Top Coaches by Students  →  DashboardStats.topLists.topCoachesByStudents
// ---------------------------------------------------------------------------

interface TopCoachesListProps {
  data: TopCoach[];
  isLoading?: boolean;
}

export function TopCoachesList({ data, isLoading = false }: TopCoachesListProps) {
  return (
    <TopListCard
      title="Top Coaches by Students"
      isLoading={isLoading}
      isEmpty={!isLoading && data.length === 0}
      emptyMessage="No active coaches with assigned students yet."
    >
      {data.map((coach, index) => (
        <TopListRow
          key={coach.id}
          rank={index + 1}
          label={coach.fullName}
          value={coach.studentCount}
          valueSubLabel={coach.studentCount === 1 ? 'student' : 'students'}
        />
      ))}
    </TopListCard>
  );
}

// ---------------------------------------------------------------------------
// Top Batches by Occupancy  →  DashboardStats.topLists.topBatchesByOccupancy
// Uses OccupancyBar instead of a simple value, per spec.
// ---------------------------------------------------------------------------

interface TopBatchesByOccupancyListProps {
  data: TopBatchOccupancy[];
  isLoading?: boolean;
}

export function TopBatchesByOccupancyList({
  data,
  isLoading = false,
}: TopBatchesByOccupancyListProps) {
  return (
    <TopListCard
      title="Top Batches by Occupancy"
      isLoading={isLoading}
      isEmpty={!isLoading && data.length === 0}
      emptyMessage="No active batches with capacity set yet."
    >
      {data.map((batch, index) => (
        <TopListRow key={batch.id} rank={index + 1} label={batch.name} subLabel={batch.sport}>
          <OccupancyBar
            current={batch.currentCount}
            max={batch.maxCapacity}
            occupancy={batch.occupancy}
          />
        </TopListRow>
      ))}
    </TopListCard>
  );
}

// ---------------------------------------------------------------------------
// Top Students by Pending Dues  →  DashboardStats.topLists.topStudentsByPendingDues
// Shows: name, username, pending amount, pending count — per spec.
// ---------------------------------------------------------------------------

interface TopStudentsByPendingDuesListProps {
  data: TopStudentDue[];
  isLoading?: boolean;
}

export function TopStudentsByPendingDuesList({
  data,
  isLoading = false,
}: TopStudentsByPendingDuesListProps) {
  return (
    <TopListCard
      title="Top Students by Pending Dues"
      isLoading={isLoading}
      isEmpty={!isLoading && data.length === 0}
      emptyMessage="No students with pending dues right now."
    >
      {data.map((student, index) => (
        <TopListRow
          key={student.id}
          rank={index + 1}
          label={student.fullName}
          subLabel={`Username: ${student.username}`}
          value={<CurrencyValue amount={student.totalDue} />}
          valueSubLabel={`${student.pendingCount} pending`}
        />
      ))}
    </TopListCard>
  );
}

// ---------------------------------------------------------------------------
// TopListsSection — wraps all four widgets in a DashboardSection with a
// wider 2-column grid (via gridClassName) instead of the default 4-column
// stat grid. Exported for Batch 6 to place on the dashboard page; not
// assembled into the page here.
// ---------------------------------------------------------------------------

interface TopListsSectionProps {
  topSportsByStudents: TopSport[];
  topCoachesByStudents: TopCoach[];
  topBatchesByOccupancy: TopBatchOccupancy[];
  topStudentsByPendingDues: TopStudentDue[];
  isLoading?: boolean;
}

export function TopListsSection({
  topSportsByStudents,
  topCoachesByStudents,
  topBatchesByOccupancy,
  topStudentsByPendingDues,
  isLoading = false,
}: TopListsSectionProps) {
  return (
    <DashboardSection title="Top Lists" gridClassName="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <TopSportsList data={topSportsByStudents} isLoading={isLoading} />
      <TopCoachesList data={topCoachesByStudents} isLoading={isLoading} />
      <TopBatchesByOccupancyList data={topBatchesByOccupancy} isLoading={isLoading} />
      <TopStudentsByPendingDuesList data={topStudentsByPendingDues} isLoading={isLoading} />
    </DashboardSection>
  );
}