// src/components/reports/ExportButton.tsx
//
// CSV export trigger for a single report + its current filter state.
// GET /api/admin/reports/export returns raw text/csv with a
// Content-Disposition attachment header -- a plain anchor navigation is
// sufficient to trigger the browser's download and carries the auth
// cookie automatically (client.ts confirms withCredentials/cookie-based
// auth, which applies the same way to a same-origin anchor navigation).
//
// Styled via buttonVariants() rather than Button's render prop, same
// convention as this project's next/link navigation elements. This isn't
// a next/link (target is an API route, not an app route), but the same
// styling approach applies to any anchor-based action.

import { Download } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/frontend/utils/cn';
import { buildReportExportUrl } from '@/frontend/api/report';
import type { ExportReportParams } from '@/frontend/types/report';

interface ExportButtonProps {
  params: ExportReportParams;
  className?: string;
}

export function ExportButton({ params, className }: ExportButtonProps) {
  const href = buildReportExportUrl(params);
  const anchorClassName = cn(buttonVariants({ variant: 'outline', size: 'sm' }), className);
  const label = `Export ${params.report} report as CSV`;

  return React.createElement(
    'a',
    { href, download: true, className: anchorClassName, 'aria-label': label },
    React.createElement(Download),
    'Export CSV',
  );
}

import * as React from 'react';