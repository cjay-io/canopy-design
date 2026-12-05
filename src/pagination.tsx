import { Button } from './components.js';

export interface PaginationProps {
  /** Current page (1-based). */
  page: number;
  /** Total known pages. Zero or an invalid count hides the navigation. */
  pageCount: number;
  /** Requests a different page. The app commits the new page when ready. */
  onPageChange: (page: number) => void;
  /** Name of the navigation landmark. */
  label?: string;
  previousLabel?: string;
  nextLabel?: string;
  /** Include the visible number in the accessible name. */
  getPageLabel?: (page: number) => string;
}

function visiblePages(current: number, count: number) {
  const candidates = [...new Set([1, current - 1, current, current + 1, count])]
    .filter((page) => page >= 1 && page <= count)
    .sort((a, b) => a - b);

  return candidates.flatMap((page, index) => {
    const previous = candidates[index - 1];
    if (previous === undefined || page - previous === 1) return [{ page, gap: false }];
    return [{ page: previous + 1, gap: page - previous > 2 }, { page, gap: false }];
  });
}

/** Controlled navigation for a known collection whose results update in place. */
export function Pagination({
  page,
  pageCount,
  onPageChange,
  label = 'Pagination',
  previousLabel = 'Previous page',
  nextLabel = 'Next page',
  getPageLabel = (number) => `Page ${number}`,
}: PaginationProps) {
  if (!Number.isSafeInteger(pageCount) || pageCount < 1) return null;

  const current = Number.isSafeInteger(page) ? Math.min(pageCount, Math.max(1, page)) : 1;

  function pageButton(target: number, name: string, icon?: 'chevronLeft' | 'chevronRight') {
    const isCurrent = target === current;
    const unavailable = isCurrent || target < 1 || target > pageCount;
    // Keep a focused button mounted and focused when it becomes unavailable.
    return (
      <Button
        className="cn-pagination-button"
        icon={icon}
        aria-label={name}
        aria-current={isCurrent ? 'page' : undefined}
        aria-disabled={unavailable || undefined}
        tabIndex={unavailable ? -1 : undefined}
        onClick={unavailable ? undefined : () => onPageChange(target)}
      >
        {icon ? null : target}
      </Button>
    );
  }

  return (
    <nav className="cn-pagination" aria-label={label}>
      <ul className="cn-pagination-list">
        <li>{pageButton(current - 1, previousLabel, 'chevronLeft')}</li>
        {visiblePages(current, pageCount).map(({ page: number, gap }) => gap ? (
          <li key={`gap-${number}`} aria-hidden="true" className="cn-pagination-gap">…</li>
        ) : (
          <li key={number}>{pageButton(number, getPageLabel(number))}</li>
        ))}
        <li>{pageButton(current + 1, nextLabel, 'chevronRight')}</li>
      </ul>
    </nav>
  );
}
