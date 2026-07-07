import type { Metadata } from 'next';
import { StudentReceiptsPageContent } from '@/components/student/receipts/StudentReceiptsPageContent';

export const metadata: Metadata = {
  title: 'My Receipts',
};

export default function StudentReceiptsPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-foreground">My Receipts</h2>
      <StudentReceiptsPageContent />
    </div>
  );
}
