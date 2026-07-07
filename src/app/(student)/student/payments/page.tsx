import type { Metadata } from 'next';
import { StudentPaymentsPageContent } from '@/components/student/payments/StudentPaymentsPageContent';

export const metadata: Metadata = {
  title: 'My Payments',
};

export default function StudentPaymentsPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-foreground">My Payments</h2>
      <StudentPaymentsPageContent />
    </div>
  );
}
