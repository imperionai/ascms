// src/components/admin/coaches/EditCoachAction.tsx
//
// Self-contained edit control: trigger button + form dialog + mutation.
// Mirrors EditStudentAction exactly -- controlled values, a validate()
// function, field-level + form-level errors, isSubmitting via
// mutation.isPending -- validated against updateCoachSchema's rules
// (fullName, phone, specialization only; username/joiningDate locked).
//
// Same useRef open-transition guard as EditStudentAction: useCoach()
// inherits refetchOnWindowFocus: true, so resetting on every `coach`
// reference change while the dialog is open would silently overwrite
// in-progress edits with the server's current values.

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
import { Alert, AlertDescription } from '@/components/ui/alert';
import { cn } from '@/frontend/utils/cn';
import { useUpdateCoach } from '@/hooks/useUpdateCoach';
import { parseApiError } from '@/frontend/utils/errors';
import type { CoachDetail, UpdateCoachInput } from '@/frontend/types/coach';

interface EditCoachActionProps {
  coach: CoachDetail;
}

interface FormValues {
  fullName: string;
  phone: string;
  specialization: string;
}

interface FieldErrors {
  fullName?: string;
  phone?: string;
  specialization?: string;
}

const PHONE_REGEX = /^[6-9]\d{9}$/;

// Mirrors updateCoachSchema in src/lib/validators/coach.ts exactly -- same
// field limits and phone regex -- so the form rejects invalid input before
// it ever reaches the API.
function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {};

  const fullName = values.fullName.trim();
  if (!fullName) {
    errors.fullName = 'Full name is required.';
  } else if (fullName.length < 2) {
    errors.fullName = 'Full name must be at least 2 characters';
  } else if (fullName.length > 100) {
    errors.fullName = 'Full name must not exceed 100 characters';
  }

  if (!PHONE_REGEX.test(values.phone)) {
    errors.phone = 'Phone must be a valid 10-digit Indian mobile number';
  }

  if (values.specialization.trim().length > 200) {
    errors.specialization = 'Specialization must not exceed 200 characters';
  }

  return errors;
}

function toFormValues(coach: CoachDetail): FormValues {
  return {
    fullName: coach.fullName,
    phone: coach.phone,
    specialization: coach.specialization ?? '',
  };
}

export function EditCoachAction({ coach }: EditCoachActionProps) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<FormValues>(() => toFormValues(coach));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const mutation = useUpdateCoach();

  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setValues(toFormValues(coach));
      setErrors({});
      setFormError(null);
    }
    wasOpenRef.current = open;
  }, [open, coach]);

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

    // Empty specialization sent as null to actually clear it -- matches
    // updateCoachSchema's .optional().nullable() and the service's
    // `?? null` fallback, rather than persisting an empty string.
    const input: UpdateCoachInput = {
      fullName: values.fullName.trim(),
      phone: values.phone.trim(),
      specialization: values.specialization.trim() || null,
    };

    mutation.mutate(
      { id: coach.id, input },
      {
        onSuccess: () => {
          toast.success('Coach updated.');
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
        <Pencil /> Edit Profile
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Coach</DialogTitle>
          <DialogDescription>
            Username is locked at creation and can&apos;t be changed here.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && (
            <Alert variant="destructive" role="alert" aria-live="assertive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="edit-coach-fullName">Full Name</Label>
            <Input
              id="edit-coach-fullName"
              name="fullName"
              value={values.fullName}
              onChange={handleChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.fullName}
              aria-describedby={errors.fullName ? 'edit-coach-fullName-error' : undefined}
            />
            {errors.fullName && (
              <p id="edit-coach-fullName-error" role="alert" className="text-xs text-destructive">
                {errors.fullName}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-coach-phone">Phone</Label>
            <Input
              id="edit-coach-phone"
              name="phone"
              value={values.phone}
              onChange={handleChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.phone}
              aria-describedby={errors.phone ? 'edit-coach-phone-error' : undefined}
            />
            {errors.phone && (
              <p id="edit-coach-phone-error" role="alert" className="text-xs text-destructive">
                {errors.phone}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-coach-specialization">Specialization</Label>
            <Input
              id="edit-coach-specialization"
              name="specialization"
              value={values.specialization}
              onChange={handleChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.specialization}
              aria-describedby={errors.specialization ? 'edit-coach-specialization-error' : undefined}
            />
            {errors.specialization && (
              <p id="edit-coach-specialization-error" role="alert" className="text-xs text-destructive">
                {errors.specialization}
              </p>
            )}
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
