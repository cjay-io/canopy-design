import { type CSSProperties, type HTMLAttributes, type ReactNode, type TableHTMLAttributes } from 'react';
import { Avatar, IconButton } from './components.js';
import { cx } from './cx.js';

/* Showing data and progress: meters, bars, stats, steps, tables, loading, and conversation. */

export interface MeterProps {
  value: number;
  max: number;
  /** Required: what the bar measures, such as "Tasks done this week". */
  label: string;
  /** Show the label and the value above the bar. */
  showLabel?: boolean;
  /** The words for the value, such as "4 of 6". Defaults to "value of max". */
  valueText?: string;
  className?: string;
}

/** A flat accent bar for an amount of a known total. For a compact round one, use ProgressRing. */
export function Meter({ value, max, label, showLabel, valueText, className }: MeterProps) {
  const share = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const words = valueText ?? `${value} of ${max}`;
  return (
    <div className={cx('cn-meter', className)}>
      {showLabel ? (
        <div className="cn-meter-head" aria-hidden="true">
          <span>{label}</span>
          <span className="cn-meter-value">{words}</span>
        </div>
      ) : null}
      <div
        className="cn-meter-track"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={words}
      >
        <span className="cn-meter-fill" style={{ width: `${(share * 100).toFixed(1)}%` }} />
      </div>
    </div>
  );
}

export interface BarDatum {
  label: string;
  value: number;
  /** Shown under the bar instead of the label, such as "M" for Monday. */
  short?: string;
}

export interface BarChartProps {
  /** Required: what the chart shows, such as "Tasks done per day". */
  label: string;
  data: readonly BarDatum[];
  /** Height of the tallest bar in pixels. */
  height?: number;
  /** Words for one value, such as (v) => `${v} done`. */
  format?: (value: number) => string;
  className?: string;
}

/**
 * Accent columns for a short series, such as a week or a year by month. The numbers
 * are also in a hidden table, so a screen reader can read every value.
 */
