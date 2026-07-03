// src/components/admin/batches/EditBatchAction.tsx
//
// Self-contained edit control: trigger button + form dialog + mutation.
// Mirrors EditCoachAction exactly -- controlled values, a validate()
// function, field-level + form-level errors, isSubmitting via
// mutation.isPending, and the same wasOpenRef guard against
// refetchOnWindowFocus overwriting in-progress edits -- validated against
// updateBatchSchema's rules (name, coachId, schedule, maxCapacity,
// monthlyFee; sportId is locked at creation and not editable here).
//
// maxCapacity/monthlyFee use type="text" + inputMode, not type="number" --
// same convention established in CreateBatchAction.
//
// maxCapacity has an extra client-side check beyond createBatchSchema's
// shape rules: it can't be reduced below batch.currentCount
// (updateBatchService enforces this server-side and returns a 400 with the
// exact wording used here) -- catching it client-side avoids a guaranteed
// round-trip failure for a very likely edit (shrinking capacity on a
// filling batch).
//
// Coach dropdown reuses useCoaches (same as CreateBatchAction), scoped to
// ACTIVE. updateBatchService only checks the coach exists (any status), so
// this is a UX narrowing, not an authoritative filter -- the batch's
// current coach is always included even if since deactivated, so editing
// unrelated fields doesn't force a coach reassignment.

'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Pencil } from 'lucide-react';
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
import { useUpdateBatch } from '@/hooks/useUpdateBatch';
import { useCoaches } from '@/hooks/useCoaches';
import { parseApiError } from '@/frontend/utils/errors';
import type { BatchDetail, UpdateBatchInput } from '@/frontend/types/batch';

interface EditBatchActionProps {
  batch: BatchDetail;
}

interface FormValues {
  name: string;
  coachId: string;
  schedule: string;
  maxCapacity: string;
  monthlyFee: string;
}

interface FieldErrors {
  name?: string;
  coachId?: string;
  schedule?: string;
  maxCapacity?: string;
  monthlyFee?: string;
}

const COACH_OPTIONS_LIMIT = 100;

function toFormValues(batch: BatchDetail): FormValues {
  return {
    name: batch.name,
    coachId: String(batch.coach.id),
    schedule: batch.schedule,
    maxCapacity: String(batch.maxCapacity),
    monthlyFee: batch.monthlyFee,
  };
}

// Mirrors updateBatchSchema in src/lib/validators/batch.ts exactly -- same
// field limits -- plus the currentCount floor enforced by
// updateBatchService, which the schema itself doesn't encode.
function validate(values: FormValues, currentCount: number): FieldErrors {
  const errors: FieldErrors = {};

  const name = values.name.trim();
  if (!name) {
    errors.name = 'Batch name is required.';
  } else if (name.length < 2) {
    errors.name = 'Batch name must be at least 2 characters';
  } else if (name.length > 100) {
    errors.name = 'Batch name must not exceed 100 characters';
  }

  if (!values.coachId) {
    errors.coachId = 'Coach is required.';
  }

  const schedule = values.schedule.trim();
  if (!schedule) {
    errors.schedule = 'Schedule is required.';
  } else if (schedule.length < 2) {
    errors.schedule = 'Schedule must be at least 2 characters';
  } else if (schedule.length > 200) {
    errors.schedule = 'Schedule must not exceed 200 characters';
  }

  const maxCapacityRaw = values.maxCapacity.trim();
  if (!maxCapacityRaw) {
    errors.maxCapacity = 'Max capacity is required.';
  } else if (!/^\d+$/.test(maxCapacityRaw)) {
    errors.maxCapacity = 'Max capacity must be a whole number';
  } else if (Number(maxCapacityRaw) < 1) {
    errors.maxCapacity = 'Max capacity must be at least 1';
  } else if (Number(maxCapacityRaw) < currentCount) {
    errors.maxCapacity = `Max capacity cannot be less than the current enrolment (${currentCount})`;
  }

  const monthlyFeeRaw = values.monthlyFee.trim();
  if (!monthlyFeeRaw) {
    errors.monthlyFee = 'Monthly fee is required.';
  } else if (!/^\d+(\.\d{1,2})?$/.test(monthlyFeeRaw)) {
    errors.monthlyFee = 'Monthly fee must be a number with up to 2 decimal places';
  } else if (Number(monthlyFeeRaw) <= 0) {
    errors.monthlyFee = 'Monthly fee must be greater than 0';
  }

  return errors;
}

