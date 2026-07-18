// src/components/admin/payments/RecordOfflinePaymentAction.tsx
//
// Self-contained trigger + form dialog + mutation for recording a manual
// offline payment. Architecture mirrors GenerateFeesAction: controlled
// form state, a validate() function, field-level + form-level errors,
// isSubmitting via mutation.isPending, DialogTrigger styled directly with
// buttonVariants(), DialogClose using the render prop.
//
// Page-level action only — no row action exists for this (see
// PaymentsTable's file comment). No Razorpay, no online payment UI —
// offlinePaymentService is the only mutation this wires to.
//
// Phase 8.1 (partial payments): Amount is now an EDITABLE field, not a
// read-only field forced to the fee's exact amount. It defaults to the
// selected fee's current remaining balance and can be lowered for a
// partial collection — validated client-side to be > 0 and <= remaining
// balance. A live preview shows what will remain after this payment.
// PARTIAL fees are now included as payable options (they still have a
// balance owed), alongside PENDING/OVERDUE.
//
// Two dependent Selects: student (via useStudents) → fee record (via
// useFees, scoped to that student and filtered to PENDING/OVERDUE/
// PARTIAL only — PAID/WAIVED records are rejected server-side per
// offlinePaymentService's guards, so they're never offered as options).

'use client';

import { useState } from 'react';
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
// PARTIAL is payable — a partially-paid fee still has a remaining
// balance to collect.
const PAYABLE_STATUSES: ReadonlySet<FeeStatus> = new Set(['PENDING', 'OVERDUE', 'PARTIAL']);

interface FieldErrors {
  studentId?: string;
  feeRecordId?: string;
  amount?: string;
  notes?: string;
}

export function RecordOfflinePaymentAction() {
  const [open, setOpen] = useState(false);
  const [studentId, setStudentId] = useState<number | undefined>(undefined);
  const [feeRecordId, setFeeRecordId] = useState<number | undefined>(undefined);
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const mutation = useRecordOfflinePayment();

  const { data: studentsData, isPending: isLoadingStudents } = useStudents({
    page: 1,
    limit: STUDENT_OPTIONS_LIMIT,
  });
  const studentOptions = studentsData?.students ?? [];

  const { data: feesData, isPending: isLoadingFees } = useFees({
    page: 1,
    limit: FEE_OPTIONS_LIMIT,
    studentId,
  });
  const feeOptions = (feesData?.fees ?? []).filter((fee) => PAYABLE_STATUSES.has(fee.status));
  const selectedFee = feeOptions.find((fee) => fee.id === feeRecordId);

  // Changing the student invalidates any previously-selected fee record
  // from the old student's list. Computed during render (not an effect) —
  // React's recommended pattern for "reset state when a related value
  // changes": compare against the last-seen studentId and update
  // synchronously in the same render, avoiding an extra commit+effect
  // render pass for what is pure state derivation.
  const [prevStudentId, setPrevStudentId] = useState(studentId);
  if (studentId !== prevStudentId) {
    setPrevStudentId(studentId);
    setFeeRecordId(undefined);
  }

  // Default the amount to the fee's current remaining balance whenever a
  // new fee record is selected — the admin can still edit it down for a
  // partial collection. Computed during render (not an effect), same
  // pattern as the studentId->feeRecordId reset above: compare against
  // the last-seen feeRecordId and update both amount and the amount
  // field-error synchronously in the same render, keeping them coupled
  // exactly as before rather than splitting them across separate checks.
  const [prevFeeRecordId, setPrevFeeRecordId] = useState(feeRecordId);
  if (feeRecordId !== prevFeeRecordId) {
    setPrevFeeRecordId(feeRecordId);
    setAmount(selectedFee ? selectedFee.remainingBalance : '');
    if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
  }

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setStudentId(undefined);
      setFeeRecordId(undefined);
      setAmount('');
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

    if (selectedFee) {
      const trimmed = amount.trim();
      const parsed = Number(trimmed);
      const remaining = Number(selectedFee.remainingBalance);

      if (!trimmed) {
        fieldErrors.amount = 'Enter an amount.';
      } else if (Number.isNaN(parsed) || parsed <= 0) {
        fieldErrors.amount = 'Amount must be greater than zero.';
      } else if (parsed > remaining) {
        fieldErrors.amount = `Amount cannot exceed the remaining balance of ₹${selectedFee.remainingBalance}.`;
      }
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
      amount: Number(amount.trim()),
      notes: notes.trim() ? notes.trim() : undefined,
    };

    mutation.mutate(input, {
      onSuccess: (result) => {
        const remaining = Number(result.feeRecord.remainingBalance);
        toast.success(
          remaining > 0
            ? `Payment recorded. ₹${result.feeRecord.remainingBalance} still due.`
            : 'Payment recorded in full.',
        );
        setOpen(false);
      },
      onError: (err) => {
        setFormError(parseApiError(err).message);
      },
    });
  }

  const remainingPreview =
    selectedFee && amount.trim() && !Number.isNaN(Number(amount.trim()))
      ? Math.max(0, Number(selectedFee.remainingBalance) - Number(amount.trim()))
      : null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger type="button" className={cn(buttonVariants({ variant: 'default', size: 'sm' }))}>
        <Banknote /> Record Offline Payment
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record Offline Payment</DialogTitle>
          <DialogDescription>
            Records a cash, UPI, or bank transfer payment. Enter any amount up to the
            remaining balance — partial payments are supported and can be completed later.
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
                    {fee.studentBatch.batch.sport.name} — {fee.studentBatch.batch.name} —{' '}
                    {new Date(fee.year, fee.month - 1, 1).toLocaleString('en-IN', {
                      month: 'long',
                      year: 'numeric',
                    })}{' '}
                    — ₹{fee.remainingBalance} due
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
              name="amount"
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
                if (formError) setFormError(null);
              }}
              placeholder={selectedFee ? undefined : 'Select a fee record first'}
              disabled={!selectedFee || mutation.isPending}
              aria-invalid={!!errors.amount}
              aria-describedby={errors.amount ? 'offline-payment-amount-error' : undefined}
            />
            {selectedFee && (
              <p className="text-xs text-muted-foreground">
                Remaining balance: ₹{selectedFee.remainingBalance}
                {remainingPreview !== null && (
                  <> — ₹{remainingPreview.toFixed(2)} will remain after this payment</>
                )}
              </p>
            )}
            {errors.amount && (
              <p id="offline-payment-amount-error" role="alert" className="text-xs text-destructive">
                {errors.amount}
              </p>
            )}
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