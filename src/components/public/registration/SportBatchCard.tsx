// src/components/public/registration/SportBatchCard.tsx
//
// One card per sport the student has selected during registration. Owns
// its own usePublicBatches(sportId) call, scoped to just this sport —
// mounted only while its sport stays checked in RegistrationForm, so the
// hook is never called conditionally, only ever with a stable sportId for
// the lifetime of this component instance (mount/unmount on check/uncheck,
// not a conditional hook call inside a loop).
//
// "Card" styling matches the plain bg-card/border-border div pattern used
// elsewhere in the app (e.g. StudentDetailPageContent's error states) —
// no dedicated Card component exists in this codebase.

'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { usePublicBatches } from '@/hooks/usePublicBatches';

interface SportBatchCardProps {
  sportId: number;
  sportName: string;
  batchId: string;
  onBatchChange: (batchId: string) => void;
  error?: string;
  disabled?: boolean;
}

export function SportBatchCard({
  sportId,
  sportName,
  batchId,
  onBatchChange,
  error,
  disabled,
}: SportBatchCardProps) {
  const { data: batchesData, isPending: isLoadingBatches } = usePublicBatches(sportId);
  const batchOptions = batchesData ?? [];

  return (
    <div className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-sm font-medium text-foreground">{sportName}</p>

      <Select
        value={batchId}
        onValueChange={(value) => onBatchChange(value ?? '')}
        disabled={disabled || isLoadingBatches}
      >
        <SelectTrigger
          className="w-full"
          aria-label={`Select batch for ${sportName}`}
          aria-invalid={!!error}
        >
          <SelectValue placeholder={isLoadingBatches ? 'Loading batches…' : 'Select a batch'} />
        </SelectTrigger>
        <SelectContent>
          {batchOptions.length === 0 && !isLoadingBatches ? (
            <SelectItem value="__none__" disabled>
              No batches available for this sport
            </SelectItem>
          ) : (
            batchOptions.map((batch) => {
              const isFull = batch.currentCount >= batch.maxCapacity;
              return (
                <SelectItem key={batch.id} value={String(batch.id)} disabled={isFull}>
                  {batch.name} — {batch.schedule} (₹{batch.monthlyFee}/mo)
                  {isFull ? ' — Full' : ''}
                </SelectItem>
              );
            })
          )}
        </SelectContent>
      </Select>

      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}