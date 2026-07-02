// src/components/admin/sports/CreateSportAction.tsx

'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Plus } from 'lucide-react'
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
import { useCreateSport } from '@/hooks/useCreateSport'
import { parseApiError } from '@/frontend/utils/errors'
import type { CreateSportInput } from '@/frontend/types/sport'

interface FormValues {
  name: string
  description: string
}

interface FieldErrors {
  name?: string
  description?: string
}

const EMPTY_VALUES: FormValues = {
  name: '',
  description: '',
}

// Mirrors createSportSchema in src/lib/validators/sport.ts exactly -- same
// field limits -- so the form rejects invalid input before it ever reaches
// the API.
function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {}

  const name = values.name.trim()
  if (!name) {
    errors.name = 'Sport name is required.'
  } else if (name.length < 2) {
    errors.name = 'Sport name must be at least 2 characters'
  } else if (name.length > 100) {
    errors.name = 'Sport name must not exceed 100 characters'
  }

  if (values.description.trim().length > 500) {
    errors.description = 'Description must not exceed 500 characters'
  }

  return errors
}

export function CreateSportAction() {
  const [open, setOpen] = useState(false)
  const [values, setValues] = useState<FormValues>(EMPTY_VALUES)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const mutation = useCreateSport()

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (next) {
      setValues(EMPTY_VALUES)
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

    const input: CreateSportInput = {
      name: values.name.trim(),
      description: values.description.trim() || null,
    }

    mutation.mutate(input, {
      onSuccess: () => {
        toast.success('Sport created successfully.')
        setOpen(false)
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
    })
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger type="button" className={cn(buttonVariants({ variant: 'default', size: 'sm' }))}>
        <Plus /> Create Sport
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create Sport</DialogTitle>
          <DialogDescription>
            Add a new sport to the system.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <Alert variant="destructive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="create-name">Sport Name</Label>
            <Input
              id="create-name"
              name="name"
              value={values.name}
              onChange={handleChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? 'create-name-error' : undefined}
            />
            {errors.name && (
              <p id="create-name-error" role="alert" className="text-xs text-destructive">
                {errors.name}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="create-description">Description</Label>
            <Input
              id="create-description"
              name="description"
              value={values.description}
              onChange={handleChange}
              disabled={mutation.isPending}
              aria-invalid={!!errors.description}
              aria-describedby={errors.description ? 'create-description-error' : undefined}
            />
            {errors.description && (
              <p id="create-description-error" role="alert" className="text-xs text-destructive">
                {errors.description}
              </p>
            )}
          </div>

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Creating…' : 'Create Sport'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}