export function BarChart({ label, data, height = 120, format = String, className }: BarChartProps) {
  const top = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure className={cx('cn-bars', className)} style={{ '--cn-bars-h': `${height}px` } as CSSProperties}>
      <div className="cn-bars-plot" aria-hidden="true">
        {data.map((d) => (
          <div key={d.label} className="cn-bars-col" title={`${d.label}: ${format(d.value)}`}>
            <span className="cn-bars-value">{d.value > 0 ? d.value : ''}</span>
            <span className="cn-bars-bar" style={{ height: `${(d.value / top) * 100}%` }} />
            <span className="cn-bars-label">{d.short ?? d.label}</span>
          </div>
        ))}
      </div>
      <table className="cn-visually-hidden">
        <caption>{label}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <th scope="row">{d.label}</th>
              <td>{format(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export interface StatProps {
  label: ReactNode;
  value: ReactNode;
  /** A small line under the number, such as "up 3 on last week". */
  detail?: ReactNode;
  /** Tint it with the accent, for the one number that matters most. */
  accent?: boolean;
}

/** One headline number with its label. Put several in <Tiles> for a row of KPIs. */
export function Stat({ label, value, detail, accent }: StatProps) {
  return (
    <div className="cn-stat" data-accent={accent ? 'true' : undefined}>
      <div className="cn-stat-label">{label}</div>
      <div className="cn-stat-value">{value}</div>
      {detail ? <div className="cn-stat-detail">{detail}</div> : null}
    </div>
  );
}

export interface StepsProps {
  /** Required: what the steps are for, such as "Weekly review". */
  label: string;
  steps: readonly ReactNode[];
  /** The index of the step the person is on. Earlier steps show as done. */
  current: number;
  className?: string;
}

/** Where someone is in a short series of steps: numbered, with done ones checked. */
export function Steps({ label, steps, current, className }: StepsProps) {
  return (
    <ol className={cx('cn-steps', className)} aria-label={label}>
      {steps.map((step, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'next';
        return (
          <li key={i} className="cn-step" data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
            <span className="cn-step-no" aria-hidden="true">
              {state === 'done' ? '✓' : i + 1}
            </span>
            <span className="cn-step-label">
              {step}
              {state === 'done' ? <span className="cn-visually-hidden"> (done)</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** A plain table with Canopy's hairlines. Use real <thead>, <th scope> and a <caption>. */
export function Table({ className, ...rest }: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="cn-table-wrap">
      <table className={cx('cn-table', className)} {...rest} />
    </div>
  );
}

export interface SpinnerProps {
  /** What is loading, such as "Loading tasks". Leave it out when nearby text already says so. */
  label?: string;
  size?: 'sm' | 'md';
}

/** A small turning ring for a wait under a few seconds. For a slow load, show Skeleton rows instead. */
export function Spinner({ label, size = 'md' }: SpinnerProps) {
  return (
    <span
      className={cx('cn-spinner', size === 'sm' && 'cn-spinner-sm')}
      {...(label ? { role: 'status', 'aria-label': label } : { 'aria-hidden': true })}
    />
  );
}

export interface SkeletonProps extends HTMLAttributes<HTMLSpanElement> {
  /** A width such as 120 or '60%'. */
  width?: number | string;
  height?: number;
  /** Several lines of text, the last one shorter. */
  lines?: number;
}

/** Grey shapes where content will be, so the page does not jump when it arrives. Hidden from screen readers. */
export function Skeleton({ width = '100%', height = 12, lines, className, style, ...rest }: SkeletonProps) {
  if (lines && lines > 1) {
    return (
      <span className={cx('cn-skeleton-lines', className)} aria-hidden="true" style={style} {...rest}>
        {Array.from({ length: lines }, (_, i) => (
          <span key={i} className="cn-skeleton" style={{ width: i === lines - 1 ? '60%' : width, height }} />
        ))}
      </span>
    );
  }
  return <span className={cx('cn-skeleton', className)} aria-hidden="true" style={{ width, height, ...style }} {...rest} />;
}

/* Conversation */

export interface BubbleProps {
  /** mine puts the bubble on the right in the accent tint. */
  from: 'mine' | 'theirs';
  /** Initials for the avatar beside it. */
  initials: string;
  /** Who said it, for screen readers, such as "You" or "Assistant". */
  author: string;
  children: ReactNode;
}

/** One message in a conversation. Put bubbles in a <Conversation>. */
export function Bubble({ from, initials, author, children }: BubbleProps) {
  return (
    <div className="cn-bubble-row" data-from={from}>
      <Avatar initials={initials} />
      <div className="cn-bubble">
        <span className="cn-visually-hidden">{author}: </span>
        {children}
      </div>
    </div>
  );
}

/** A column of bubbles. It is a log, so new messages are announced. */
export function Conversation({ label = 'Conversation', children, className }: { label?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cx('cn-conversation', className)} role="log" aria-label={label}>
      {children}
    </div>
  );
}

export interface SuggestionProps {
  title: ReactNode;
  detail?: ReactNode;
  /** Buttons such as "Add it" and "No thanks", while it is open. */
  actions?: ReactNode;
  /** What happened once someone answered, such as "Added". Replaces the actions. */
  outcome?: ReactNode;
  /** Indent it under the bubble that proposed it. */
  indent?: boolean;
  className?: string;
}

/** A proposed change someone accepts or turns down, from an assistant or an import. */
export function Suggestion({ title, detail, actions, outcome, indent, className }: SuggestionProps) {
  return (
    <div className={cx('cn-suggestion', className)} data-indent={indent ? 'true' : undefined} data-answered={outcome ? 'true' : undefined}>
      <div className="cn-suggestion-text">
        <span className="cn-suggestion-title">{title}</span>
        {detail ? <span className="cn-suggestion-detail">{detail}</span> : null}
      </div>
      {outcome ? <span className="cn-suggestion-outcome">{outcome}</span> : actions ? <div className="cn-suggestion-actions">{actions}</div> : null}
    </div>
  );
}

/* Reordering */

export interface ReorderButtonsProps {
  /** The item's name, for the buttons' labels: "Move Acme up". */
  name: string;
  index: number;
  count: number;
  onMove: (to: number) => void;
  /** Adds a delete button after the arrows. */
  onRemove?: () => void;
}

/** Up, down and an optional delete for one item in an ordered list. Works without dragging. */
export function ReorderButtons({ name, index, count, onMove, onRemove }: ReorderButtonsProps) {
  return (
    <span className="cn-reorder">
      <IconButton icon="arrowUp" label={`Move ${name} up`} disabled={index === 0} onClick={() => onMove(index - 1)} />
      <IconButton icon="arrowDown" label={`Move ${name} down`} disabled={index === count - 1} onClick={() => onMove(index + 1)} />
      {onRemove ? <IconButton icon="trash" label={`Delete ${name}`} onClick={onRemove} /> : null}
    </span>
  );
}
