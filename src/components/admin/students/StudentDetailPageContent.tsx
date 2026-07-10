// src/components/admin/students/StudentDetailPageContent.tsx
//
// Single owner of useStudent(id) for the student detail page. Distinguishes
// a 404 (student not found / bad id) from other failures via
// parseApiError()'s status field — DashboardPageContent's plain
// `error instanceof Error` check can't make that distinction since
// AxiosError.message is a generic string, not the backend's actual message.
//
// "Back to Students" stays mounted across loading/error/loaded states so
// the page chrome doesn't shift — only the content below it swaps.

'use client';

import Link from 'next/link';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/frontend/utils/cn';
import { parseApiError } from '@/frontend/utils/errors';
import { useStudent } from '@/hooks/useStudent';
import { StudentProfileCard } from './StudentProfileCard';
import { StudentBatchCard } from './StudentBatchCard';
import { StudentDetailSkeleton } from './skeletons/StudentDetailSkeleton';
import { ResetStudentPasswordAction } from './ResetStudentPasswordAction';
import { EditStudentAction } from './EditStudentAction';
import { StudentStatusAction } from './StudentStatusAction';
import { AssignBatchAction } from './AssignBatchAction';

interface StudentDetailPageContentProps {
  studentId: number;
}

export function StudentDetailPageContent({ studentId }: StudentDetailPageContentProps) {
  const { data, isPending, isError, error, refetch, isFetching } = useStudent(studentId);

  const backLink = (
    <Link href="/students" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}>
      <ArrowLeft /> Back to Students
    </Link>
  );

  // ── Loading ──────────────────────────────────────────────────────────
  if (isPending) {
    return (
      <div className="space-y-4">
        {backLink}
        <StudentDetailSkeleton />
      </div>
    );
  }

  // ── Error ────────────────────────────────────────────────────────────
  if (isError) {
    const { message, status } = parseApiError(error);

    // getStudentService throws Errors.NOT_FOUND('Student') when the id
    // doesn't resolve to a real student — distinct empty-state copy rather
    // than the generic retry panel, since retrying won't help here.
    if (status === 404) {
      return (
        <div className="space-y-4">
          {backLink}
          <div className="rounded-lg border border-border bg-card p-6 text-center">
            <p className="text-sm font-medium text-foreground">Student not found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              This student may have been removed, or the link is incorrect.
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {backLink}
        <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
          <p className="text-sm font-medium text-foreground">Couldn&apos;t load this student</p>
          <p className="mt-1 text-sm text-muted-foreground">{message}</p>
          <Button
            variant="default"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="mt-4"
          >
            <RefreshCw className={isFetching ? 'animate-spin' : undefined} />
            {isFetching ? 'Retrying…' : 'Retry'}
          </Button>
        </div>
      </div>
    );
  }

  // ── Loaded ───────────────────────────────────────────────────────────
  return (
    <div className="space-y-4">
      {backLink}

      <div className="flex flex-wrap items-center gap-2">
        <EditStudentAction student={data} />
        <StudentStatusAction studentId={data.id} status={data.user.status} />
        <AssignBatchAction student={data} />
        <ResetStudentPasswordAction studentId={data.id} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <StudentProfileCard student={data} />
        <StudentBatchCard student={data} />
      </div>
    </div>
  );
}