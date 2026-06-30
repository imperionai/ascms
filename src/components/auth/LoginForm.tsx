'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth, ROLE_DASHBOARD } from '@/frontend/auth/context';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import { cn } from '@/frontend/utils/cn';

interface FormValues {
  username: string;
  password: string;
}

interface FieldError {
  username?: string;
  password?: string;
}

function validate(values: FormValues): FieldError {
  const errors: FieldError = {};
  if (!values.username.trim()) {
    errors.username = 'Username is required.';
  }
  if (!values.password) {
    errors.password = 'Password is required.';
  }
  return errors;
}

export function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();

  const [values, setValues] = useState<FormValues>({ username: '', password: '' });
  const [errors, setErrors] = useState<FieldError>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    // Clear the field-level error as the user types
    if (errors[name as keyof FieldError]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    if (formError) setFormError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const fieldErrors = validate(values);
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      const role = await login({
        username: values.username,
        password: values.password,
      });
      toast.success('Welcome back!');

      const destination = ROLE_DASHBOARD[role];
      router.replace(destination);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login failed. Please try again.';
      setFormError(message);
      // Move focus to the error region for screen readers
      document.getElementById('login-form-error')?.focus();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label="Sign in to Arjuna Sports Club"
      className="space-y-5"
    >
      {/* Form-level error alert */}
      {formError && (
        <div
          id="login-form-error"
          role="alert"
          aria-live="assertive"
          tabIndex={-1}
          className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive focus:outline-none"
        >
          {formError}
        </div>
      )}

      {/* Username field */}
      <div className="space-y-1.5">
        <label
          htmlFor="username"
          className="block text-sm font-medium text-foreground"
        >
          Username
        </label>
        <input
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={values.username}
          onChange={handleChange}
          disabled={isSubmitting}
          aria-describedby={errors.username ? 'username-error' : undefined}
          aria-invalid={!!errors.username}
          placeholder="Enter your username"
          className={cn(
            'w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground shadow-sm transition-colors',
            'placeholder:text-muted-foreground',
            'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1',
            'disabled:cursor-not-allowed disabled:opacity-50',
            errors.username
              ? 'border-destructive focus:ring-destructive/50'
              : 'border-input hover:border-input/80',
          )}
        />
        {errors.username && (
          <p id="username-error" role="alert" className="text-xs text-destructive">
            {errors.username}
          </p>
        )}
      </div>

      {/* Password field */}
      <div className="space-y-1.5">
        <label
          htmlFor="password"
          className="block text-sm font-medium text-foreground"
        >
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={values.password}
            onChange={handleChange}
            disabled={isSubmitting}
            aria-describedby={errors.password ? 'password-error' : undefined}
            aria-invalid={!!errors.password}
            placeholder="Enter your password"
            className={cn(
              'w-full rounded-md border bg-background py-2 pl-3 pr-10 text-sm text-foreground shadow-sm transition-colors',
              'placeholder:text-muted-foreground',
              'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1',
              'disabled:cursor-not-allowed disabled:opacity-50',
              errors.password
                ? 'border-destructive focus:ring-destructive/50'
                : 'border-input hover:border-input/80',
            )}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            tabIndex={-1}
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
        {errors.password && (
          <p id="password-error" role="alert" className="text-xs text-destructive">
            {errors.password}
          </p>
        )}
      </div>

      {/* Submit button */}
      <button
        type="submit"
        disabled={isSubmitting}
        className={cn(
          'flex w-full items-center justify-center gap-2 rounded-md px-4 py-2.5',
          'bg-primary text-sm font-medium text-primary-foreground shadow-sm',
          'transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1',
          'disabled:cursor-not-allowed disabled:opacity-60',
        )}
      >
        {isSubmitting ? (
          <>
            <LoadingSpinner />
            Signing in…
          </>
        ) : (
          <>
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Sign in
          </>
        )}
      </button>
    </form>
  );
}
