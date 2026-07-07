import type { Metadata } from 'next';
import { StudentFeesPageContent } from '@/components/student/fees/StudentFeesPageContent';

export const metadata: Metadata = {
  title: 'My Fees',
};

export default function StudentFeesPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-foreground">My Fees</h2>
      <StudentFeesPageContent />
    </div>
  );
}
