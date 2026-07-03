// src/components/admin/batches/CreateBatchAction.tsx
//
// Self-contained create control: trigger button + form dialog + mutation.
// State-management pattern matches CreateCoachAction (controlled values, a
// validate() function, field-level + form-level errors, isSubmitting via
// mutation.isPending) -- validated against createBatchSchema's rules
// (src/lib/validators/batch.ts).
//
// maxCapacity/monthlyFee use type="text" + inputMode, not type="number" --
// same client-side numeric validation approach as phone/username fields
// elsewhere in the codebase, avoiding native number-input quirks (stepper
// arrows, scroll-wheel value changes, silently accepting "e"). validate()
// is the single source of truth for numeric shape; the backend schema
// remains authoritative regardless.
//
// Sport dropdown is scoped to isActive: 'true' -- createBatchService
// rejects an inactive sport with a 400, so offering only active sports
// avoids a predictable round-trip failure. This differs deliberately from
// BatchesFilters's sport select, which shows every sport (including
// inactive ones) since existing batches can belong to a since-deactivated
// sport and should still be filterable.
//
// Coach dropdown reuses useCoaches (Coach Management, Phase 5.4) at a
// generous limit, scoped to ACTIVE -- same "client fetch narrows options,
// server re-validates" pattern as TransferBatchAction's use of
// useBatchOptions. createBatchService only checks the coach exists (any
// status), so this is a UX narrowing, not an authoritative filter.
//
// DialogTrigger is styled directly with buttonVariants() rather than
// composed via render={<Button .../>}, same proven-safe approach as
// CreateCoachAction.

'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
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
import { useCreateBatch } from '@/hooks/useCreateBatch';
import { useSports } from '@/hooks/useSports';
import { useCoaches } from '@/hooks/useCoaches';
import { parseApiError } from '@/frontend/utils/errors';
import type { CreateBatchInput } from '@/frontend/types/batch';

interface FormValues {
  name: string;
  sportId: string;
  coachId: string;
  schedule: string;
  maxCapacity: string;
  monthlyFee: string;
}

interface FieldErrors {
  name?: string;
  sportId?: string;
  coachId?: string;
  schedule?: string;
  maxCapacity?: string;
  monthlyFee?: string;
}

const SPORT_OPTIONS_LIMIT = 100;
const COACH_OPTIONS_LIMIT = 100;

const EMPTY_VALUES: FormValues = {
  name: '',
  sportId: '',
  coachId: '',
  schedule: '',
  maxCapacity: '',
  monthlyFee: '',
};

