// src/components/admin/fees/WaiveFeeAction.tsx
//
// Self-contained confirm-only control: trigger button + confirm dialog +
// mutation. Mirrors CoachStatusAction's confirm-dialog pattern (no form
// fields — waiveFeeSchema's body is `{}`), not CreateCoachAction's
// form pattern.
//
// Only rendered for PENDING/OVERDUE fees — waiveFeeService rejects PAID
// (409 DUPLICATE_PAYMENT) and already-WAIVED (409 ALREADY_EXISTS)
// records server-side, so FeeTableRow only mounts this action when
// fee.status is 'PENDING' or 'OVERDUE', avoiding a predictable
// round-trip failure — same rationale as CreateBatchAction scoping its
// sport dropdown to isActive: 'true'.

'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { CircleSlash } from 'lucide-react';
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
import { useWaiveFee } from '@/hooks/useWaiveFee';
import { parseApiError } from '@/frontend/utils/errors';

interface WaiveFeeActionProps {
  feeId: number;
  studentName: string;
}

export function WaiveFeeAction({ feeId, studentName }: WaiveFeeActionProps) {
  const [open, setOpen] = useState(false);
  const mutation = useWaiveFee();

  function handleConfirm() {
    mutation.mutate(feeId, {
      onSuccess: () => {
        toast.success('Fee record waived.');
        setOpen(false);
      },
      onError: (err) => {
        toast.error(parseApiError(err).message);
      },
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        type="button"
        className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
      >
        <CircleSlash /> Waive
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Waive this fee record?</DialogTitle>
          <DialogDescription>
            {studentName} will no longer owe this fee. This cannot be undone from here — a
            waived record cannot be waived again, and it will no longer be payable.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? 'Waiving…' : 'Waive Fee'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}