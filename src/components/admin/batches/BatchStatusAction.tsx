// src/components/admin/batches/BatchStatusAction.tsx
//
// Self-contained activate/deactivate control: trigger button + confirm
// dialog + mutation. Mirrors CoachStatusAction's dialog shell (trigger +
// Dialog + confirm button in the footer), but the body shape differs --
// batchStatusSchema takes { isActive: boolean } directly, not a
// { status: 'ACTIVE' | 'INACTIVE' } enum like Coach's status endpoint --
// so there's no targetStatus string to compute, just a boolean flip.
//
// Dialog copy reflects updateBatchStatusService's actual behavior: no
// cascade to StudentBatch, currentCount, or RegistrationRequests --
// enrolled students remain linked regardless of batch status, per
// FINAL_REQUIREMENTS. This is Batch's own rule, not a copy of Coach's
// login-access framing (a batch has no login to disable).

'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, XCircle } from 'lucide-react';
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
import { cn } from '@/frontend/utils/cn';
import { useUpdateBatchStatus } from '@/hooks/useUpdateBatchStatus';
import { parseApiError } from '@/frontend/utils/errors';

interface BatchStatusActionProps {
  batchId: number;
  isActive: boolean;
}

export function BatchStatusAction({ batchId, isActive }: BatchStatusActionProps) {
  const [open, setOpen] = useState(false);
  const mutation = useUpdateBatchStatus();

  const targetIsActive = !isActive;
  const actionLabel = isActive ? 'Deactivate' : 'Activate';

  function handleConfirm() {
    mutation.mutate(
      { id: batchId, input: { isActive: targetIsActive } },
      {
        onSuccess: () => {
          toast.success(targetIsActive ? 'Batch activated.' : 'Batch deactivated.');
          setOpen(false);
        },
        onError: (err) => {
          toast.error(parseApiError(err).message);
        },
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        type="button"
        className={cn(buttonVariants({ variant: isActive ? 'destructive' : 'outline', size: 'sm' }))}
      >
        {isActive ? <XCircle /> : <CheckCircle2 />}
        {actionLabel}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{actionLabel} this batch?</DialogTitle>
          <DialogDescription>
            {isActive
              ? 'The batch will no longer accept new registrations. Enrolled students remain linked and are not unassigned.'
              : 'The batch will be able to accept new registrations again. Enrolled students were never changed by deactivation.'}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
          <Button
            type="button"
            variant={isActive ? 'destructive' : 'default'}
            onClick={handleConfirm}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? 'Saving…' : actionLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}