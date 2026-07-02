// src/components/admin/sports/SportStatusAction.tsx

'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { CheckCircle2, XCircle } from 'lucide-react'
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
import { useUpdateSportStatus } from '@/hooks/useUpdateSportStatus'
import { parseApiError } from '@/frontend/utils/errors'

interface SportStatusActionProps {
  sportId: number
  isActive: boolean
}

export function SportStatusAction({ sportId, isActive }: SportStatusActionProps) {
  const [open, setOpen] = useState(false)
  const mutation = useUpdateSportStatus()

  const targetIsActive = !isActive
  const actionLabel = isActive ? 'Deactivate' : 'Activate'

  function handleConfirm() {
    mutation.mutate(
      { id: sportId, input: { isActive: targetIsActive } },
      {
        onSuccess: () => {
          toast.success(
            targetIsActive ? 'Sport activated.' : 'Sport deactivated.',
          )
          setOpen(false)
        },
        onError: (err) => {
          toast.error(parseApiError(err).message)
        },
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        type="button"
        className={cn(
          buttonVariants({
            variant: isActive ? 'destructive' : 'outline',
            size: 'sm',
          }),
        )}
      >
        {isActive ? <XCircle /> : <CheckCircle2 />}
        {actionLabel}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{actionLabel} this sport?</DialogTitle>
          <DialogDescription>
            {isActive
              ? 'The sport will be marked as inactive.'
              : 'The sport will be marked as active.'}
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
  )
}