import { useRef, type HTMLAttributes, type ReactNode, type RefObject } from 'react';
import { IconButton, statusIconFor, type StatusTone } from './components.js';
import { Icon } from './icons.js';
import { cx } from './cx.js';

type Dismissal = {
  onDismiss: () => void;
  /** Name the message being dismissed, especially when several banners are shown. */
  dismissLabel: string;
  /** A surviving, enabled focus target outside this banner. */
  dismissFocusRef: RefObject<HTMLElement | null>;
} | {
  onDismiss?: never;
  dismissLabel?: never;
  dismissFocusRef?: never;
};

export type BannerProps = Omit<HTMLAttributes<HTMLDivElement>, 'role' | 'aria-live' | 'aria-atomic'> & Dismissal & {
  tone?: StatusTone;
  heading?: ReactNode;
  /** A named Button or link. Keep interactive controls out of the message body when announcing. */
  action?: ReactNode;
  /** Mount an empty banner first, then update its message when a dynamic event arrives. */
  announcement?: 'off' | 'polite' | 'assertive';
};

/** Persistent page feedback; static unless announcement is explicitly enabled. */
export function Banner({
  tone = 'info', heading, children, action, announcement = 'off',
  onDismiss, dismissLabel, dismissFocusRef, className, ...rest
}: BannerProps) {
  const container = useRef<HTMLDivElement>(null);
  const populated = [heading, children].some((value) => value != null && value !== false && value !== '');
  const live = announcement !== 'off';

  function dismiss() {
    // Check before the controlled callback can remove the focused control.
    const restore = container.current?.contains(container.current.ownerDocument.activeElement);
    onDismiss?.();
    if (restore) dismissFocusRef?.current?.focus({ preventScroll: true });
  }

  return (
    <div {...rest} ref={container} className={cx('cn-notice', 'cn-banner', className)} data-tone={tone} data-empty={!populated || undefined}>
      {populated ? <Icon name={statusIconFor(tone)!} size={16} className="cn-banner-icon" /> : null}
      <div className="cn-banner-message" role={live ? (announcement === 'assertive' ? 'alert' : 'status') : undefined}
        aria-atomic={live ? true : undefined}>
        {heading != null && heading !== false && heading !== '' ? <div className="cn-banner-heading">{heading}</div> : null}
        {children != null && children !== false && children !== '' ? <div>{children}</div> : null}
      </div>
      {populated && action ? <div className="cn-banner-action">{action}</div> : null}
      {populated && onDismiss ? <IconButton className="cn-banner-dismiss" icon="close" label={dismissLabel} onClick={dismiss} /> : null}
    </div>
  );
}
