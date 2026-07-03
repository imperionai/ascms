// src/components/admin/fees/GenerateFeesAction.tsx
//
// Self-contained trigger + form dialog + mutation for monthly fee
// generation. State-management pattern matches CreateCoachAction
// (controlled values, a validate() function, field-level + form-level
// errors, isSubmitting via mutation.isPending) — validated against
// generateFeeSchema's rules (src/lib/validators/fee.ts) instead of
// createCoachSchema's.
//
// month/year use type="text" + inputMode, not type="number" — same
// numeric-input approach as CreateBatchAction's maxCapacity/monthlyFee
// fields, avoiding native number-input quirks.
//
// Success toast reports generated/skipped counts from the response
// (GenerateFeesResult) rather than a generic "Fees generated." message —
// this is the one piece of information the admin actually needs to know
// after the action completes, and it's already in the mutation result.
//
// DialogTrigger is styled directly with buttonVariants(), same
// proven-safe approach as CreateCoachAction/CreateBatchAction.

'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Calendar } from 'lucide-react';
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
import { Alert, AlertDescription } from '@/components/ui/alert';
import { cn } from '@/frontend/utils/cn';
import { useGenerateFees } from '@/hooks/useGenerateFees';
import { parseApiError } from '@/frontend/utils/errors';
import type { GenerateFeesInput } from '@/frontend/types/fee';

interface FormValues {
  month: string;
  year: string;
}

interface FieldErrors {
  month?: string;
  year?: string;
}

const MIN_YEAR = 2024;

function defaultValues(): FormValues {
  const now = new Date();
  return {
    month: String(now.getMonth() + 1),
    year: String(now.getFullYear()),
  };
}

// Mirrors generateFeeSchema in src/lib/validators/fee.ts exactly — month
// 1-12, year >= 2024 — so the form rejects invalid input before it ever
// reaches the API.
function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {};

  const monthRaw = values.month.trim();
  if (!monthRaw) {
    errors.month = 'Month is required.';
  } else if (!/^\d+$/.test(monthRaw)) {
    errors.month = 'Month must be a whole number';
  } else {
    const monthNum = Number(monthRaw);
    if (monthNum < 1 || monthNum > 12) {
      errors.month = 'Month must be between 1 and 12';
    }
  }

  const yearRaw = values.year.trim();
  if (!yearRaw) {
    errors.year = 'Year is required.';
  } else if (!/^\d+$/.test(yearRaw)) {
    errors.year = 'Year must be a whole number';
  } else if (Number(yearRaw) < MIN_YEAR) {
    errors.year = `Year must be ${MIN_YEAR} or later`;
  }

  return errors;
}

export function GenerateFeesAction() {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<FormValues>(defaultValues);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const mutation = useGenerateFees();

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setValues(defaultValues());
      setErrors({});
      setFormError(null);
    }
  }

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

    const fieldErrors = validate(values);
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      return;
    }

    const input: GenerateFeesInput = {
      month: Number(values.month.trim()),
      year: Number(values.year.trim()),
    };

    mutation.mutate(input, {
      onSuccess: (result) => {
        toast.success(
          `Fee generation complete. ${result.generated} record(s) created, ${result.skipped} skipped.`,
        );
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
        <Calendar /> Generate Fees
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Generate Fees</DialogTitle>
          <DialogDescription>
            Creates a fee record for every active student with an active batch, for the
            selected month. Students who already have a record for this period are skipped.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && (
            <Alert variant="destructive" role="alert" aria-live="assertive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="generate-fees-month">Month</Label>
              <Input
                id="generate-fees-month"
                name="month"
                type="text"
                inputMode="numeric"
                value={values.month}
                onChange={handleChange}
                disabled={mutation.isPending}
                aria-invalid={!!errors.month}
                aria-describedby={errors.month ? 'generate-fees-month-error' : undefined}
              />
              {errors.month && (
                <p id="generate-fees-month-error" role="alert" className="text-xs text-destructive">
                  {errors.month}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="generate-fees-year">Year</Label>
              <Input
                id="generate-fees-year"
                name="year"
                type="text"
                inputMode="numeric"
                value={values.year}
                onChange={handleChange}
                disabled={mutation.isPending}
                aria-invalid={!!errors.year}
                aria-describedby={errors.year ? 'generate-fees-year-error' : undefined}
              />
              {errors.year && (
                <p id="generate-fees-year-error" role="alert" className="text-xs text-destructive">
                  {errors.year}
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Generating…' : 'Generate'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}