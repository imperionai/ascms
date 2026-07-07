// src/components/admin/registrations/RejectRegistrationAction.tsx
//
// Uses Input (single-line), not a Textarea — no Textarea primitive exists
// in src/components/ui yet. Validation mirrors rejectRegistrationSchema
// exactly (rejectionReason: min 5, max 500 characters).

'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { XCircle } from 'lucide-react'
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
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/frontend/utils/cn'
import { useRejectRegistration } from '@/hooks/useRejectRegistration'
import { parseApiError } from '@/frontend/utils/errors'

interface RejectRegistrationActionProps {
  registrationId: number
  fullName: string
}

function validateReason(reason: string): string | undefined {
  const trimmed = reason.trim()
  if (!trimmed) return 'Rejection reason is required.'
  if (trimmed.length < 5) return 'Rejection reason must be at least 5 characters'
  if (trimmed.length > 500) return 'Rejection reason must not exceed 500 characters'
  return undefined
}

export function RejectRegistrationAction({
  registrationId,
  fullName,
}: RejectRegistrationActionProps) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | undefined>(undefined)
  const mutation = useRejectRegistration()

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (next) {
      setReason('')
      setError(undefined)
    }
  }

  function handleConfirm() {
    const validationError = validateReason(reason)
    if (validationError) {
      setError(validationError)
      return
    }

    mutation.mutate(
      { id: registrationId, input: { rejectionReason: reason.trim() } },
      {
        onSuccess: () => {
          toast.success('Registration rejected.')
          setOpen(false)
        },
        onError: (err) => {
          toast.error(parseApiError(err).message)
        },
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        type="button"
        className={cn(buttonVariants({ variant: 'destructive', size: 'sm' }))}
      >
        <XCircle /> Reject
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reject this registration?</DialogTitle>
          <DialogDescription>
            Provide a reason for rejecting {fullName}&apos;s registration.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          <Label htmlFor="reject-reason">Rejection Reason</Label>
          <Input
            id="reject-reason"
            name="rejectionReason"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value)
              if (error) setError(undefined)
            }}
            disabled={mutation.isPending}
            aria-invalid={!!error}
            aria-describedby={error ? 'reject-reason-error' : undefined}
          />
          {error && (
            <p id="reject-reason-error" role="alert" className="text-xs text-destructive">
              {error}
            </p>
          )}
        </div>

        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? 'Rejecting…' : 'Reject'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}