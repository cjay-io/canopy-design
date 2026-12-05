import { forwardRef, type HTMLAttributes, type KeyboardEvent, type ReactNode, type SelectHTMLAttributes } from 'react';
import type { ControlSize } from './components.js';
import { cx } from './cx.js';

/* More controls: the segmented switch, a native select, the toast and key caps. */

export interface SegmentedProps<T extends string> {
  /** Required: what the group picks, such as "Layout". */
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  size?: ControlSize;
  className?: string;
}

/**
 * One track with the picked part raised. It is a radio group, so Tab lands on the
 * picked option and the arrow keys move the pick.
 */
export function Segmented<T extends string>({ label, value, options, onChange, size = 'md', className }: SegmentedProps<T>) {
  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const at = options.findIndex((o) => o.value === value);
    const next = options[(at + step + options.length) % options.length]!;
    onChange(next.value);
    const group = e.currentTarget;
    requestAnimationFrame(() => group?.querySelector<HTMLButtonElement>(`[data-value="${next.value}"]`)?.focus());
  }
  return (
    <div className={cx('cn-seg', size === 'sm' && 'cn-seg-sm', className)} role="radiogroup" aria-label={label} onKeyDown={onKey}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          data-value={o.value}
          aria-checked={o.value === value}
          tabIndex={o.value === value ? 0 : -1}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  size?: ControlSize;
}

/** A native select in Canopy's control shape. Give it a label or an aria-label. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({ size = 'md', className, ...rest }, ref) {
  return <select ref={ref} className={cx('cn-select', size === 'sm' && 'cn-select-sm', className)} {...rest} />;
});

export interface ToastProps extends HTMLAttributes<HTMLDivElement> {
  /** A button or two, such as Undo. */
  action?: ReactNode;
}

/** A dark pill near the bottom edge that says what just happened. */
export function Toast({ action, className, children, ...rest }: ToastProps) {
  return (
    <div className={cx('cn-toast', className)} role="status" {...rest}>
      <span className="cn-toast-text">{children}</span>
      {action}
    </div>
  );
}

/** A key cap, such as the K in ⌘K. */
export function Kbd({ className, ...rest }: HTMLAttributes<HTMLElement>) {
  return <kbd className={cx('cn-kbd', className)} {...rest} />;
}