// Mirrors createBatchSchema in src/lib/validators/batch.ts exactly -- same
// field limits, so the form rejects invalid input before it ever reaches
// the API.
function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {};

  const name = values.name.trim();
  if (!name) {
    errors.name = 'Batch name is required.';
  } else if (name.length < 2) {
    errors.name = 'Batch name must be at least 2 characters';
  } else if (name.length > 100) {
    errors.name = 'Batch name must not exceed 100 characters';
  }

  if (!values.sportId) {
    errors.sportId = 'Sport is required.';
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

export function CreateBatchAction() {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const mutation = useCreateBatch();

  const { data: sportsData, isPending: isLoadingSports } = useSports({
    limit: SPORT_OPTIONS_LIMIT,
    isActive: 'true',
  });
  const { data: coachesData, isPending: isLoadingCoaches } = useCoaches({
    page: 1,
    limit: COACH_OPTIONS_LIMIT,
    status: 'ACTIVE',
  });

  const sportOptions = sportsData?.sports ?? [];
  const coachOptions = coachesData?.coaches ?? [];

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setValues(EMPTY_VALUES);
      setErrors({});
      setFormError(null);
    }
  }

  function handleTextChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof FieldErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    if (formError) setFormError(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const fieldErrors = validate(values);
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      return;
    }

    const input: CreateBatchInput = {
      name: values.name.trim(),
      sportId: Number(values.sportId),
      coachId: Number(values.coachId),
      schedule: values.schedule.trim(),
      maxCapacity: Number(values.maxCapacity.trim()),
      monthlyFee: Number(values.monthlyFee.trim()),
    };

    mutation.mutate(input, {
      onSuccess: () => {
        toast.success('Batch created.');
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
        <Plus /> Add Batch
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Batch</DialogTitle>
          <DialogDescription>
            The sport can&apos;t be changed after the batch is created.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && (
            <Alert variant="destructive" role="alert" aria-live="assertive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="create-batch-name">Batch Name</Label>
            <Input
              id="create-batch-name"
              name="name"
              value={values.name}
              onChange={handleTextChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? 'create-batch-name-error' : undefined}
            />
            {errors.name && (
              <p id="create-batch-name-error" role="alert" className="text-xs text-destructive">
                {errors.name}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="create-batch-sport">Sport</Label>
            <Select
              value={values.sportId}
              onValueChange={(value) => {
                setValues((prev) => ({ ...prev, sportId: value ?? '' }));
                if (errors.sportId) setErrors((prev) => ({ ...prev, sportId: undefined }));
                if (formError) setFormError(null);
              }}
              disabled={mutation.isPending || isLoadingSports}
            >
              <SelectTrigger
                id="create-batch-sport"
                className="w-full"
                aria-label="Select sport"
                aria-invalid={!!errors.sportId}
              >
                <SelectValue placeholder={isLoadingSports ? 'Loading sports…' : 'Select a sport'} />
              </SelectTrigger>
              <SelectContent>
                {sportOptions.length === 0 && !isLoadingSports ? (
                  <SelectItem value="__none__" disabled>
                    No active sports available
                  </SelectItem>
                ) : (
                  sportOptions.map((sport) => (
                    <SelectItem key={sport.id} value={String(sport.id)}>
                      {sport.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            {errors.sportId && (
              <p role="alert" className="text-xs text-destructive">
                {errors.sportId}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="create-batch-coach">Coach</Label>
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
                id="create-batch-coach"
                className="w-full"
                aria-label="Select coach"
                aria-invalid={!!errors.coachId}
              >
                <SelectValue placeholder={isLoadingCoaches ? 'Loading coaches…' : 'Select a coach'} />
              </SelectTrigger>
              <SelectContent>
                {coachOptions.length === 0 && !isLoadingCoaches ? (
                  <SelectItem value="__none__" disabled>
                    No active coaches available
                  </SelectItem>
                ) : (
                  coachOptions.map((coach) => (
                    <SelectItem key={coach.id} value={String(coach.id)}>
                      {coach.fullName}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            {errors.coachId && (
              <p role="alert" className="text-xs text-destructive">
                {errors.coachId}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="create-batch-schedule">Schedule</Label>
            <Input
              id="create-batch-schedule"
              name="schedule"
              placeholder="e.g. Mon/Wed/Fri 5:00–6:30 PM"
              value={values.schedule}
              onChange={handleTextChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.schedule}
              aria-describedby={errors.schedule ? 'create-batch-schedule-error' : undefined}
            />
            {errors.schedule && (
              <p id="create-batch-schedule-error" role="alert" className="text-xs text-destructive">
                {errors.schedule}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="create-batch-maxCapacity">Max Capacity</Label>
              <Input
                id="create-batch-maxCapacity"
                name="maxCapacity"
                type="text"
                inputMode="numeric"
                value={values.maxCapacity}
                onChange={handleTextChange}
                disabled={mutation.isPending}
                aria-invalid={!!errors.maxCapacity}
                aria-describedby={errors.maxCapacity ? 'create-batch-maxCapacity-error' : undefined}
              />
              {errors.maxCapacity && (
                <p id="create-batch-maxCapacity-error" role="alert" className="text-xs text-destructive">
                  {errors.maxCapacity}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="create-batch-monthlyFee">Monthly Fee (₹)</Label>
              <Input
                id="create-batch-monthlyFee"
                name="monthlyFee"
                type="text"
                inputMode="decimal"
                value={values.monthlyFee}
                onChange={handleTextChange}
                disabled={mutation.isPending}
                aria-invalid={!!errors.monthlyFee}
                aria-describedby={errors.monthlyFee ? 'create-batch-monthlyFee-error' : undefined}
              />
              {errors.monthlyFee && (
                <p id="create-batch-monthlyFee-error" role="alert" className="text-xs text-destructive">
                  {errors.monthlyFee}
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving…' : 'Save Batch'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}