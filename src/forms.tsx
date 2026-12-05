import { forwardRef, useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Button, type ButtonProps, type ControlSize } from './components.js';
import { cx } from './cx.js';
import { Icon } from './icons.js';

/* More form controls: a switch, a labelled check, radios, search, file picking, copying and save state. */

export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  /** The visible label. It names the switch. */
  label: ReactNode;
  /** A line under the label that says what turning it on does. */
  hint?: ReactNode;
}

/** An on/off setting that takes effect at once. A real checkbox with role="switch". */
export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch({ label, hint, className, id, ...rest }, ref) {
  const auto = useId();
  const inputId = id ?? auto;
  const hintId = hint ? `${inputId}-hint` : undefined;
  return (
    <div className={cx('cn-toggle', className)}>
      <span className="cn-switch">
        <input ref={ref} id={inputId} type="checkbox" role="switch" aria-describedby={hintId} {...rest} />
        <span className="cn-switch-thumb" aria-hidden="true" />
      </span>
      <span className="cn-toggle-text">
        <label className="cn-toggle-label" htmlFor={inputId}>
          {label}
        </label>
        {hint ? (
          <span className="cn-hint" id={hintId}>
            {hint}
          </span>
        ) : null}
      </span>
    </div>
  );
});

export interface CheckboxFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  label: ReactNode;
  hint?: ReactNode;
}

/** Canopy's rounded-square check with a visible label beside it, for forms and settings. */
export function CheckboxField({ label, hint, className, id, ...rest }: CheckboxFieldProps) {
  const auto = useId();
  const inputId = id ?? auto;
  const hintId = hint ? `${inputId}-hint` : undefined;
  return (
    <div className={cx('cn-toggle', className)}>
      <span className="cn-check">
        <input type="checkbox" id={inputId} aria-describedby={hintId} {...rest} />
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
      <span className="cn-toggle-text">
        <label className="cn-toggle-label" htmlFor={inputId}>
          {label}
        </label>
        {hint ? (
          <span className="cn-hint" id={hintId}>
            {hint}
          </span>
        ) : null}
      </span>
    </div>
  );
}

export interface RadioOption<T extends string> {
  value: T;
  label: ReactNode;
  hint?: ReactNode;
  disabled?: boolean;
}

export interface RadioGroupProps<T extends string> {
  /** The question the group answers. It is the fieldset's legend. */
  label: ReactNode;
  value: T;
  options: readonly RadioOption<T>[];
  onChange: (value: T) => void;
  /** Defaults to a generated name. */
  name?: string;
  /** row lays short options side by side. */
  direction?: 'column' | 'row';
  className?: string;
}

