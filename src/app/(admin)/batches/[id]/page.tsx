// src/app/(admin)/batches/[id]/page.tsx
//
// Batch Management detail route. Built from the established admin page
// convention (Metadata export, space-y-4 container, single h2 heading, no
// descriptive paragraph, no extra layout wrappers) -- same shape as
// app/(admin)/batches/page.tsx (Batch 7). Route param handling mirrors the
// async `params: Promise<{ id: string }>` pattern already used in
// src/app/api/admin/batches/[id]/route.ts -- parses to a number and hands
// off to BatchDetailPageContent, which owns all loading/error/404 display
// via useBatch's Number.isFinite(id) guard and parseApiError's 404 check.

import type { Metadata } from 'next';
import { BatchDetailPageContent } from '@/components/admin/batches/BatchDetailPageContent';

export const metadata: Metadata = {
  title: 'Batch Details | ASCMS Admin',
};

interface BatchDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function BatchDetailPage({ params }: BatchDetailPageProps) {
  const { id } = await params;
  const batchId = Number(id);

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold tracking-tight">Batch Details</h2>
      <BatchDetailPageContent batchId={batchId} />
    </div>
  );
}