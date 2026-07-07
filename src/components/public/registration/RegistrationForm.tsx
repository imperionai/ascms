// src/components/public/registration/RegistrationForm.tsx
//
// Public registration form. State-management pattern matches
// CreateBatchAction (controlled values, a validate() function, field-level
// + form-level errors, isSubmitting via mutation.isPending) — validated
// against registrationRequestSchema's exact rules
// (src/lib/validators/registration.ts).
//
// Select onValueChange callbacks are inline arrow functions, not named
// handler functions — base-ui's Select typing infers the value type from
// context (e.g. string | null) and a separately-declared named function
// with an explicit (value: string) signature doesn't structurally match,
// since null isn't assignable to string. Matches CreateBatchAction's
// exact pattern.
//
// Batch select is dependent on sport select — choosing a different sport
// clears the previously chosen batchId, since batches belong to exactly
// one sport (StudentBatch/Batch relationship).
//
// Full batches are shown but disabled in the dropdown — this is a UX
// narrowing only. The backend still authoritatively re-validates capacity
// at submission (validateBatch in registration.service.ts) and again at
// approval, so this doesn't change the actual business rule, it just avoids
// a predictable round-trip failure.
//
// No confirmPassword field — registrationRequestSchema has no such field,
// so this form doesn't invent one.

'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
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
import { usePublicSports } from '@/hooks/usePublicSports';
import { usePublicBatches } from '@/hooks/usePublicBatches';
import { useSubmitRegistration } from '@/hooks/useSubmitRegistration';
import { parseApiError } from '@/frontend/utils/errors';
import type { Gender, SubmitRegistrationInput } from '@/frontend/types/registration';

interface FormValues {
  fullName: string;
  gender: Gender | '';
  phone: string;
  username: string;
  sportId: string;
  batchId: string;
  password: string;
  address: string;
  guardianName: string;
  guardianPhone: string;
}

interface FieldErrors {
  fullName?: string;
  gender?: string;
  phone?: string;
  username?: string;
  sportId?: string;
  batchId?: string;
  password?: string;
  address?: string;
  guardianName?: string;
  guardianPhone?: string;
}

const EMPTY_VALUES: FormValues = {
  fullName: '',
  gender: '',
  phone: '',
  username: '',
  sportId: '',
  batchId: '',
  password: '',
  address: '',
  guardianName: '',
  guardianPhone: '',
};

const PHONE_REGEX = /^[6-9]\d{9}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_]+$/;

// Mirrors registrationRequestSchema in src/lib/validators/registration.ts
// exactly — same field limits and regexes, so the form rejects invalid
// input before it ever reaches the API.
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

  if (!values.gender) {
    errors.gender = 'Gender is required.';
  }

  if (!values.phone) {
    errors.phone = 'Phone is required.';
  } else if (!PHONE_REGEX.test(values.phone)) {
    errors.phone = 'Phone must be a valid 10-digit Indian mobile number';
  }

  const username = values.username.trim();
  if (!username) {
    errors.username = 'Username is required.';
  } else if (username.length < 3) {
    errors.username = 'Username must be at least 3 characters';
  } else if (username.length > 50) {
    errors.username = 'Username must not exceed 50 characters';
  } else if (!USERNAME_REGEX.test(username)) {
    errors.username = 'Username can only contain letters, numbers, and underscores';
  }

  if (!values.sportId) {
    errors.sportId = 'Sport is required.';
  }

  if (!values.batchId) {
    errors.batchId = 'Batch is required.';
  }

  if (!values.password) {
    errors.password = 'Password is required.';
  } else if (values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  } else if (values.password.length > 100) {
    errors.password = 'Password must not exceed 100 characters';
  }

  const address = values.address.trim();
  if (address.length > 500) {
    errors.address = 'Address must not exceed 500 characters';
  }

  const guardianName = values.guardianName.trim();
  if (guardianName.length > 100) {
    errors.guardianName = 'Guardian name must not exceed 100 characters';
  }

  if (values.guardianPhone && !PHONE_REGEX.test(values.guardianPhone)) {
    errors.guardianPhone = 'Guardian phone must be a valid 10-digit Indian mobile number';
  }

  return errors;
}

