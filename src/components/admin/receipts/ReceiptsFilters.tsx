// src/components/admin/receipts/ReceiptsFilters.tsx
//
// Student + month + year filter bar above the receipts table. Mirrors
// FeesFilters' student-Select and debounced-year-Input patterns exactly;
// no status filter — listReceiptsSchema has no such param (Receipt has
// no status field to filter on).
//
// Student filtering reuses the exact same useStudents pattern as
// FeesFilters/PaymentsFilters (page: 1, limit: 100, resolved via a
// Select).

'use client';

import { useEffect, useRef, useState } from 'react';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useStudents } from '@/hooks/useStudents';

const DEBOUNCE_MS = 300;
const STUDENT_OPTIONS_LIMIT = 100;
const MIN_YEAR = 2024;

/** Sentinels for "no filter" — Select can't carry an undefined value. */
const ALL_MONTHS = 'ALL' as const;
const ALL_STUDENTS = 'ALL' as const;

const MONTHS: { value: number; label: string }[] = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

interface ReceiptsFiltersProps {
  month: number | undefined;
  year: number | undefined;
  studentId: number | undefined;
  onMonthChange: (month: number | undefined) => void;
  onYearChange: (year: number | undefined) => void;
  onStudentChange: (studentId: number | undefined) => void;
}

export function ReceiptsFilters({
  month,
  year,
  studentId,
  onMonthChange,
  onYearChange,
  onStudentChange,
}: ReceiptsFiltersProps) {
  const [yearInput, setYearInput] = useState(year !== undefined ? String(year) : '');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { data: studentsData, isPending: isLoadingStudents } = useStudents({
    page: 1,
    limit: STUDENT_OPTIONS_LIMIT,
  });
  const studentOptions = studentsData?.students ?? [];

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const trimmed = yearInput.trim();
      if (!trimmed) {
        onYearChange(undefined);
        return;
      }
      const parsed = Number(trimmed);
      if (/^\d{4}$/.test(trimmed) && parsed >= MIN_YEAR) {
        onYearChange(parsed);
      }
      // Invalid/partial input is left as-is in the input box but does
      // not update the filter — no error surfaced, since this is a
      // filter bar, not a submitted form.
    }, DEBOUNCE_MS);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yearInput]);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <Select
        value={studentId !== undefined ? String(studentId) : ALL_STUDENTS}
        onValueChange={(value) =>
          onStudentChange(value && value !== ALL_STUDENTS ? Number(value) : undefined)
        }
        disabled={isLoadingStudents}
      >
        <SelectTrigger className="sm:w-48" aria-label="Filter by student">
          <SelectValue placeholder={isLoadingStudents ? 'Loading students…' : 'All students'} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_STUDENTS}>All students</SelectItem>
          {studentOptions.map((student) => (
            <SelectItem key={student.id} value={String(student.id)}>
              {student.fullName}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={month !== undefined ? String(month) : ALL_MONTHS}
        onValueChange={(value) =>
          onMonthChange(value && value !== ALL_MONTHS ? Number(value) : undefined)
        }
      >
        <SelectTrigger className="sm:w-40" aria-label="Filter by month">
          <SelectValue placeholder="All months" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_MONTHS}>All months</SelectItem>
          {MONTHS.map((m) => (
            <SelectItem key={m.value} value={String(m.value)}>
              {m.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Input
        placeholder="Year"
        value={yearInput}
        onChange={(e) => setYearInput(e.target.value)}
        inputMode="numeric"
        className="sm:w-24"
        aria-label="Filter by year"
      />
    </div>
  );
}