// src/components/admin/payments/RecordOfflinePaymentAction.tsx
//
// Self-contained trigger + form dialog + mutation for recording a manual
// offline payment. Architecture mirrors GenerateFeesAction exactly:
// controlled form state, a validate() function, field-level + form-level
// errors, isSubmitting via mutation.isPending, DialogTrigger styled
// directly with buttonVariants(), DialogClose using the render prop.
//
// Page-level action only — no row action exists for this (see
// PaymentsTable's file comment). No Razorpay, no online payment UI —
// offlinePaymentService is the only mutation this wires to.
//
// Two dependent Selects: student (via useStudents, same pattern as
// PaymentsFilters/FeesFilters) → fee record (via useFees, scoped to that
// student and filtered to PENDING/OVERDUE only — PAID/WAIVED records are
// rejected server-side per offlinePaymentService's guards, so they're
// never offered as options). Amount is NOT a free-text field: it's
// derived from the selected fee record and displayed read-only, since
// offlinePaymentSchema requires amount to match the fee record's amount
// exactly — removing the chance of a client-side amount typo causing a
// predictable 400.

'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Banknote } from 'lucide-react';
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { cn } from '@/frontend/utils/cn';
import { useStudents } from '@/hooks/useStudents';
import { useFees } from '@/hooks/useFees';
import { useRecordOfflinePayment } from '@/hooks/useRecordOfflinePayment';
import { parseApiError } from '@/frontend/utils/errors';
import type { FeeStatus } from '@/frontend/types/fee';
import type { OfflinePaymentInput } from '@/frontend/types/payment';

const STUDENT_OPTIONS_LIMIT = 100;
const FEE_OPTIONS_LIMIT = 100;
const MAX_NOTES_LENGTH = 500;

// Mirrors offlinePaymentService's guards — PAID (409) and WAIVED (400)
// records are rejected server-side, so they're never offered here.
const PAYABLE_STATUSES: ReadonlySet<FeeStatus> = new Set(['PENDING', 'OVERDUE']);

interface FieldErrors {
  studentId?: string;
  feeRecordId?: string;
  notes?: string;
}

