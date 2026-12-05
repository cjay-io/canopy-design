import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { ControlSize } from './components.js';
import { cx } from './cx.js';
import { Icon, type IconName } from './icons.js';
import { ConfirmDialog } from './overlays.js';
import { useConfirmStyle, type ConfirmStyle } from './theme.js';

/*
 * Canopy's signature pieces: tiles that tilt when they are chosen, done or yours; a destructive
 * button that is held instead of asking "Are you sure?"; an undo card with a draining tile; and a
 * switch with a real middle choice.
 */

/* Tiles */

export interface LeadTileProps {
  /** One or two letters, or a small icon. */
  children: ReactNode;
  /** The tile's color, such as a tag color. Darkened enough to keep white text readable. Leave it out for the accent. */
  color?: string;
  className?: string;
}

/** The colored tile at the start of a Row. It tilts when its row is hovered, selected or current. Decorative: the row's title names the thing. */
export function LeadTile({ children, color, className }: LeadTileProps) {
  return (
    <span className={cx('cn-lead-tile', className)} style={color ? ({ '--cn-lead': color } as React.CSSProperties) : undefined} aria-hidden="true">
      {children}
    </span>
  );
}

export interface CountTileProps {
  /** The number shown on the tile. */
  children: ReactNode;
  /** What screen readers hear instead, such as "5 projects". */
  label: string;
  className?: string;
}

/** A tilted accent tile with a count in the display face, for beside a page title: PageHeader's badge. */
export function CountTile({ children, label, className }: CountTileProps) {
  return (
    <span className={cx('cn-count-tile', className)}>
      <span aria-hidden="true">{children}</span>
      <span className="cn-visually-hidden">{label}</span>
    </span>
  );
}

/* Hold to confirm */

export interface HoldButtonProps {
  /** What the button does, named for the action: "Delete project". */
  children: string;
  /** The question the dialog asks when Canopy falls back to one: "Delete this project?". */
  question: string;
  /** What happens, for the dialog: "Its 14 files go to the bin for 30 days." */
  detail?: ReactNode;
  onConfirm: () => void;
  /** Forces how this button asks. Leave it out to follow the Canopy root's confirmStyle (hold by default). */
  confirm?: ConfirmStyle;
  /** How long to hold, in milliseconds. Defaults to 1200, the --cn-hold-duration token. */
  duration?: number;
  size?: ControlSize;
  icon?: IconName;
  disabled?: boolean;
  className?: string;
}

/**
 * A destructive action confirmed by pressing and holding instead of an "Are you sure?" dialog.
 * The fill sweeps across while held; letting go early cancels. Space and Enter hold it too.
 * Set confirm="dialog" here, or confirmStyle="dialog" on Canopy, to ask with the classic dialog.
 */
export function HoldButton({ children, question, detail, onConfirm, confirm, duration = 1200, size = 'md', icon = 'trash', disabled, className }: HoldButtonProps) {
  const preferred = useConfirmStyle();
  const style = confirm ?? preferred;
  const [holding, setHolding] = useState(false);
  const [asking, setAsking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hintId = useId();

  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };
  const start = () => {
    if (disabled || timer.current) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setHolding(false);
      onConfirm();
    }, duration);
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const label = (
    <>
      <span className="cn-hold-icon" aria-hidden="true">
        <Icon name={icon} size={size === 'sm' ? 13 : 14} weight={2.2} />
      </span>
      <span className="cn-hold-text">{children}</span>
    </>
  );

  if (style === 'dialog') {
    return (
      <>
        <button type="button" className={cx('cn-hold', size === 'sm' && 'cn-hold-sm', className)} disabled={disabled} onClick={() => setAsking(true)}>
          {label}
        </button>
        <ConfirmDialog open={asking} onClose={() => setAsking(false)} onConfirm={onConfirm} title={question} confirmLabel={children} tone="danger">
          {detail}
        </ConfirmDialog>
      </>
    );
  }

  const isHoldKey = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter';
  return (
    <button
      type="button"
      className={cx('cn-hold', size === 'sm' && 'cn-hold-sm', className)}
      data-holding={holding ? 'true' : undefined}
      style={{ '--cn-hold-duration': `${duration}ms` } as React.CSSProperties}
      disabled={disabled}
      aria-describedby={hintId}
      onPointerDown={(e) => {
        if (e.button !== undefined && e.button !== 0) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        start();
      }}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
      onBlur={cancel}
      onKeyDown={(e) => {
        if (!isHoldKey(e)) return;
        e.preventDefault();
        if (!e.repeat) start();
      }}
      onKeyUp={(e) => {
        if (isHoldKey(e)) cancel();
      }}
      onClick={(e) => e.preventDefault()}
    >
      <span className="cn-hold-track" aria-hidden="true">
        <span className="cn-hold-fill" />
      </span>
      {label}
      <span id={hintId} className="cn-visually-hidden">
        Press and hold to confirm.
      </span>
    </button>
  );
}

