// src/components/admin/students/TransferBatchAction.tsx
//
// Per-row action on StudentBatchCard — transfers ONE specific active
// sport/batch assignment to a different batch. Destination dropdown is
// scoped to the SAME sport as the row being transferred (client-side
// filtering only; server re-validates capacity/active status regardless).

'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { ArrowLeftRight } from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { cn } from '@/frontend/utils/cn';
import { useBatchOptions } from '@/hooks/useBatchOptions';
import { useTransferStudentBatch } from '@/hooks/useTransferStudentBatch';
import { parseApiError } from '@/frontend/utils/errors';
import type { StudentDetail } from '@/frontend/types/student';

interface TransferBatchActionProps {
  student: StudentDetail;
  fromBatch: { id: number; name: string; sport: { id: number; name: string } };
}

export function TransferBatchAction({ student, fromBatch }: TransferBatchActionProps) {
  const [open, setOpen] = useState(false);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  const { data, isPending: isLoadingBatches } = useBatchOptions(open);
  const mutation = useTransferStudentBatch();

  const eligibleBatches = (data?.batches ?? []).filter(
    (batch) =>
      batch.isActive &&
      batch.sport.isActive &&
      batch.sport.id === fromBatch.sport.id &&
      batch.id !== fromBatch.id &&
      batch.currentCount < batch.maxCapacity,
  );

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setSelectedBatchId('');
      setFormError(null);
    }
  }

  function handleConfirm() {
    if (!selectedBatchId) {
      setFormError('Select a destination batch.');
      return;
    }

    mutation.mutate(
      {
        id: student.id,
        input: { fromBatchId: fromBatch.id, toBatchId: Number(selectedBatchId) },
      },
      {
        onSuccess: () => {
          toast.success('Student transferred to new batch.');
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
        <ArrowLeftRight /> Transfer
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Transfer {fromBatch.sport.name} Batch</DialogTitle>
          <DialogDescription>
            Move this student from {fromBatch.name} to a different {fromBatch.sport.name} batch.
          </DialogDescription>
        </DialogHeader>

        {formError && (
          <Alert variant="destructive" role="alert" aria-live="assertive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}

        <Select
          value={selectedBatchId}
          onValueChange={(value) => {
            setSelectedBatchId(value ?? '');
            if (formError) setFormError(null);
          }}
          disabled={isLoadingBatches || mutation.isPending}
        >
          <SelectTrigger aria-label="Destination batch">
            <SelectValue
              placeholder={
                isLoadingBatches
                  ? 'Loading batches…'
                  : eligibleBatches.length === 0
                    ? 'No eligible batches'
                    : 'Select destination batch'
              }
            />
          </SelectTrigger>
          <SelectContent>
            {eligibleBatches.map((batch) => (
              <SelectItem key={batch.id} value={String(batch.id)}>
                {batch.name} ({batch.currentCount}/{batch.maxCapacity})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
          <Button
            type="button"
            onClick={handleConfirm}
            disabled={mutation.isPending || !selectedBatchId}
          >
            {mutation.isPending ? 'Transferring…' : 'Transfer'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}