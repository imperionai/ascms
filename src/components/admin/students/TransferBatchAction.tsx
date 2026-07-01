// src/components/admin/students/TransferBatchAction.tsx
//
// Self-contained transfer control: trigger button + batch-select dialog +
// mutation. The dropdown is populated via a minimal, scoped fetch
// (useBatchOptions) — not the full Batch Management feature (Phase 5.4).
// All authoritative validation (capacity, active status, sport status)
// still happens server-side in transferStudentBatchService; client-side
// filtering here only narrows the dropdown to plausible choices.
//
// DialogTrigger is styled directly with buttonVariants() rather than
// composed via render={<Button .../>} — that render pattern is only
// confirmed for DialogClose (dialog.tsx's own internal close button uses
// it), not for DialogTrigger. Same proven-safe approach as StudentTableRow's
// "View Details" link.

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
}

export function TransferBatchAction({ student }: TransferBatchActionProps) {
    const [open, setOpen] = useState(false);
    const [selectedBatchId, setSelectedBatchId] = useState<string>('');
    const [formError, setFormError] = useState<string | null>(null);

    const { data, isPending: isLoadingBatches } = useBatchOptions(open);
    const mutation = useTransferStudentBatch();

    const currentBatchId = student.currentBatch?.id;

    // Active batches with remaining capacity, excluding the student's current
    // batch — a reasonable default list, not authoritative. The backend
    // re-validates all of this on submit regardless.
    const eligibleBatches = (data?.batches ?? []).filter(
    (batch) =>
      batch.isActive &&
      batch.sport.isActive &&
      batch.currentCount < batch.maxCapacity &&
      batch.id !== currentBatchId,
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
            setFormError('Select a batch to transfer to.');
            return;
        }

        mutation.mutate(
            { id: student.id, input: { batchId: Number(selectedBatchId) } },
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
                <ArrowLeftRight /> Transfer Batch
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Transfer Batch</DialogTitle>
                    <DialogDescription>
                        {student.currentBatch
                            ? `Currently in ${student.currentBatch.name} (${student.currentBatch.sport.name}).`
                            : 'This student has no active batch assignment.'}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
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
                        <SelectTrigger className="w-full" aria-label="Select target batch">
                            <SelectValue placeholder={isLoadingBatches ? 'Loading batches…' : 'Select a batch'} />
                        </SelectTrigger>
                        <SelectContent>
                            {eligibleBatches.length === 0 && !isLoadingBatches ? (
                                <SelectItem value="__none__" disabled>
                                    No eligible batches available
                                </SelectItem>
                            ) : (
                                eligibleBatches.map((batch) => (
                                    <SelectItem key={batch.id} value={String(batch.id)}>
                                        {batch.name} · {batch.sport.name} ({batch.currentCount}/{batch.maxCapacity})
                                    </SelectItem>
                                ))
                            )}
                        </SelectContent>
                    </Select>
                </div>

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