export function EditBatchAction({ batch }: EditBatchActionProps) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<FormValues>(() => toFormValues(batch));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const mutation = useUpdateBatch();

  const { data: coachesData, isPending: isLoadingCoaches } = useCoaches({
    page: 1,
    limit: COACH_OPTIONS_LIMIT,
    status: 'ACTIVE',
  });

  // The batch's current coach may have been deactivated since assignment --
  // always include them in the option list even if they're not in the
  // ACTIVE-scoped fetch, so editing unrelated fields doesn't force an
  // unwanted reassignment away from a coach who's simply inactive now.
  const coachOptions = (() => {
    const active = coachesData?.coaches ?? [];
    const hasCurrentCoach = active.some((c) => c.id === batch.coach.id);
    if (hasCurrentCoach) return active;
    return [
      { id: batch.coach.id, fullName: `${batch.coach.fullName} (inactive)` } as (typeof active)[number],
      ...active,
    ];
  })();

  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setValues(toFormValues(batch));
      setErrors({});
      setFormError(null);
    }
    wasOpenRef.current = open;
  }, [open, batch]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof FieldErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    if (formError) setFormError(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const fieldErrors = validate(values, batch.currentCount);
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      return;
    }

    const input: UpdateBatchInput = {
      name: values.name.trim(),
      coachId: Number(values.coachId),
      schedule: values.schedule.trim(),
      maxCapacity: Number(values.maxCapacity.trim()),
      monthlyFee: Number(values.monthlyFee.trim()),
    };

    mutation.mutate(
      { id: batch.id, input },
      {
        onSuccess: () => {
          toast.success('Batch updated.');
          setOpen(false);
        },
        onError: (err) => {
          setFormError(parseApiError(err).message);
        },
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger type="button" className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}>
        <Pencil /> Edit Batch
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Batch</DialogTitle>
          <DialogDescription>
            Sport is locked at creation and can&apos;t be changed here.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && (
            <Alert variant="destructive" role="alert" aria-live="assertive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="edit-batch-name">Batch Name</Label>
            <Input
              id="edit-batch-name"
              name="name"
              value={values.name}
              onChange={handleChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? 'edit-batch-name-error' : undefined}
            />
            {errors.name && (
              <p id="edit-batch-name-error" role="alert" className="text-xs text-destructive">
                {errors.name}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-batch-coach">Coach</Label>
            <Select
              value={values.coachId}
              onValueChange={(value) => {
                setValues((prev) => ({ ...prev, coachId: value ?? '' }));
                if (errors.coachId) setErrors((prev) => ({ ...prev, coachId: undefined }));
                if (formError) setFormError(null);
              }}
              disabled={mutation.isPending || isLoadingCoaches}
            >
              <SelectTrigger
                id="edit-batch-coach"
                className="w-full"
                aria-label="Select coach"
                aria-invalid={!!errors.coachId}
              >
                <SelectValue placeholder={isLoadingCoaches ? 'Loading coaches…' : 'Select a coach'} />
              </SelectTrigger>
              <SelectContent>
                {coachOptions.map((coach) => (
                  <SelectItem key={coach.id} value={String(coach.id)}>
                    {coach.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.coachId && (
              <p role="alert" className="text-xs text-destructive">
                {errors.coachId}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-batch-schedule">Schedule</Label>
            <Input
              id="edit-batch-schedule"
              name="schedule"
              value={values.schedule}
              onChange={handleChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.schedule}
              aria-describedby={errors.schedule ? 'edit-batch-schedule-error' : undefined}
            />
            {errors.schedule && (
              <p id="edit-batch-schedule-error" role="alert" className="text-xs text-destructive">
                {errors.schedule}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-batch-maxCapacity">Max Capacity</Label>
              <Input
                id="edit-batch-maxCapacity"
                name="maxCapacity"
                type="text"
                inputMode="numeric"
                value={values.maxCapacity}
                onChange={handleChange}
                disabled={mutation.isPending}
                aria-invalid={!!errors.maxCapacity}
                aria-describedby={errors.maxCapacity ? 'edit-batch-maxCapacity-error' : undefined}
              />
              {errors.maxCapacity && (
                <p id="edit-batch-maxCapacity-error" role="alert" className="text-xs text-destructive">
                  {errors.maxCapacity}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-batch-monthlyFee">Monthly Fee (₹)</Label>
              <Input
                id="edit-batch-monthlyFee"
                name="monthlyFee"
                type="text"
                inputMode="decimal"
                value={values.monthlyFee}
                onChange={handleChange}
                disabled={mutation.isPending}
                aria-invalid={!!errors.monthlyFee}
                aria-describedby={errors.monthlyFee ? 'edit-batch-monthlyFee-error' : undefined}
              />
              {errors.monthlyFee && (
                <p id="edit-batch-monthlyFee-error" role="alert" className="text-xs text-destructive">
                  {errors.monthlyFee}
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving…' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}