export function RecordOfflinePaymentAction() {
  const [open, setOpen] = useState(false);
  const [studentId, setStudentId] = useState<number | undefined>(undefined);
  const [feeRecordId, setFeeRecordId] = useState<number | undefined>(undefined);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const mutation = useRecordOfflinePayment();

  const { data: studentsData, isPending: isLoadingStudents } = useStudents({
    page: 1,
    limit: STUDENT_OPTIONS_LIMIT,
  });
  const studentOptions = studentsData?.students ?? [];

  // See file header note: useFees has no `enabled` flag, so this fires
  // even before a student is picked (studentId undefined fetches an
  // unfiltered page). The result is simply unused until studentId is set.
  const { data: feesData, isPending: isLoadingFees } = useFees({
    page: 1,
    limit: FEE_OPTIONS_LIMIT,
    studentId,
  });
  const feeOptions = (feesData?.fees ?? []).filter((fee) => PAYABLE_STATUSES.has(fee.status));
  const selectedFee = feeOptions.find((fee) => fee.id === feeRecordId);

  // Changing the student invalidates any previously-selected fee record
  // from the old student's list.
  useEffect(() => {
    setFeeRecordId(undefined);
  }, [studentId]);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setStudentId(undefined);
      setFeeRecordId(undefined);
      setNotes('');
      setErrors({});
      setFormError(null);
    }
  }

  function validate(): FieldErrors {
    const fieldErrors: FieldErrors = {};

    if (!studentId) {
      fieldErrors.studentId = 'Select a student.';
    }
    if (!feeRecordId) {
      fieldErrors.feeRecordId = 'Select a fee record.';
    }
    if (notes.length > MAX_NOTES_LENGTH) {
      fieldErrors.notes = `Notes must be ${MAX_NOTES_LENGTH} characters or fewer`;
    }

    return fieldErrors;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const fieldErrors = validate();
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      return;
    }

    // selectedFee is guaranteed defined here — validate() already
    // confirmed feeRecordId is set, and feeRecordId only ever comes from
    // an id present in feeOptions.
    const input: OfflinePaymentInput = {
      feeRecordId: feeRecordId!,
      amount: Number(selectedFee!.amount),
      notes: notes.trim() ? notes.trim() : undefined,
    };

    mutation.mutate(input, {
      onSuccess: () => {
        toast.success('Offline payment recorded.');
        setOpen(false);
      },
      onError: (err) => {
        setFormError(parseApiError(err).message);
      },
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger type="button" className={cn(buttonVariants({ variant: 'default', size: 'sm' }))}>
        <Banknote /> Record Offline Payment
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record Offline Payment</DialogTitle>
          <DialogDescription>
            Marks a fee record as paid outside the online payment flow. The amount is set to the
            fee record&apos;s exact amount and cannot be edited.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && (
            <Alert variant="destructive" role="alert" aria-live="assertive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="offline-payment-student">Student</Label>
            <Select
              value={studentId !== undefined ? String(studentId) : ''}
              onValueChange={(value) => {
                setStudentId(value ? Number(value) : undefined);
                if (errors.studentId) setErrors((prev) => ({ ...prev, studentId: undefined }));
                if (formError) setFormError(null);
              }}
              disabled={isLoadingStudents || mutation.isPending}
            >
              <SelectTrigger
                id="offline-payment-student"
                aria-invalid={!!errors.studentId}
                aria-describedby={errors.studentId ? 'offline-payment-student-error' : undefined}
              >
                <SelectValue placeholder={isLoadingStudents ? 'Loading students…' : 'Select a student'} />
              </SelectTrigger>
              <SelectContent>
                {studentOptions.map((student) => (
                  <SelectItem key={student.id} value={String(student.id)}>
                    {student.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.studentId && (
              <p id="offline-payment-student-error" role="alert" className="text-xs text-destructive">
                {errors.studentId}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="offline-payment-fee">Fee Record</Label>
            <Select
              value={feeRecordId !== undefined ? String(feeRecordId) : ''}
              onValueChange={(value) => {
                setFeeRecordId(value ? Number(value) : undefined);
                if (errors.feeRecordId) setErrors((prev) => ({ ...prev, feeRecordId: undefined }));
                if (formError) setFormError(null);
              }}
              disabled={!studentId || isLoadingFees || mutation.isPending}
            >
              <SelectTrigger
                id="offline-payment-fee"
                aria-invalid={!!errors.feeRecordId}
                aria-describedby={errors.feeRecordId ? 'offline-payment-fee-error' : undefined}
              >
                <SelectValue
                  placeholder={
                    !studentId
                      ? 'Select a student first'
                      : isLoadingFees
                        ? 'Loading fee records…'
                        : feeOptions.length === 0
                          ? 'No payable fee records'
                          : 'Select a fee record'
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {feeOptions.map((fee) => (
                  <SelectItem key={fee.id} value={String(fee.id)}>
                    {new Date(fee.year, fee.month - 1, 1).toLocaleString('en-IN', {
                      month: 'long',
                      year: 'numeric',
                    })}{' '}
                    — ₹{fee.amount}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.feeRecordId && (
              <p id="offline-payment-fee-error" role="alert" className="text-xs text-destructive">
                {errors.feeRecordId}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="offline-payment-amount">Amount</Label>
            <Input
              id="offline-payment-amount"
              type="text"
              value={selectedFee ? `₹${selectedFee.amount}` : ''}
              placeholder="Select a fee record"
              disabled
              readOnly
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="offline-payment-notes">Notes (optional)</Label>
            <Input
              id="offline-payment-notes"
              name="notes"
              type="text"
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                if (errors.notes) setErrors((prev) => ({ ...prev, notes: undefined }));
                if (formError) setFormError(null);
              }}
              disabled={mutation.isPending}
              aria-invalid={!!errors.notes}
              aria-describedby={errors.notes ? 'offline-payment-notes-error' : undefined}
            />
            {errors.notes && (
              <p id="offline-payment-notes-error" role="alert" className="text-xs text-destructive">
                {errors.notes}
              </p>
            )}
          </div>

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Recording…' : 'Record Payment'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}