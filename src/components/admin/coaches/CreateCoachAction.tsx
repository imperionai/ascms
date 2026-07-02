// src/components/admin/coaches/CreateCoachAction.tsx
//
// Self-contained create control: trigger button + form dialog + mutation.
// State-management pattern matches EditStudentAction (controlled values,
// a validate() function, field-level + form-level errors, isSubmitting via
// mutation.isPending) -- validated against createCoachSchema's rules
// (src/lib/validators/coach.ts) instead of updateStudentSchema's.
//
// Unlike EditStudentAction, this creates a new coach rather than editing an
// existing one -- there is no `coach` prop, and the form always starts
// blank. A 409 from the backend (username already taken) surfaces via
// formError -- the client can't pre-check availability.
//
// DialogTrigger is styled directly with buttonVariants() rather than
// composed via render={<Button .../>}, same proven-safe approach as
// EditStudentAction/StudentStatusAction/TransferBatchAction.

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
import { Alert, AlertDescription } from '@/components/ui/alert';
import { cn } from '@/frontend/utils/cn';
import { useCreateCoach } from '@/hooks/useCreateCoach';
import { parseApiError } from '@/frontend/utils/errors';
import type { CreateCoachInput } from '@/frontend/types/coach';

interface FormValues {
  fullName: string;
  phone: string;
  username: string;
  password: string;
  specialization: string;
}

interface FieldErrors {
  fullName?: string;
  phone?: string;
  username?: string;
  password?: string;
  specialization?: string;
}

const PHONE_REGEX = /^[6-9]\d{9}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_]+$/;

const EMPTY_VALUES: FormValues = {
  fullName: '',
  phone: '',
  username: '',
  password: '',
  specialization: '',
};

// Mirrors createCoachSchema in src/lib/validators/coach.ts exactly -- same
// field limits, phone regex, username regex, and password length (8-100,
// see src/lib/validators/password.ts) -- so the form rejects invalid input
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

  const username = values.username.trim();
  if (username.length < 3) {
    errors.username = 'Username must be at least 3 characters';
  } else if (username.length > 50) {
    errors.username = 'Username must not exceed 50 characters';
  } else if (!USERNAME_REGEX.test(username)) {
    errors.username = 'Username can only contain letters, numbers, and underscores';
  }

  if (values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  } else if (values.password.length > 100) {
    errors.password = 'Password must not exceed 100 characters';
  }

  if (values.specialization.trim().length > 200) {
    errors.specialization = 'Specialization must not exceed 200 characters';
  }

  return errors;
}

export function CreateCoachAction() {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const mutation = useCreateCoach();

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setValues(EMPTY_VALUES);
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

    // username lowercased/trimmed client-side too, mirroring the schema's
    // .transform() -- what the admin sees in the field matches what gets
    // stored, same convention as loginApi.
    const input: CreateCoachInput = {
      fullName: values.fullName.trim(),
      phone: values.phone.trim(),
      username: values.username.trim().toLowerCase(),
      password: values.password,
      specialization: values.specialization.trim() || null,
    };

    mutation.mutate(input, {
      onSuccess: () => {
        toast.success('Coach created.');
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
        <Plus /> Add Coach
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Coach</DialogTitle>
          <DialogDescription>
            Set an initial username and password -- the coach can log in immediately.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && (
            <Alert variant="destructive" role="alert" aria-live="assertive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="create-fullName">Full Name</Label>
            <Input
              id="create-fullName"
              name="fullName"
              value={values.fullName}
              onChange={handleChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.fullName}
              aria-describedby={errors.fullName ? 'create-fullName-error' : undefined}
            />
            {errors.fullName && (
              <p id="create-fullName-error" role="alert" className="text-xs text-destructive">
                {errors.fullName}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="create-phone">Phone</Label>
            <Input
              id="create-phone"
              name="phone"
              value={values.phone}
              onChange={handleChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.phone}
              aria-describedby={errors.phone ? 'create-phone-error' : undefined}
            />
            {errors.phone && (
              <p id="create-phone-error" role="alert" className="text-xs text-destructive">
                {errors.phone}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="create-username">Username</Label>
            <Input
              id="create-username"
              name="username"
              value={values.username}
              onChange={handleChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.username}
              aria-describedby={errors.username ? 'create-username-error' : undefined}
            />
            {errors.username && (
              <p id="create-username-error" role="alert" className="text-xs text-destructive">
                {errors.username}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="create-password">Password</Label>
            <Input
              id="create-password"
              name="password"
              type="password"
              value={values.password}
              onChange={handleChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? 'create-password-error' : undefined}
            />
            {errors.password && (
              <p id="create-password-error" role="alert" className="text-xs text-destructive">
                {errors.password}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="create-specialization">Specialization</Label>
            <Input
              id="create-specialization"
              name="specialization"
              value={values.specialization}
              onChange={handleChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.specialization}
              aria-describedby={errors.specialization ? 'create-specialization-error' : undefined}
            />
            {errors.specialization && (
              <p id="create-specialization-error" role="alert" className="text-xs text-destructive">
                {errors.specialization}
              </p>
            )}
          </div>

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Creating…' : 'Create Coach'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
