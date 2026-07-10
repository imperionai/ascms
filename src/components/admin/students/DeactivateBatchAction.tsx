// src/components/admin/students/DeactivateBatchAction.tsx
//
// Per-row action on StudentBatchCard — ends the student's assignment to
// ONE specific sport/batch. Historical payments, receipts, and performance
// remain untouched; the student stays active for any other sports.

'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { XCircle } from 'lucide-react';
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
import { useDeactivateStudentBatch } from '@/hooks/useDeactivateStudentBatch';
import { parseApiError } from '@/frontend/utils/errors';

const MAX_REASON_LENGTH = 500;

interface DeactivateBatchActionProps {
  studentId: number;
  batch: { id: number; name: string; sport: { name: string } };
}

export function DeactivateBatchAction({ studentId, batch }: DeactivateBatchActionProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const mutation = useDeactivateStudentBatch();

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setReason('');
      setFormError(null);
    }
  }

  function handleConfirm() {
    if (reason.length > MAX_REASON_LENGTH) {
      setFormError(`Reason must be ${MAX_REASON_LENGTH} characters or fewer`);
      return;
    }

    mutation.mutate(
      { id: studentId, batchId: batch.id, input: { reason: reason.trim() || undefined } },
      {
        onSuccess: () => {
          toast.success(`Student deactivated from ${batch.sport.name}.`);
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
      <DialogTrigger type="button" className={cn(buttonVariants({ variant: 'destructive', size: 'sm' }))}>
        <XCircle /> Deactivate
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Deactivate {batch.sport.name}?</DialogTitle>
          <DialogDescription>
            The student will stop generating future fees for {batch.name}. Historical payments,
            receipts, and performance remain visible. The student stays active for any other sports.
          </DialogDescription>
        </DialogHeader>

        {formError && (
          <Alert variant="destructive" role="alert" aria-live="assertive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="deactivate-reason">Reason (optional)</Label>
          <Input
            id="deactivate-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            disabled={mutation.isPending}
          />
        </div>

        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? 'Deactivating…' : 'Deactivate'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}