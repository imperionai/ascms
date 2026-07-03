// src/components/admin/payments/PaymentsFilters.tsx
//
// Method + status + student filter bar above the payments table.
// listPaymentsSchema also supports a feeRecordId filter, but no UI
// control is provided for it here — there's no natural free-text/select
// input for an arbitrary fee record ID in a general filter bar, and
// nothing in this phase drills down from a Fee row into its payments
// (5.7A has no fee detail page). Omitted deliberately, not missed.
//
// Student filtering reuses the exact same useStudents pattern as
// FeesFilters (page: 1, limit: 100, resolved via a Select).
//
// No year/month fields here, unlike FeesFilters — listPaymentsSchema has
// no such params; a payment's period is only visible via its nested
// feeRecord, not filterable directly.

'use client';

import { useStudents } from '@/hooks/useStudents';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { PaymentMethod, PaymentStatus } from '@/frontend/types/payment';

const STUDENT_OPTIONS_LIMIT = 100;

/** Sentinels for "no filter" — Select can't carry an undefined value. */
const ALL_METHODS = 'ALL' as const;
const ALL_STATUSES = 'ALL' as const;
const ALL_STUDENTS = 'ALL' as const;

interface PaymentsFiltersProps {
  method: PaymentMethod | undefined;
  status: PaymentStatus | undefined;
  studentId: number | undefined;
  onMethodChange: (method: PaymentMethod | undefined) => void;
  onStatusChange: (status: PaymentStatus | undefined) => void;
  onStudentChange: (studentId: number | undefined) => void;
}

export function PaymentsFilters({
  method,
  status,
  studentId,
  onMethodChange,
  onStatusChange,
  onStudentChange,
}: PaymentsFiltersProps) {
  const { data: studentsData, isPending: isLoadingStudents } = useStudents({
    page: 1,
    limit: STUDENT_OPTIONS_LIMIT,
  });
  const studentOptions = studentsData?.students ?? [];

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
        value={method ?? ALL_METHODS}
        onValueChange={(value) =>
          onMethodChange(value && value !== ALL_METHODS ? (value as PaymentMethod) : undefined)
        }
      >
        <SelectTrigger className="sm:w-36" aria-label="Filter by method">
          <SelectValue placeholder="All methods" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_METHODS}>All methods</SelectItem>
          <SelectItem value="ONLINE">Online</SelectItem>
          <SelectItem value="OFFLINE">Offline</SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={status ?? ALL_STATUSES}
        onValueChange={(value) =>
          onStatusChange(value && value !== ALL_STATUSES ? (value as PaymentStatus) : undefined)
        }
      >
        <SelectTrigger className="sm:w-40" aria-label="Filter by status">
          <SelectValue placeholder="All statuses" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_STATUSES}>All statuses</SelectItem>
          <SelectItem value="PENDING">Pending</SelectItem>
          <SelectItem value="COMPLETED">Completed</SelectItem>
          <SelectItem value="FAILED">Failed</SelectItem>
          <SelectItem value="REFUNDED">Refunded</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}