// src/components/admin/students/EditStudentAction.tsx
//
// Self-contained edit control: trigger button + form dialog + mutation.
// State-management pattern matches src/components/auth/LoginForm.tsx
// (controlled values, a validate() function, field-level + form-level
// errors, isSubmitting via mutation.isPending) — just against
// updateStudentSchema's rules instead of login's, and composed from the
// shadcn primitives rather than hand-rolled inputs/labels.
//
// DialogTrigger is styled directly with buttonVariants() rather than
// composed via render={<Button .../>} — that render pattern is only
// confirmed for DialogClose (dialog.tsx's own internal close button uses
// it), not for DialogTrigger. Same proven-safe approach as StudentTableRow's
// "View Details" link.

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
import { useUpdateStudent } from '@/hooks/useUpdateStudent';
import { parseApiError } from '@/frontend/utils/errors';
import type { StudentDetail, StudentUpdateInput } from '@/frontend/types/student';

interface EditStudentActionProps {
  student: StudentDetail;
}

interface FormValues {
  fullName: string;
  phone: string;
  address: string;
  guardianName: string;
  guardianPhone: string;
}

interface FieldErrors {
  fullName?: string;
  phone?: string;
  address?: string;
  guardianName?: string;
  guardianPhone?: string;
}

const PHONE_REGEX = /^[6-9]\d{9}$/;

// Mirrors updateStudentSchema in src/lib/validators/student.ts exactly —
// same field limits and phone regex — so the form rejects invalid input
// before it ever reaches the API.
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

  if (values.address.trim().length > 500) {
    errors.address = 'Address must not exceed 500 characters';
  }

  if (values.guardianName.trim().length > 100) {
    errors.guardianName = 'Guardian name must not exceed 100 characters';
  }

  const guardianPhone = values.guardianPhone.trim();
  if (guardianPhone && !PHONE_REGEX.test(guardianPhone)) {
    errors.guardianPhone = 'Guardian phone must be a valid 10-digit Indian mobile number';
  }

  return errors;
}

function toFormValues(student: StudentDetail): FormValues {
  return {
    fullName: student.fullName,
    phone: student.phone,
    address: student.address ?? '',
    guardianName: student.guardianName ?? '',
    guardianPhone: student.guardianPhone ?? '',
  };
}

export function EditStudentAction({ student }: EditStudentActionProps) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<FormValues>(() => toFormValues(student));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const mutation = useUpdateStudent();

  // Reset only on the closed→open transition, not on every `student`
  // reference change while the dialog is open. useStudent() inherits
  // refetchOnWindowFocus: true — if the dialog stayed open across a
  // background refetch, resetting on every `student` change here would
  // silently overwrite in-progress edits with the server's current values.
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setValues(toFormValues(student));
      setErrors({});
      setFormError(null);
    }
    wasOpenRef.current = open;
  }, [open, student]);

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

    // Empty optional fields are sent as null to actually clear them —
    // matches updateStudentSchema's .optional().nullable() and the
    // service's `?? null` fallback, rather than persisting '' strings.
    const input: StudentUpdateInput = {
      fullName: values.fullName.trim(),
      phone: values.phone.trim(),
      address: values.address.trim() || null,
      guardianName: values.guardianName.trim() || null,
      guardianPhone: values.guardianPhone.trim() || null,
    };

    mutation.mutate(
      { id: student.id, input },
      {
        onSuccess: () => {
          toast.success('Student updated.');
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
          <DialogTitle>Edit Student</DialogTitle>
          <DialogDescription>
            Username and gender are locked at registration and can&apos;t be changed here.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && (
            <Alert variant="destructive" role="alert" aria-live="assertive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="edit-fullName">Full Name</Label>
            <Input
              id="edit-fullName"
              name="fullName"
              value={values.fullName}
              onChange={handleChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.fullName}
              aria-describedby={errors.fullName ? 'edit-fullName-error' : undefined}
            />
            {errors.fullName && (
              <p id="edit-fullName-error" role="alert" className="text-xs text-destructive">
                {errors.fullName}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-phone">Phone</Label>
            <Input
              id="edit-phone"
              name="phone"
              value={values.phone}
              onChange={handleChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.phone}
              aria-describedby={errors.phone ? 'edit-phone-error' : undefined}
            />
            {errors.phone && (
              <p id="edit-phone-error" role="alert" className="text-xs text-destructive">
                {errors.phone}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-address">Address</Label>
            <Input
              id="edit-address"
              name="address"
              value={values.address}
              onChange={handleChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.address}
              aria-describedby={errors.address ? 'edit-address-error' : undefined}
            />
            {errors.address && (
              <p id="edit-address-error" role="alert" className="text-xs text-destructive">
                {errors.address}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-guardianName">Guardian Name</Label>
            <Input
              id="edit-guardianName"
              name="guardianName"
              value={values.guardianName}
              onChange={handleChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.guardianName}
              aria-describedby={errors.guardianName ? 'edit-guardianName-error' : undefined}
            />
            {errors.guardianName && (
              <p id="edit-guardianName-error" role="alert" className="text-xs text-destructive">
                {errors.guardianName}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-guardianPhone">Guardian Phone</Label>
            <Input
              id="edit-guardianPhone"
              name="guardianPhone"
              value={values.guardianPhone}
              onChange={handleChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.guardianPhone}
              aria-describedby={errors.guardianPhone ? 'edit-guardianPhone-error' : undefined}
            />
            {errors.guardianPhone && (
              <p id="edit-guardianPhone-error" role="alert" className="text-xs text-destructive">
                {errors.guardianPhone}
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