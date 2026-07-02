// src/components/admin/coaches/CoachStatusAction.tsx
//
// Self-contained activate/deactivate control: trigger button + confirm
// dialog + mutation. Mirrors StudentStatusAction, with one key copy
// difference: deactivating a coach does NOT unassign their batches (see
// updateCoachStatusService's comment -- Batch.coachId, Batch.isActive,
// and currentCount are all left untouched). The dialog description
// reflects that explicitly, unlike the student version's fee-generation
// framing.
//
// SUSPENDED has no direct path back to INACTIVE via this control --
// coachStatusSchema only accepts ACTIVE or INACTIVE as a target. Any
// non-ACTIVE status (INACTIVE or SUSPENDED) offers "Activate"; there is no
// admin action here to move a coach *into* SUSPENDED.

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
import { useUpdateCoachStatus } from '@/hooks/useUpdateCoachStatus';
import { parseApiError } from '@/frontend/utils/errors';
import type { CoachStatus } from '@/frontend/types/coach';

interface CoachStatusActionProps {
  coachId: number;
  status: CoachStatus;
}

export function CoachStatusAction({ coachId, status }: CoachStatusActionProps) {
  const [open, setOpen] = useState(false);
  const mutation = useUpdateCoachStatus();

  const isActive = status === 'ACTIVE';
  const targetStatus: 'ACTIVE' | 'INACTIVE' = isActive ? 'INACTIVE' : 'ACTIVE';
  const actionLabel = isActive ? 'Deactivate' : 'Activate';

  function handleConfirm() {
    mutation.mutate(
      { id: coachId, input: { status: targetStatus } },
      {
        onSuccess: () => {
          toast.success(targetStatus === 'ACTIVE' ? 'Coach activated.' : 'Coach deactivated.');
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
          <DialogTitle>{actionLabel} this coach?</DialogTitle>
          <DialogDescription>
            {isActive
              ? 'The coach will no longer be able to log in. Their assigned batches remain unchanged and are not unassigned.'
              : 'The coach will be able to log in again. Their batch assignments were never changed by deactivation.'}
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
