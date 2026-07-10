// src/components/public/registration/RegistrationForm.tsx
//
// Public registration form. State-management pattern matches
// CreateBatchAction (controlled values, a validate() function, field-level
// + form-level errors, isSubmitting via mutation.isPending) — validated
// against registrationRequestSchema's exact rules
// (src/lib/validators/registration.ts).
//
// Phase 8.1: a student now selects one or more sports (checkboxes), each
// rendered as its own SportBatchCard with a dependent batch select scoped
// to that sport. Replaces the old single sport Select + single dependent
// batch Select. selectedSportIds tracks which sports are checked (in
// selection order); batchBySport tracks each selected sport's chosen
// batch independently.
//
// Select onValueChange callbacks are inline arrow functions, not named
// handler functions — base-ui's Select typing infers the value type from
// context (e.g. string | null) and a separately-declared named function
// with an explicit (value: string) signature doesn't structurally match,
// since null isn't assignable to string. Matches CreateBatchAction's
// exact pattern.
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
import { useSubmitRegistration } from '@/hooks/useSubmitRegistration';
import { parseApiError } from '@/frontend/utils/errors';
import type { Gender, SubmitRegistrationInput } from '@/frontend/types/registration';
import { SportBatchCard } from './SportBatchCard';

interface FormValues {
  fullName: string;
  gender: Gender | '';
  phone: string;
  username: string;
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
  password?: string;
  address?: string;
  guardianName?: string;
  guardianPhone?: string;
  sports?: string; // "select at least one sport" form-level error
}

const EMPTY_VALUES: FormValues = {
  fullName: '',
  gender: '',
  phone: '',
  username: '',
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

  // -- Multi-sport selection state --------------------------------------
  const [selectedSportIds, setSelectedSportIds] = useState<number[]>([]);
  const [batchBySport, setBatchBySport] = useState<Record<number, string>>({});
  const [batchErrors, setBatchErrors] = useState<Record<number, string>>({});

  const mutation = useSubmitRegistration();
  const { data: sportsData, isPending: isLoadingSports } = usePublicSports();
  const sportOptions = sportsData ?? [];

  function handleTextChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof FieldErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    if (formError) setFormError(null);
  }

  function handleSportToggle(sportId: number, checked: boolean) {
    setSelectedSportIds((prev) =>
      checked ? [...prev, sportId] : prev.filter((id) => id !== sportId)
    );

    if (!checked) {
      // Discard that sport's batch selection/error when unchecked
      setBatchBySport((prev) => {
        const next = { ...prev };
        delete next[sportId];
        return next;
      });
      setBatchErrors((prev) => {
        const next = { ...prev };
        delete next[sportId];
        return next;
      });
    }

    if (errors.sports) setErrors((prev) => ({ ...prev, sports: undefined }));
    if (formError) setFormError(null);
  }

  function handleBatchChange(sportId: number, batchId: string) {
    setBatchBySport((prev) => ({ ...prev, [sportId]: batchId }));
    if (batchErrors[sportId]) {
      setBatchErrors((prev) => {
        const next = { ...prev };
        delete next[sportId];
        return next;
      });
    }
    if (formError) setFormError(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const fieldErrors = validate(values);

    if (selectedSportIds.length === 0) {
      fieldErrors.sports = 'Select at least one sport.';
    }

    const nextBatchErrors: Record<number, string> = {};
    for (const sportId of selectedSportIds) {
      if (!batchBySport[sportId]) {
        nextBatchErrors[sportId] = 'Batch is required.';
      }
    }

    if (Object.keys(fieldErrors).length > 0 || Object.keys(nextBatchErrors).length > 0) {
      setErrors(fieldErrors);
      setBatchErrors(nextBatchErrors);
      return;
    }

    const input: SubmitRegistrationInput = {
      fullName: values.fullName.trim(),
      gender: values.gender as Gender,
      phone: values.phone,
      username: values.username.trim(),
      sportBatches: selectedSportIds.map((sportId) => ({
        sportId,
        batchId: Number(batchBySport[sportId]),
      })),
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

      {/* -- Sport picker + one card per selected sport -------------------- */}
      <div className="space-y-2">
        <Label>Sports</Label>
        <div className="space-y-2 rounded-lg border border-border p-3">
          {isLoadingSports ? (
            <p className="text-sm text-muted-foreground">Loading sports…</p>
          ) : sportOptions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No sports available</p>
          ) : (
            sportOptions.map((sport) => (
              <label
                key={sport.id}
                className="flex items-center gap-2 text-sm text-foreground"
              >
                <input
                  type="checkbox"
                  checked={selectedSportIds.includes(sport.id)}
                  onChange={(e) => handleSportToggle(sport.id, e.target.checked)}
                  disabled={mutation.isPending}
                  className="h-4 w-4 rounded border-input"
                />
                {sport.name}
              </label>
            ))
          )}
        </div>
        {errors.sports && (
          <p role="alert" className="text-xs text-destructive">
            {errors.sports}
          </p>
        )}
      </div>

      {selectedSportIds.length > 0 && (
        <div className="space-y-3">
          {selectedSportIds.map((sportId) => {
            const sport = sportOptions.find((s) => s.id === sportId);
            if (!sport) return null;
            return (
              <SportBatchCard
                key={sportId}
                sportId={sportId}
                sportName={sport.name}
                batchId={batchBySport[sportId] ?? ''}
                onBatchChange={(batchId) => handleBatchChange(sportId, batchId)}
                error={batchErrors[sportId]}
                disabled={mutation.isPending}
              />
            );
          })}
        </div>
      )}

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