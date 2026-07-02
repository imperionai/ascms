// src/components/admin/coaches/ResetCoachPasswordAction.tsx
//
// Self-contained password-reset control: trigger button + dialog with a
// password field + mutation. Modeled on CoachStatusAction's dialog shell
// (trigger + Dialog + confirm button in the footer) but with a password
// Input in place of a confirm-only description, since this action needs
// actual form input rather than a yes/no choice.
//
// No pre-fetch of the coach's current password -- resetCoachPasswordService
// never returns it (old or new), so there is nothing to display or diff
// against. The dialog always starts with an empty field, and resets on
// every closed->open transition (no in-progress-edit concern like
// EditCoachAction, since there's no "current value" to preserve).
//
// Validated against the shared passwordSchema (8-100 chars, no complexity
// requirements) from src/lib/validators/password.ts -- same bounds as
// CreateCoachAction's password field.

'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { KeyRound } from 'lucide-react';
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
import { useResetCoachPassword } from '@/hooks/useResetCoachPassword';
import { parseApiError } from '@/frontend/utils/errors';

interface ResetCoachPasswordActionProps {
  coachId: number;
}

const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 100;

export function ResetCoachPasswordAction({ coachId }: ResetCoachPasswordActionProps) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const mutation = useResetCoachPassword();

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setPassword('');
      setFieldError(null);
      setFormError(null);
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setPassword(e.target.value);
    if (fieldError) setFieldError(null);
    if (formError) setFormError(null);
  }

  function handleConfirm() {
    if (password.length < PASSWORD_MIN_LENGTH) {
      setFieldError(`Password must be at least ${PASSWORD_MIN_LENGTH} characters`);
      return;
    }
    if (password.length > PASSWORD_MAX_LENGTH) {
      setFieldError(`Password must not exceed ${PASSWORD_MAX_LENGTH} characters`);
      return;
    }

    mutation.mutate(
      { id: coachId, input: { password } },
      {
        onSuccess: () => {
          toast.success('Coach password reset.');
          setOpen(false);
        },
        onError: (err) => {
          setFormError(parseApiError(err).message);
        },
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger type="button" className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}>
        <KeyRound /> Reset Password
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Reset Coach Password</DialogTitle>
          <DialogDescription>
            Sets a new password immediately. The coach is not notified automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {formError && (
            <Alert variant="destructive" role="alert" aria-live="assertive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="reset-coach-password">New Password</Label>
            <Input
              id="reset-coach-password"
              name="password"
              type="password"
              value={password}
              onChange={handleChange}
              disabled={mutation.isPending}
              aria-invalid={!!fieldError}
              aria-describedby={fieldError ? 'reset-coach-password-error' : undefined}
            />
            {fieldError && (
              <p id="reset-coach-password-error" role="alert" className="text-xs text-destructive">
                {fieldError}
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
          <Button
            type="button"
            onClick={handleConfirm}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? 'Resetting…' : 'Reset Password'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
