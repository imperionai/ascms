import type { Metadata } from 'next';
import { StudentReceiptDetailView } from '@/components/student/receipts/StudentReceiptDetailView';

export const metadata: Metadata = {
  title: 'Receipt Detail',
};

interface StudentReceiptDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function StudentReceiptDetailPage({
  params,
}: StudentReceiptDetailPageProps) {
  const { id } = await params;
  const receiptId = Number(id);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-foreground">Receipt Detail</h2>
      <StudentReceiptDetailView id={receiptId} />
    </div>
  );
}
