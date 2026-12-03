import { forwardRef, type AnchorHTMLAttributes, type ReactNode } from 'react';
import { cx } from './cx.js';

/* Attribution link: a small, quiet, app-neutral link for widgets, footers, server HTML and emails. */

const CONTROL_CHARS = /[\u0000-\u001F\u007F]/;
const SAFE_RELATIVE = /^(?:\/(?![/\\])|\.\/|\.\.\/|\?|#)/;
const INLINE_FONT = 'Figtree,system-ui,-apple-system,sans-serif';
const INLINE_COLOR = { light: '#60696D', dark: '#9AA4A8' } as const;

function safeAttributionHref(href: string): string | null {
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

function resolveRel(target?: string, rel?: string): string | undefined {
  const tokens = (rel ?? '').trim().split(/\s+/).filter(Boolean);
  if (target === '_blank') {
    for (const required of ['noopener', 'noreferrer']) {
      if (!tokens.includes(required)) tokens.push(required);
    }
  }
  return tokens.length > 0 ? tokens.join(' ') : undefined;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export interface AttributionLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  /** Destination URL supplied by the consuming app (`https:`, `http:`, or a safe relative path). */
  href: string;
  /** Visible link text supplied by the consuming app. You may pass `children` instead. */
  label?: ReactNode;
  /** Open in a new tab (`target="_blank"`) and ensure `rel` includes `noopener noreferrer`. */
  external?: boolean;
}

/**
 * A small, app-neutral attribution link styled with Canopy typography and muted text tokens so it
 * remains readable across light and dark themes and custom customer accents. Renders nothing when
 * given an unsafe URL or blank label.
 */
export const AttributionLink = forwardRef<HTMLAnchorElement, AttributionLinkProps>(function AttributionLink(
  { href, label, external, target, rel, className, children, ...rest },
  ref,
) {
  const safeHref = safeAttributionHref(href);
  const content = children ?? label;
  if (!safeHref || content === undefined || content === null || content === false || (typeof content === 'string' && content.trim() === '')) {
    return null;
  }
  const resolvedTarget = external ? '_blank' : target;
  const resolvedRel = resolveRel(resolvedTarget, rel);
  return (
    <a ref={ref} className={cx('cn-attribution', className)} href={safeHref} target={resolvedTarget} rel={resolvedRel} {...rest}>
      {content}
    </a>
  );
});

export interface AttributionLinkHtmlOptions {
  /** Destination URL supplied by the consuming app (`https:`, `http:`, or a safe relative path). */
  href: string;
  /** Visible link text supplied by the consuming app. Escaped as text, never raw HTML. */
  label: string;
  /** Open in a new tab (`target="_blank"`) and ensure `rel` includes `noopener noreferrer`. */
  external?: boolean;
  /** Optional `target` attribute. When `_blank`, `noopener noreferrer` is ensured in `rel`. */
  target?: string;
  /** Optional `rel` attribute tokens. */
  rel?: string;
  /** Extra CSS class names added alongside `cn-attribution`. */
  className?: string;
  /** Optional accessible name override (`aria-label`). */
  ariaLabel?: string;
  /**
   * Include Canopy inline typography and muted text color for environments without stylesheets
   * (such as HTML emails). Pass `true` or `'light'` for light surfaces, `'dark'` for dark surfaces.
   */
  inlineStyles?: boolean | 'light' | 'dark';
}

/**
 * Renders the same attribution link as an escaped HTML string for server-rendered pages and
 * outgoing HTML emails that do not use React. Returns an empty string for unsafe URLs or blank labels.
 */
export function attributionLinkHtml({
  href,
  label,
  external,
  target,
  rel,
  className,
  ariaLabel,
  inlineStyles,
}: AttributionLinkHtmlOptions): string {
  const safeHref = safeAttributionHref(href);
  if (!safeHref || typeof label !== 'string' || label.trim() === '') return '';
  const resolvedTarget = external ? '_blank' : target;
  const resolvedRel = resolveRel(resolvedTarget, rel);
  const attrs = [
    `class="${escapeHtml(cx('cn-attribution', className))}"`,
    `href="${escapeHtml(safeHref)}"`,
  ];
  if (resolvedTarget) attrs.push(`target="${escapeHtml(resolvedTarget)}"`);
  if (resolvedRel) attrs.push(`rel="${escapeHtml(resolvedRel)}"`);
  if (ariaLabel) attrs.push(`aria-label="${escapeHtml(ariaLabel)}"`);
  if (inlineStyles) {
    const scheme = inlineStyles === 'dark' ? 'dark' : 'light';
    const style = `font-family:${INLINE_FONT};font-size:12.5px;line-height:1.4;font-weight:500;color:${INLINE_COLOR[scheme]};text-decoration:underline;text-underline-offset:2px`;
    attrs.push(`style="${style}"`);
  }
  return `<a ${attrs.join(' ')}>${escapeHtml(label)}</a>`;
}
