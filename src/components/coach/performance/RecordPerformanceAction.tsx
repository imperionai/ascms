// src/components/coach/performance/RecordPerformanceAction.tsx
//
// Self-contained evaluation control: trigger button + form dialog +
// mutation. State-management pattern matches EditStudentAction.tsx
// (controlled values, a validate() function, field-level + form-level
// errors, isSubmitting via mutation.isPending) -- just against
// createPerformanceSchema's rules instead of updateStudentSchema's.
//
// The student picker reuses useCoachStudents() directly -- the coach's
// full assigned-student list is already a small, single-fetch dataset
// (same one powering the My Students page), so there's no need for a
// separate lazy-loaded "options" hook the way TransferBatchAction uses
// useBatchOptions for the (much larger, admin-wide) batch list.
//
// Ratings use Select (values '1'-'5') rather than a freeform numeric
// input -- a fixed 1-5 range is a discrete-choice field, same reasoning
// as TransferBatchAction's batch Select, not an open-ended numeric range
// like phone numbers (which use inputMode + regex validation instead).
//
// remarks uses a locally-styled native <textarea> (scoped to this file
// only) rather than the Input component -- multi-line entry is better UX
// for a 500-char field than a single-line Input, but there is no shared
// Textarea primitive in components/ui yet, and this phase deliberately
// does not introduce one. The styling below mirrors input.tsx's class
// list exactly (border/padding/focus/disabled/aria-invalid tokens) so it
// looks consistent with every other field despite not being a shared
// component.
//
// evaluationDate uses Input with type="date" (native HTML5 date input) --
// there is no existing date-picker convention anywhere in the app to
// mirror instead.
//
// Cache invalidation on success happens inside useCreatePerformance
// itself (invalidates coachPerformanceKeys.all) -- this component does
// not duplicate that call, it only handles the UI-level success actions
// (toast, close, reset).
//
// DialogTrigger is styled directly with buttonVariants() rather than
// composed via render={<Button .../>} -- same proven-safe approach as
// EditStudentAction and TransferBatchAction.

'use client';

import { useState } from 'react';
import { format } from 'date-fns';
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
import { useCoachStudents } from '@/hooks/useCoachStudents';
import { useCreatePerformance } from '@/hooks/useCreatePerformance';
import { parseApiError } from '@/frontend/utils/errors';
import type { CreatePerformanceInput } from '@/frontend/types/performance';

interface FormValues {
  studentId: string;
  evaluationDate: string; // yyyy-MM-dd, matches <input type="date">
  punctuality: string;
  technique: string;
  fitness: string;
  discipline: string;
  remarks: string;
}

interface FieldErrors {
  studentId?: string;
  evaluationDate?: string;
  punctuality?: string;
  technique?: string;
  fitness?: string;
  discipline?: string;
  remarks?: string;
}

const RATING_FIELDS = ['punctuality', 'technique', 'fitness', 'discipline'] as const;
type RatingField = (typeof RATING_FIELDS)[number];

const RATING_LABELS: Record<RatingField, string> = {
  punctuality: 'Punctuality',
  technique: 'Technique',
  fitness: 'Fitness',
  discipline: 'Discipline',
};

// Locally-scoped textarea matching src/components/ui/input.tsx's class
// tokens exactly (border/padding/transition/focus/disabled/aria-invalid),
// swapping only the height/resize behavior for multi-line use. Not
// exported -- deliberately not a shared components/ui primitive, per
// this phase's scope.
function RemarksTextarea({
  className,
  ...props
}: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'min-h-20 w-full min-w-0 resize-y rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40',
        className
      )}
      {...props}
    />
  );
}

function todayFormValues(): FormValues {
  return {
    studentId: '',
    evaluationDate: format(new Date(), 'yyyy-MM-dd'),
    punctuality: '',
    technique: '',
    fitness: '',
    discipline: '',
    remarks: '',
  };
}

// Mirrors createPerformanceSchema in src/lib/validators/performance.ts
// exactly -- same 1-5 range per rating field, same 500-char remarks cap --
// so the form rejects invalid input before it ever reaches the API.
function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {};

  if (!values.studentId) {
    errors.studentId = 'Select a student.';
  }

  if (!values.evaluationDate) {
    errors.evaluationDate = 'Evaluation date is required.';
  }

  for (const field of RATING_FIELDS) {
    const raw = values[field];
    if (!raw) {
      errors[field] = `${RATING_LABELS[field]} rating is required.`;
      continue;
    }
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 1 || n > 5) {
      errors[field] = `${RATING_LABELS[field]} must be between 1 and 5.`;
    }
  }

  if (values.remarks.trim().length > 500) {
    errors.remarks = 'Remarks must not exceed 500 characters';
  }

  return errors;
}