export function RegistrationForm() {
  const router = useRouter();
  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const mutation = useSubmitRegistration();

  const { data: sportsData, isPending: isLoadingSports } = usePublicSports();
  const sportIdNumber = values.sportId ? Number(values.sportId) : undefined;
  const { data: batchesData, isPending: isLoadingBatches } = usePublicBatches(sportIdNumber);

  const sportOptions = sportsData ?? [];
  const batchOptions = batchesData ?? [];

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

    const input: SubmitRegistrationInput = {
      fullName: values.fullName.trim(),
      gender: values.gender as Gender,
      phone: values.phone,
      username: values.username.trim(),
      sportId: Number(values.sportId),
      batchId: Number(values.batchId),
      password: values.password,
      ...(values.address.trim() && { address: values.address.trim() }),
      ...(values.guardianName.trim() && { guardianName: values.guardianName.trim() }),
      ...(values.guardianPhone && { guardianPhone: values.guardianPhone }),
    };

    mutation.mutate(input, {
      onSuccess: () => {
        setSubmitted(true);
      },
      onError: (err) => {
        const error = parseApiError(err);
        setFormError(error.message);
        toast.error(error.message);
      },
    });
  }

  if (submitted) {
    return (
      <Alert>
        <AlertDescription className="text-center py-4">
          Registration submitted successfully. Please wait for administrator approval.
        </AlertDescription>
        <div className="flex justify-center mt-4">
          <Button type="button" variant="outline" onClick={() => router.push('/')}>
            Return to Home
          </Button>
        </div>
      </Alert>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {formError && (
        <Alert variant="destructive" role="alert" aria-live="assertive">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="reg-fullName">Full Name</Label>
        <Input
          id="reg-fullName"
          name="fullName"
          value={values.fullName}
          onChange={handleTextChange}
          disabled={mutation.isPending}
          aria-invalid={!!errors.fullName}
          aria-describedby={errors.fullName ? 'reg-fullName-error' : undefined}
        />
        {errors.fullName && (
          <p id="reg-fullName-error" role="alert" className="text-xs text-destructive">
            {errors.fullName}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reg-gender">Gender</Label>
        <Select
          value={values.gender}
          onValueChange={(value) => {
            setValues((prev) => ({ ...prev, gender: (value ?? '') as Gender | '' }));
            if (errors.gender) setErrors((prev) => ({ ...prev, gender: undefined }));
            if (formError) setFormError(null);
          }}
          disabled={mutation.isPending}
        >
          <SelectTrigger
            id="reg-gender"
            className="w-full"
            aria-label="Select gender"
            aria-invalid={!!errors.gender}
          >
            <SelectValue placeholder="Select gender" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="MALE">Male</SelectItem>
            <SelectItem value="FEMALE">Female</SelectItem>
          </SelectContent>
        </Select>
        {errors.gender && (
          <p role="alert" className="text-xs text-destructive">
            {errors.gender}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reg-phone">Phone</Label>
        <Input
          id="reg-phone"
          name="phone"
          type="text"
          inputMode="numeric"
          value={values.phone}
          onChange={handleTextChange}
          disabled={mutation.isPending}
          aria-invalid={!!errors.phone}
          aria-describedby={errors.phone ? 'reg-phone-error' : undefined}
        />
        {errors.phone && (
          <p id="reg-phone-error" role="alert" className="text-xs text-destructive">
            {errors.phone}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reg-username">Username</Label>
        <Input
          id="reg-username"
          name="username"
          value={values.username}
          onChange={handleTextChange}
          disabled={mutation.isPending}
          aria-invalid={!!errors.username}
          aria-describedby={errors.username ? 'reg-username-error' : undefined}
        />
        {errors.username && (
          <p id="reg-username-error" role="alert" className="text-xs text-destructive">
            {errors.username}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reg-sport">Sport</Label>
        <Select
          value={values.sportId}
          onValueChange={(value) => {
            setValues((prev) => ({ ...prev, sportId: value ?? '', batchId: '' }));
            setErrors((prev) => ({ ...prev, sportId: undefined, batchId: undefined }));
            if (formError) setFormError(null);
          }}
          disabled={mutation.isPending || isLoadingSports}
        >
          <SelectTrigger
            id="reg-sport"
            className="w-full"
            aria-label="Select sport"
            aria-invalid={!!errors.sportId}
          >
            <SelectValue placeholder={isLoadingSports ? 'Loading sports…' : 'Select a sport'} />
          </SelectTrigger>
          <SelectContent>
            {sportOptions.length === 0 && !isLoadingSports ? (
              <SelectItem value="__none__" disabled>
                No sports available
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
        <Label htmlFor="reg-batch">Batch</Label>
        <Select
          value={values.batchId}
          onValueChange={(value) => {
            setValues((prev) => ({ ...prev, batchId: value ?? '' }));
            if (errors.batchId) setErrors((prev) => ({ ...prev, batchId: undefined }));
            if (formError) setFormError(null);
          }}
          disabled={mutation.isPending || !values.sportId || isLoadingBatches}
        >
          <SelectTrigger
            id="reg-batch"
            className="w-full"
            aria-label="Select batch"
            aria-invalid={!!errors.batchId}
          >
            <SelectValue
              placeholder={
                !values.sportId
                  ? 'Select a sport first'
                  : isLoadingBatches
                    ? 'Loading batches…'
                    : 'Select a batch'
              }
            />
          </SelectTrigger>
          <SelectContent>
            {batchOptions.length === 0 && !isLoadingBatches ? (
              <SelectItem value="__none__" disabled>
                No batches available for this sport
              </SelectItem>
            ) : (
              batchOptions.map((batch) => {
                const isFull = batch.currentCount >= batch.maxCapacity;
                return (
                  <SelectItem key={batch.id} value={String(batch.id)} disabled={isFull}>
                    {batch.name} — {batch.schedule} (₹{batch.monthlyFee}/mo)
                    {isFull ? ' — Full' : ''}
                  </SelectItem>
                );
              })
            )}
          </SelectContent>
        </Select>
        {errors.batchId && (
          <p role="alert" className="text-xs text-destructive">
            {errors.batchId}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reg-password">Password</Label>
        <Input
          id="reg-password"
          name="password"
          type="password"
          value={values.password}
          onChange={handleTextChange}
          disabled={mutation.isPending}
          aria-invalid={!!errors.password}
          aria-describedby={errors.password ? 'reg-password-error' : undefined}
        />
        {errors.password && (
          <p id="reg-password-error" role="alert" className="text-xs text-destructive">
            {errors.password}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reg-address">Address (optional)</Label>
        <Input
          id="reg-address"
          name="address"
          value={values.address}
          onChange={handleTextChange}
          disabled={mutation.isPending}
          aria-invalid={!!errors.address}
          aria-describedby={errors.address ? 'reg-address-error' : undefined}
        />
        {errors.address && (
          <p id="reg-address-error" role="alert" className="text-xs text-destructive">
            {errors.address}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reg-guardianName">Guardian Name (optional)</Label>
        <Input
          id="reg-guardianName"
          name="guardianName"
          value={values.guardianName}
          onChange={handleTextChange}
          disabled={mutation.isPending}
          aria-invalid={!!errors.guardianName}
          aria-describedby={errors.guardianName ? 'reg-guardianName-error' : undefined}
        />
        {errors.guardianName && (
          <p id="reg-guardianName-error" role="alert" className="text-xs text-destructive">
            {errors.guardianName}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reg-guardianPhone">Guardian Phone (optional)</Label>
        <Input
          id="reg-guardianPhone"
          name="guardianPhone"
          type="text"
          inputMode="numeric"
          value={values.guardianPhone}
          onChange={handleTextChange}
          disabled={mutation.isPending}
          aria-invalid={!!errors.guardianPhone}
          aria-describedby={errors.guardianPhone ? 'reg-guardianPhone-error' : undefined}
        />
        {errors.guardianPhone && (
          <p id="reg-guardianPhone-error" role="alert" className="text-xs text-destructive">
            {errors.guardianPhone}
          </p>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={mutation.isPending}>
        {mutation.isPending ? 'Submitting…' : 'Submit Registration'}
      </Button>
    </form>
  );
}