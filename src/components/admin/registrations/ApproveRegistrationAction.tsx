// src/components/admin/registrations/ApproveRegistrationAction.tsx
//
// Confirm dialog pattern matches SportStatusAction exactly.

'use client'

import { useState } from 'react'
import { toast } from 'sonner'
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
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/frontend/utils/cn'
import { useApproveRegistration } from '@/hooks/useApproveRegistration'
import { parseApiError } from '@/frontend/utils/errors'

interface ApproveRegistrationActionProps {
  registrationId: number
  fullName: string
}

export function ApproveRegistrationAction({
  registrationId,
  fullName,
}: ApproveRegistrationActionProps) {
  const [open, setOpen] = useState(false)
  const mutation = useApproveRegistration()

  function handleConfirm() {
    mutation.mutate(registrationId, {
      onSuccess: () => {
        toast.success('Registration approved.')
        setOpen(false)
      },
      onError: (err) => {
        toast.error(parseApiError(err).message)
      },
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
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
            {fullName} will be created as a student and assigned to their selected batch.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
          <Button type="button" onClick={handleConfirm} disabled={mutation.isPending}>
            {mutation.isPending ? 'Approving…' : 'Approve'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}