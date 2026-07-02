// src/components/admin/sports/EditSportAction.tsx

'use client'

import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Pencil } from 'lucide-react'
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
import { Alert, AlertDescription } from '@/components/ui/alert'
import { cn } from '@/frontend/utils/cn'
import { useUpdateSport } from '@/hooks/useUpdateSport'
import { parseApiError } from '@/frontend/utils/errors'
import type { SportListItem, UpdateSportInput } from '@/frontend/types/sport'

interface EditSportActionProps {
  sport: SportListItem
}

interface FormValues {
  name: string
  description: string
}

interface FieldErrors {
  name?: string
  description?: string
}

// Mirrors updateSportSchema in src/lib/validators/sport.ts exactly -- same
// field limits -- so the form rejects invalid input before it ever reaches
// the API.
function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {}

  const name = values.name.trim()
  if (name && (name.length < 2 || name.length > 100)) {
    if (name.length < 2) {
      errors.name = 'Sport name must be at least 2 characters'
    } else if (name.length > 100) {
      errors.name = 'Sport name must not exceed 100 characters'
    }
  }

  if (values.description.trim().length > 500) {
    errors.description = 'Description must not exceed 500 characters'
  }

  return errors
}

export function EditSportAction({ sport }: EditSportActionProps) {
  const [open, setOpen] = useState(false)
  const [values, setValues] = useState<FormValues>({
    name: sport.name,
    description: sport.description || '',
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const mutation = useUpdateSport()
  const dialogOpenRef = useRef(false)

  useEffect(() => {
    dialogOpenRef.current = open
  }, [open])

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (next) {
      setValues({
        name: sport.name,
        description: sport.description || '',
      })
      setErrors({})
      setFormError(null)
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target
    setValues((prev) => ({ ...prev, [name]: value }))
    if (errors[name as keyof FieldErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }))
    }
    if (formError) setFormError(null)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const fieldErrors = validate(values)
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors)
      return
    }

    const input: UpdateSportInput = {}
    if (values.name.trim() !== sport.name) {
      input.name = values.name.trim()
    }
    if ((values.description.trim() || null) !== sport.description) {
      input.description = values.description.trim() || null
    }

    if (Object.keys(input).length === 0) {
      toast.info('No changes made.')
      return
    }

    mutation.mutate(
      { id: sport.id, input },
      {
        onSuccess: () => {
          toast.success('Sport updated successfully.')
          if (dialogOpenRef.current) {
            setOpen(false)
          }
        },
        onError: (err) => {
          const error = parseApiError(err)
          if (error.code === 'ALREADY_EXISTS') {
            setFormError('A sport with this name already exists.')
          } else {
            setFormError(error.message)
          }
          toast.error(error.message)
        },
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger type="button" className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}>
        <Pencil /> Edit
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Sport</DialogTitle>
          <DialogDescription>
            Update the sport details.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <Alert variant="destructive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="edit-name">Sport Name</Label>
            <Input
              id="edit-name"
              name="name"
              value={values.name}
              onChange={handleChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? 'edit-name-error' : undefined}
            />
            {errors.name && (
              <p id="edit-name-error" role="alert" className="text-xs text-destructive">
                {errors.name}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-description">Description</Label>
            <Input
              id="edit-description"
              name="description"
              value={values.description}
              onChange={handleChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.description}
              aria-describedby={errors.description ? 'edit-description-error' : undefined}
            />
            {errors.description && (
              <p id="edit-description-error" role="alert" className="text-xs text-destructive">
                {errors.description}
              </p>
            )}
          </div>

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving…' : 'Update Sport'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}