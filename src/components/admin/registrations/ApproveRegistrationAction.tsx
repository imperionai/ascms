// src/components/admin/registrations/ApproveRegistrationAction.tsx
//
// Confirm dialog pattern matches SportStatusAction. Phase 8 refinement:
// shows every originally-selected sport/batch for review. If approval
// fails because one or more batches became unavailable, only the
// affected rows are visually highlighted and swapped for a replacement
// batch selector (scoped to that sport) — untouched sports stay as
// plain confirmed rows. Retrying resubmits the COMPLETE resolved list.

'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import axios from 'axios'
import { CheckCircle2 } from 'lucide-react'
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/frontend/utils/cn'
import { useApproveRegistration } from '@/hooks/useApproveRegistration'
import { usePublicBatches } from '@/hooks/usePublicBatches'
import { parseApiError } from '@/frontend/utils/errors'
import type {
  RegistrationListItemSelectedBatch,
  UnavailableBatchInfo,
  BatchSelectionInput,
} from '@/frontend/types/registration'

interface ApproveRegistrationActionProps {
  registrationId: number
  fullName: string
  selectedBatches: RegistrationListItemSelectedBatch[]
}

/**
 * Pulls the structured unavailableBatches list off a 409 response's
 * `data.data` field (see errorResponse(message, status, data) in
 * src/lib/response.ts). Handled locally rather than via parseApiError,
 * since that shared utility's return shape ({ message, status }) isn't
 * something this component should assume carries structured error data
 * without confirming its source first.
 */
function extractUnavailableBatches(err: unknown): UnavailableBatchInfo[] | undefined {
  if (axios.isAxiosError(err)) {
    const responseData = err.response?.data as
      | { data?: { unavailableBatches?: UnavailableBatchInfo[] } }
      | undefined
    return responseData?.data?.unavailableBatches
  }
  return undefined
}

/** One row's replacement batch selector — scoped to a single sport. */
function ReplacementBatchSelect({
  sportId,
  sportName,
  value,
  onChange,
}: {
  sportId: number
  sportName: string
  value: string
  onChange: (batchId: string) => void
}) {
  const { data: batchesData, isPending } = usePublicBatches(sportId)
  const batchOptions = batchesData ?? []

  return (
    <Select value={value} onValueChange={(v) => onChange(v ?? '')} disabled={isPending}>
      <SelectTrigger className="w-full" aria-label={`Select replacement batch for ${sportName}`}>
        <SelectValue placeholder={isPending ? 'Loading batches…' : 'Select a replacement batch'} />
      </SelectTrigger>
      <SelectContent>
        {batchOptions.length === 0 && !isPending ? (
          <SelectItem value="__none__" disabled>
            No batches available
          </SelectItem>
        ) : (
          batchOptions.map((batch) => {
            const isFull = batch.currentCount >= batch.maxCapacity
            return (
              <SelectItem key={batch.id} value={String(batch.id)} disabled={isFull}>
                {batch.name} — {batch.schedule}
                {isFull ? ' — Full' : ''}
              </SelectItem>
            )
          })
        )}
      </SelectContent>
    </Select>
  )
}

export function ApproveRegistrationAction({
  registrationId,
  fullName,
  selectedBatches,
}: ApproveRegistrationActionProps) {
  const [open, setOpen] = useState(false)
  const [unavailable, setUnavailable] = useState<UnavailableBatchInfo[] | null>(null)
  const [replacements, setReplacements] = useState<Record<number, string>>({}) // sportId -> batchId string
  const mutation = useApproveRegistration()

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (next) {
      setUnavailable(null)
      setReplacements({})
    }
  }

  function handleApprove() {
    // No body on the first attempt -- matches the common case where
    // nothing has changed. Only send batchSelections when retrying after
    // a correction.
    const input = unavailable
      ? {
          batchSelections: selectedBatches.map((sb): BatchSelectionInput => {
            const isUnavailable = unavailable.some((u) => u.batchId === sb.batch.id)
            return {
              sportId: sb.batch.sport.id,
              batchId: isUnavailable
                ? Number(replacements[sb.batch.sport.id])
                : sb.batch.id,
            }
          }),
        }
      : undefined

    mutation.mutate(
      { id: registrationId, input },
      {
        onSuccess: (result) => {
          toast.success(
            result.feeRecordsCreated > 0
              ? `Registration approved. ${result.feeRecordsCreated} joining-month fee record${result.feeRecordsCreated === 1 ? '' : 's'} created.`
              : 'Registration approved.'
          )
          setOpen(false)
        },
        onError: (err) => {
          const unavailableBatches = extractUnavailableBatches(err)
          if (unavailableBatches && unavailableBatches.length > 0) {
            setUnavailable(unavailableBatches)
            toast.error('One or more batches are no longer available. Choose a replacement below.')
          } else {
            toast.error(parseApiError(err).message)
          }
        },
      },
    )
  }

  const canRetry = !unavailable || unavailable.every((u) => !!replacements[u.sportId])

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        type="button"
        className={cn(buttonVariants({ variant: 'default', size: 'sm' }))}
      >
        <CheckCircle2 /> Approve
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Approve this registration?</DialogTitle>
          <DialogDescription>
            {fullName} will be created as a student and assigned to the batches below.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          {selectedBatches.map((sb) => {
            const unavailableEntry = unavailable?.find((u) => u.batchId === sb.batch.id)

            if (unavailableEntry) {
              return (
                <div
                  key={sb.batch.id}
                  className="space-y-1.5 rounded-md border border-destructive/50 bg-destructive/5 p-3"
                >
                  <p className="text-sm font-medium text-foreground">{sb.batch.sport.name}</p>
                  <p className="text-xs text-destructive">
                    {sb.batch.name} — {unavailableEntry.reason}
                  </p>
                  <ReplacementBatchSelect
                    sportId={sb.batch.sport.id}
                    sportName={sb.batch.sport.name}
                    value={replacements[sb.batch.sport.id] ?? ''}
                    onChange={(batchId) =>
                      setReplacements((prev) => ({ ...prev, [sb.batch.sport.id]: batchId }))
                    }
                  />
                </div>
              )
            }

            return (
              <div key={sb.batch.id} className="rounded-md border border-border p-3">
                <p className="text-sm font-medium text-foreground">{sb.batch.sport.name}</p>
                <p className="text-xs text-muted-foreground">{sb.batch.name}</p>
              </div>
            )
          })}
        </div>

        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
          <Button
            type="button"
            onClick={handleApprove}
            disabled={mutation.isPending || !canRetry}
          >
            {mutation.isPending ? 'Approving…' : unavailable ? 'Retry Approval' : 'Approve'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}