/** A labelled set of native radios. For two to four short choices inside a toolbar, use Segmented. */
export function RadioGroup<T extends string>({ label, value, options, onChange, name, direction = 'column', className }: RadioGroupProps<T>) {
  const auto = useId();
  const group = name ?? auto;
  return (
    <fieldset className={cx('cn-radios', className)} data-direction={direction}>
      <legend className="cn-label">{label}</legend>
      <div className="cn-radios-list">
        {options.map((o) => {
          const id = `${group}-${o.value}`;
          return (
            <div key={o.value} className="cn-toggle">
              <span className="cn-radio">
                <input
                  type="radio"
                  id={id}
                  name={group}
                  value={o.value}
                  checked={o.value === value}
                  disabled={o.disabled}
                  aria-describedby={o.hint ? `${id}-hint` : undefined}
                  onChange={() => onChange(o.value)}
                />
              </span>
              <span className="cn-toggle-text">
                <label className="cn-toggle-label" htmlFor={id}>
                  {o.label}
                </label>
                {o.hint ? (
                  <span className="cn-hint" id={`${id}-hint`}>
                    {o.hint}
                  </span>
                ) : null}
              </span>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}

export interface SearchFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  /** Required: the box's accessible name, such as "Search tasks". */
  label: string;
  size?: ControlSize;
  /** Shows a clear button while the box has text. */
  onClear?: () => void;
}

/** A search box with the magnifier inside it. The label is for screen readers; the placeholder shows. */
export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(function SearchField({ label, onClear, size = 'md', className, placeholder, ...rest }, ref) {
  const hasText = rest.value !== undefined && rest.value !== '';
  return (
    <div className={cx('cn-search', size === 'sm' && 'cn-search-sm', className)}>
      <Icon name="search" size={size === 'sm' ? 14 : 16} className="cn-search-icon" />
      <input ref={ref} type="search" className={cx('cn-input', size === 'sm' && 'cn-input-sm')} aria-label={label} placeholder={placeholder ?? label} {...rest} />
      {onClear && hasText ? (
        <button type="button" className="cn-icon-btn cn-search-clear" aria-label="Clear search" title="Clear search" onClick={onClear}>
          <Icon name="close" size={size === 'sm' ? 13 : 14} />
        </button>
      ) : null}
    </div>
  );
});

export interface FileButtonProps extends Omit<ButtonProps, 'onChange' | 'onClick'> {
  /** What the picker takes, such as ".pdf,.docx". */
  accept?: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
}

/**
 * A button that opens the file picker. The input is a real one, hidden, and it
 * resets after each pick so choosing the same file twice still fires.
 */
export function FileButton({ accept, multiple, onFiles, icon = 'upload', children, ...rest }: FileButtonProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        hidden
        tabIndex={-1}
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = '';
          if (files.length) onFiles(files);
        }}
      />
      <Button icon={icon} onClick={() => input.current?.click()} {...rest}>
        {children}
      </Button>
    </>
  );
}

export interface CopyFieldProps {
  label: string;
  value: string;
  hint?: ReactNode;
  size?: ControlSize;
  /** Monospace text, for tokens and keys. */
  code?: boolean;
  className?: string;
}

/** A read-only value with a Copy button: an invite link, an API token shown once. */
export function CopyField({ label, value, hint, size = 'md', code, className }: CopyFieldProps) {
  const id = useId();
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      document.getElementById(id)?.focus();
      (document.getElementById(id) as HTMLInputElement | null)?.select();
    }
  }
  return (
    <div className={cx('cn-field', className)}>
      <label className="cn-label" htmlFor={id}>
        {label}
      </label>
      <div className="cn-copy">
        <input id={id} className={cx('cn-input', size === 'sm' && 'cn-input-sm', code && 'cn-code')} value={value} readOnly onFocus={(e) => e.currentTarget.select()} aria-describedby={hint ? `${id}-hint` : undefined} />
        <Button size={size} icon={copied ? 'check' : 'copy'} onClick={copy}>
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      {hint ? (
        <span className="cn-hint" id={`${id}-hint`}>
          {hint}
        </span>
      ) : null}
      <span className="cn-visually-hidden" aria-live="polite">
        {copied ? 'Copied' : ''}
      </span>
    </div>
  );
}

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

const SAVE_WORDS: Record<SaveState, string> = { idle: '', saving: 'Saving…', saved: 'Saved', error: 'Not saved' };

export interface SaveStatusProps {
  state: SaveState;
  /** Replaces the words for a state, such as { error: 'Offline. Saved on this device.' }. */
  words?: Partial<Record<SaveState, string>>;
  className?: string;
}

/** A quiet word near the title of a page that saves as you type. It is a live region, so changes are announced. */
export function SaveStatus({ state, words, className }: SaveStatusProps) {
  const text = words?.[state] ?? SAVE_WORDS[state];
  return (
    <span className={cx('cn-save', className)} data-state={state} role="status">
      {state === 'saved' ? <Icon name="check" size={14} weight={2.4} /> : null}
      {state === 'saving' ? <span className="cn-spinner cn-spinner-sm" aria-hidden="true" /> : null}
      {text}
    </span>
  );
}