export function RecordPerformanceAction() {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<FormValues>(() => todayFormValues());
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const { data, isPending: isLoadingStudents } = useCoachStudents();
  const mutation = useCreatePerformance();

  const students = data?.students ?? [];

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setValues(todayFormValues());
      setErrors({});
      setFormError(null);
    }
  }

  function updateField<K extends keyof FormValues>(field: K, value: FormValues[K]) {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (formError) setFormError(null);
  }

  function handleTextChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    updateField(name as keyof FormValues, value);
  }

  function handleTextareaChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const { name, value } = e.target;
    updateField(name as keyof FormValues, value);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const fieldErrors = validate(values);
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      return;
    }

    const input: CreatePerformanceInput = {
      studentId: Number(values.studentId),
      evaluationDate: values.evaluationDate,
      punctuality: Number(values.punctuality) as CreatePerformanceInput['punctuality'],
      technique: Number(values.technique) as CreatePerformanceInput['technique'],
      fitness: Number(values.fitness) as CreatePerformanceInput['fitness'],
      discipline: Number(values.discipline) as CreatePerformanceInput['discipline'],
      remarks: values.remarks.trim() || null,
    };

    mutation.mutate(input, {
      onSuccess: () => {
        toast.success('Evaluation recorded.');
        setOpen(false);
        setValues(todayFormValues());
        setErrors({});
        setFormError(null);
      },
      onError: (err) => {
        setFormError(parseApiError(err).message);
      },
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger type="button" className={cn(buttonVariants({ variant: 'default', size: 'sm' }))}>
        <Plus /> Record Evaluation
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record Evaluation</DialogTitle>
          <DialogDescription>
            Rate the student across four areas for a single evaluation date. Only one
            evaluation per student per day is allowed.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && (
            <Alert variant="destructive" role="alert" aria-live="assertive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="perf-studentId">Student</Label>
            <Select
              value={values.studentId}
              onValueChange={(value) => updateField('studentId', value ?? '')}
              disabled={isLoadingStudents || mutation.isPending}
            >
              <SelectTrigger id="perf-studentId" className="w-full" aria-label="Select student">
                <SelectValue placeholder={isLoadingStudents ? 'Loading students…' : 'Select a student'} />
              </SelectTrigger>
              <SelectContent>
                {students.length === 0 && !isLoadingStudents ? (
                  <SelectItem value="__none__" disabled>
                    No students assigned yet
                  </SelectItem>
                ) : (
                  students.map((student) => (
                    <SelectItem key={student.id} value={String(student.id)}>
                      {student.fullName} · {student.batch.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            {errors.studentId && (
              <p role="alert" className="text-xs text-destructive">
                {errors.studentId}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="perf-evaluationDate">Evaluation Date</Label>
            <Input
              id="perf-evaluationDate"
              name="evaluationDate"
              type="date"
              value={values.evaluationDate}
              onChange={handleTextChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.evaluationDate}
              aria-describedby={errors.evaluationDate ? 'perf-evaluationDate-error' : undefined}
            />
            {errors.evaluationDate && (
              <p id="perf-evaluationDate-error" role="alert" className="text-xs text-destructive">
                {errors.evaluationDate}
              </p>
            )}
          </div>

          {RATING_FIELDS.map((field) => (
            <div key={field} className="space-y-1.5">
              <Label htmlFor={`perf-${field}`}>{RATING_LABELS[field]}</Label>
              <Select
                value={values[field]}
                onValueChange={(value) => updateField(field, value ?? '')}
                disabled={mutation.isPending}
              >
                <SelectTrigger
                  id={`perf-${field}`}
                  className="w-full"
                  aria-label={`${RATING_LABELS[field]} rating`}
                >
                  <SelectValue placeholder="Select a rating (1-5)" />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors[field] && (
                <p role="alert" className="text-xs text-destructive">
                  {errors[field]}
                </p>
              )}
            </div>
          ))}

          <div className="space-y-1.5">
            <Label htmlFor="perf-remarks">Remarks (optional)</Label>
            <RemarksTextarea
              id="perf-remarks"
              name="remarks"
              rows={3}
              value={values.remarks}
              onChange={handleTextareaChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.remarks}
              aria-describedby={errors.remarks ? 'perf-remarks-error' : undefined}
            />
            {errors.remarks && (
              <p id="perf-remarks-error" role="alert" className="text-xs text-destructive">
                {errors.remarks}
              </p>
            )}
          </div>

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving…' : 'Save Evaluation'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}