import type { PageInfo } from '../types/api';
import { Button } from './Button';

interface PaginationProps {
  pageInfo: PageInfo;
  onPageChange: (page: number) => void;
}

// Previous and Next controls. Nothing is shown when everything fits on one page.
export function Pagination({ pageInfo, onPageChange }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(pageInfo.total / pageInfo.pageSize));
  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3">
      <Button onClick={() => onPageChange(pageInfo.page - 1)} disabled={pageInfo.page <= 1}>
        Previous
      </Button>
      <p aria-live="polite" className="text-sm text-ink-muted">
        {`Page ${pageInfo.page} of ${totalPages}`}
      </p>
      <Button onClick={() => onPageChange(pageInfo.page + 1)} disabled={pageInfo.page >= totalPages}>
        Next
      </Button>
    </nav>
  );
}
