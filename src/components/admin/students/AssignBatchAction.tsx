// src/components/admin/students/AssignBatchAction.tsx
//
// Page-level action (rendered once, not per-row) — assigns a student to an
// ADDITIONAL sport/batch they are not currently enrolled in. Dropdown
// excludes batches the student already holds an active assignment for.

'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { PlusCircle } from 'lucide-react';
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
import { useAssignStudentBatch } from '@/hooks/useAssignStudentBatch';
import { parseApiError } from '@/frontend/utils/errors';
import type { StudentDetail } from '@/frontend/types/student';

interface AssignBatchActionProps {
  student: StudentDetail;
}

export function AssignBatchAction({ student }: AssignBatchActionProps) {
  const [open, setOpen] = useState(false);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  const { data, isPending: isLoadingBatches } = useBatchOptions(open);
  const mutation = useAssignStudentBatch();

  const activeBatchIds = new Set(student.activeBatches.map((b) => b.batch.id));

  const eligibleBatches = (data?.batches ?? []).filter(
    (batch) =>
      batch.isActive &&
      batch.sport.isActive &&
      !activeBatchIds.has(batch.id) &&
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
      setFormError('Select a batch.');
      return;
    }

    mutation.mutate(
      { id: student.id, input: { batchId: Number(selectedBatchId) } },
      {
        onSuccess: () => {
          toast.success('Student assigned to batch.');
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
      <DialogTrigger type="button" className={cn(buttonVariants({ variant: 'default', size: 'sm' }))}>
        <PlusCircle /> Assign New Sport
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign to a New Sport/Batch</DialogTitle>
          <DialogDescription>
            Enroll this student in an additional sport without affecting their existing assignments.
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
          <SelectTrigger aria-label="Batch">
            <SelectValue
              placeholder={
                isLoadingBatches
                  ? 'Loading batches…'
                  : eligibleBatches.length === 0
                    ? 'No eligible batches'
                    : 'Select a batch'
              }
            />
          </SelectTrigger>
          <SelectContent>
            {eligibleBatches.map((batch) => (
              <SelectItem key={batch.id} value={String(batch.id)}>
                {batch.sport.name} — {batch.name} ({batch.currentCount}/{batch.maxCapacity})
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
            {mutation.isPending ? 'Assigning…' : 'Assign'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}