import { forwardRef, type HTMLAttributes, type MouseEventHandler, type ReactNode } from 'react';
import { cx } from './cx.js';
import { Icon } from './icons.js';

/* Breadcrumbs: shows a user's place in a page hierarchy with real ancestor links and a clear current page. */

const CONTROL_CHARS = /[\u0000-\u001F\u007F]/;
const SAFE_RELATIVE = /^(?:\/(?![/\\])|\.\/|\.\.\/|\?|#)/;

function safeBreadcrumbHref(href?: string): string | null {
  if (typeof href !== 'string' || CONTROL_CHARS.test(href)) return null;
  const trimmed = href.trim();
  if (!trimmed) return null;
  if (SAFE_RELATIVE.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? trimmed : null;
  } catch {
    return null;
  }
}

export interface BreadcrumbItem {
  /** Stable key for list reconciliation. */
  key: string;
  /** Visible text for the hierarchy segment. */
  label: ReactNode;
  /** Destination URL (`https:`, `http:`, or safe relative path). Optional on the current page or unavailable ancestors. */
  href?: string;
  /** Marks this item as the current page. When omitted on all items, the final item is treated as current. */
  current?: boolean;
  /** Marks an unavailable or restricted ancestor. Renders non-interactively without a dead link. */
  disabled?: boolean;
  /** Optional click handler attached to rendered ancestor links for SPA routers. */
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}

export interface BreadcrumbsProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** Ordered hierarchy from root ancestor to current page. Empty list renders nothing. */
  items: readonly BreadcrumbItem[];
  /** Accessible name for the navigation landmark (`aria-label`). Defaults to `'Breadcrumb'`. */
  label?: string;
}

/**
 * Labelled navigation landmark (`<nav>`) with an ordered list of ancestor links and a non-interactive
 * current page (`aria-current="page"`). Plain React, SSR-safe, and wrapping on narrow viewports so
 * long paths remain readable without hiding destinations.
 */
export const Breadcrumbs = forwardRef<HTMLElement, BreadcrumbsProps>(function Breadcrumbs(
  { items, label = 'Breadcrumb', className, 'aria-label': ariaLabelProp, ...rest },
  ref,
) {
  if (items.length === 0) return null;

  let currentIndex = -1;
  for (let i = items.length - 1; i >= 0; i--) {
    if (items[i]!.current) {
      currentIndex = i;
      break;
    }
  }
  if (currentIndex === -1) currentIndex = items.length - 1;

  const resolvedAriaLabel = rest['aria-labelledby'] ? ariaLabelProp : (ariaLabelProp ?? label);

  return (
    <nav ref={ref} className={cx('cn-breadcrumbs', className)} aria-label={resolvedAriaLabel} {...rest}>
      <ol className="cn-breadcrumbs-list">
        {items.map((item, i) => {
          const isCurrent = i === currentIndex;
          const isLast = i === items.length - 1;
          const safeHref = !isCurrent && !item.disabled ? safeBreadcrumbHref(item.href) : null;

          return (
            <li key={item.key} className="cn-breadcrumbs-item">
              {isCurrent ? (
                <span className="cn-breadcrumb-current" aria-current="page">
                  {item.label}
                </span>
              ) : item.disabled ? (
                <span className="cn-breadcrumb-disabled" data-disabled="true">
                  {item.label}
                </span>
              ) : safeHref ? (
                <a className="cn-breadcrumb-link" href={safeHref} onClick={item.onClick}>
                  {item.label}
                </a>
              ) : (
                <span className="cn-breadcrumb-disabled" data-unavailable="true">
                  {item.label}
                </span>
              )}
              {!isLast && (
                <span className="cn-breadcrumbs-sep" aria-hidden="true">
                  <Icon name="chevronRight" size={14} />
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
});
