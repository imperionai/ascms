// src/components/coach/performance/CoachPerformanceFilters.tsx
//
// Student dropdown (unchanged — narrows to one student's evaluations,
// ownership-checked server-side) composed alongside the shared
// AdminFilterBar (Phase 8.1 Batch 8c) for Search only. No Sport/Batch/
// Status controls — Performance has no relation to Batch/Sport at all
// (the architectural gap flagged in this batch's audit), and no status
// field exists on a performance record. AdminFilterBar is rendered
// WITHOUT its own Reset button (onReset/isFiltered omitted) — a single
// combined Reset button lives in CoachPerformancePageContent, since
// resetting here should also clear the student dropdown, which isn't
// part of AdminFilterBar's domain.

'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AdminFilterBar } from '@/components/admin/shared/AdminFilterBar';
import { useCoachStudents } from '@/hooks/useCoachStudents';

/** Sentinel for "no student filter" — Select can't carry an undefined value. */
const ALL_STUDENTS = 'ALL' as const;

interface CoachPerformanceFiltersProps {
  search: string;
  studentId: number | undefined;
  onSearchChange: (value: string) => void;
  onStudentIdChange: (studentId: number | undefined) => void;
}

export function CoachPerformanceFilters({
  search,
  studentId,
  onSearchChange,
  onStudentIdChange,
}: CoachPerformanceFiltersProps) {
  const { data, isPending: isLoadingStudents } = useCoachStudents();
  const students = data?.students ?? [];

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <AdminFilterBar
        search={search}
        onSearchChange={onSearchChange}
        searchPlaceholder="Search by name, username, phone, or student ID…"
      />

      <Select
        value={studentId !== undefined ? String(studentId) : ALL_STUDENTS}
        onValueChange={(value) =>
          onStudentIdChange(value && value !== ALL_STUDENTS ? Number(value) : undefined)
        }
        disabled={isLoadingStudents}
      >
        <SelectTrigger className="sm:w-56" aria-label="Filter by student">
          <SelectValue placeholder="All students" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_STUDENTS}>All students</SelectItem>
          {students.map((student) => (
            <SelectItem key={student.id} value={String(student.id)}>
              {student.fullName}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}