/* Undo card */

export interface UndoCardProps {
  /** What just happened: "Archived 3 projects". */
  children: ReactNode;
  onUndo: () => void;
  /** Called when the time runs out without Undo. Remove the card then. */
  onDone: () => void;
  /** Milliseconds before it goes. Defaults to 7000, the --cn-undo-duration token. */
  duration?: number;
  undoLabel?: string;
  className?: string;
}

/**
 * A dark card that says what just happened and offers Undo while a tilted tile drains.
 * The clock pauses while the card is pointed at or has focus. It is a safety net after an
 * action someone chose or confirmed, never a replacement for confirming a destructive one.
 * Put it in a ToastRegion.
 */
export function UndoCard({ children, onUndo, onDone, duration = 7000, undoLabel = 'Undo', className }: UndoCardProps) {
  const [paused, setPaused] = useState({ pointer: false, focus: false });
  const left = useRef(duration);
  const since = useRef(0);
  const finished = useRef(false);
  const done = useRef(onDone);
  done.current = onDone;
  const isPaused = paused.pointer || paused.focus;

  useEffect(() => {
    if (isPaused || finished.current) return;
    since.current = Date.now();
    const t = setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      done.current();
    }, left.current);
    return () => {
      clearTimeout(t);
      left.current = Math.max(0, left.current - (Date.now() - since.current));
    };
  }, [isPaused]);

  return (
    <div
      className={cx('cn-toast', 'cn-undo', className)}
      role="status"
      data-paused={isPaused ? 'true' : undefined}
      style={{ '--cn-undo-duration': `${duration}ms` } as React.CSSProperties}
      onPointerEnter={() => setPaused((p) => ({ ...p, pointer: true }))}
      onPointerLeave={() => setPaused((p) => ({ ...p, pointer: false }))}
      onFocus={() => setPaused((p) => ({ ...p, focus: true }))}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused((p) => ({ ...p, focus: false }));
      }}
    >
      <span className="cn-toast-text">{children}</span>
      <button
        type="button"
        className="cn-undo-btn"
        onClick={() => {
          if (finished.current) return;
          finished.current = true;
          onUndo();
        }}
      >
        <span className="cn-undo-timer" aria-hidden="true" />
        {undoLabel}
      </button>
    </div>
  );
}

/* Three-way switch */

export interface TriSwitchProps<T extends string> {
  /** Required: what the switch sets, such as "Email digests". */
  label: string;
  value: T;
  /** Exactly three choices, from off to fully on: Off, Weekly, Daily. */
  options: readonly [{ value: T; label: string }, { value: T; label: string }, { value: T; label: string }];
  onChange: (value: T) => void;
  /** Shows the three choice names beside the switch. Defaults to true. */
  showLabels?: boolean;
  className?: string;
}

/**
 * A switch with a real middle choice. The thumb is a tile that tilts a little more at each step,
 * and the track fills partway for the middle. It is a radio group: Tab lands on the chosen stop
 * and the arrow keys move it.
 */
export function TriSwitch<T extends string>({ label, value, options, onChange, showLabels = true, className }: TriSwitchProps<T>) {
  const at = Math.max(0, options.findIndex((o) => o.value === value));
  const group = useRef<HTMLDivElement>(null);
  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = Math.min(2, Math.max(0, at + step));
    if (next === at) return;
    onChange(options[next]!.value);
    requestAnimationFrame(() => group.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus());
  }
  return (
    <div className={cx('cn-tri', className)}>
      <div ref={group} className="cn-tri-track" role="radiogroup" aria-label={label} data-at={at} onKeyDown={onKey}>
        <span className="cn-tri-thumb" aria-hidden="true" />
        {options.map((o, i) => (
          <button key={o.value} type="button" role="radio" aria-label={o.label} aria-checked={i === at} tabIndex={i === at ? 0 : -1} onClick={() => onChange(o.value)} />
        ))}
      </div>
      {showLabels ? (
        <span className="cn-tri-labels" aria-hidden="true">
          {options.map((o, i) => (
            <span key={o.value} data-on={i === at ? 'true' : undefined} onClick={() => onChange(o.value)}>
              {o.label}
            </span>
          ))}
        </span>
      ) : null}
    </div>
  );
}
