// src/components/admin/students/StudentStatusAction.tsx
//
// Self-contained activate/deactivate control: trigger button + confirm
// dialog + mutation, all in one component. SUSPENDED has no direct path
// back to INACTIVE via this control — studentStatusSchema only accepts
// ACTIVE or INACTIVE as a target (see StudentStatusUpdateInput). Any
// non-ACTIVE status (INACTIVE or SUSPENDED) offers "Activate"; there is no
// admin action here to move a student *into* SUSPENDED.
//
// DialogTrigger is styled directly with buttonVariants() rather than
// composed via render={<Button .../>} — that render pattern is only
// confirmed for DialogClose (dialog.tsx's own internal close button uses
// it), not for DialogTrigger. Same proven-safe approach as StudentTableRow's
// "View Details" link.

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
import { useUpdateStudentStatus } from '@/hooks/useUpdateStudentStatus';
import { parseApiError } from '@/frontend/utils/errors';
import type { StudentStatus } from '@/frontend/types/student';

interface StudentStatusActionProps {
  studentId: number;
  status: StudentStatus;
}

export function StudentStatusAction({ studentId, status }: StudentStatusActionProps) {
  const [open, setOpen] = useState(false);
  const mutation = useUpdateStudentStatus();

  const isActive = status === 'ACTIVE';
  const targetStatus: 'ACTIVE' | 'INACTIVE' = isActive ? 'INACTIVE' : 'ACTIVE';
  const actionLabel = isActive ? 'Deactivate' : 'Activate';

  function handleConfirm() {
    mutation.mutate(
      { id: studentId, input: { status: targetStatus } },
      {
        onSuccess: () => {
          toast.success(targetStatus === 'ACTIVE' ? 'Student activated.' : 'Student deactivated.');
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
          <DialogTitle>{actionLabel} this student?</DialogTitle>
          <DialogDescription>
            {isActive
              ? 'The student will no longer generate future fee records until reactivated. Historical data remains visible.'
              : 'The student will become eligible for fee generation again. Inactive months will not generate retroactive dues.'}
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