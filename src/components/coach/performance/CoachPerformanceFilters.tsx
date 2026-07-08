// src/components/coach/performance/CoachPerformanceFilters.tsx
//
// Student filter for the coach's own performance history. Single Select,
// no debounce -- same reasoning as StudentsFilters' status Select
// (discrete choice, propagates immediately), unlike its search Input
// (which debounces because it's freeform text). There is no freeform
// search here at all, since narrowing by student is the only filter this
// endpoint supports (per listPerformanceSchema).
//
// Options are populated from useCoachStudents() -- the same small,
// already-cached list RecordPerformanceAction uses for its student
// picker, not a new fetch.

'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCoachStudents } from '@/hooks/useCoachStudents';

/** Sentinel for "no student filter" — Select can't carry an undefined value. */
const ALL_STUDENTS = 'ALL' as const;

interface CoachPerformanceFiltersProps {
  studentId: number | undefined;
  onStudentIdChange: (studentId: number | undefined) => void;
}

export function CoachPerformanceFilters({
  studentId,
  onStudentIdChange,
}: CoachPerformanceFiltersProps) {
  const { data, isPending: isLoadingStudents } = useCoachStudents();
  const students = data?.students ?? [];

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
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