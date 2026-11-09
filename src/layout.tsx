import { useId, useState, type CSSProperties, type ElementType, type HTMLAttributes, type ReactNode } from 'react';
import { cx } from './cx.js';
import { Icon, type IconName } from './icons.js';

/* Layout: the spacing and grouping apps would otherwise write as inline styles. */

/** Canopy's spacing steps, matching --cn-space-1 to --cn-space-8 (4px to 32px). */
export type Space = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

const gapOf = (gap: Space) => (gap === 0 ? '0' : `var(--cn-space-${gap})`);

interface FlowProps extends HTMLAttributes<HTMLElement> {
  /** A spacing step. Stack defaults to 5 (12px), Inline to 3 (8px). */
  gap?: Space;
  /** Render as another element, such as 'section', 'ul' or 'form'. */
  as?: ElementType;
}

export interface StackProps extends FlowProps {
  align?: 'stretch' | 'start' | 'center' | 'end';
}

/** Children in a column with an even gap. */
export function Stack({ gap = 5, align, as: As = 'div', className, style, ...rest }: StackProps) {
  return <As className={cx('cn-stack', className)} data-align={align} style={{ '--cn-gap': gapOf(gap), ...style } as CSSProperties} {...rest} />;
}

export interface InlineProps extends FlowProps {
  align?: 'center' | 'start' | 'end' | 'baseline' | 'stretch';
  /** between pushes the first and last child to the edges. */
  justify?: 'start' | 'center' | 'end' | 'between';
  /** Defaults to true, so a row of buttons wraps on a phone instead of running off the edge. */
  wrap?: boolean;
}

/** Children in a row with an even gap, centred on the cross axis. */
export function Inline({ gap = 3, align = 'center', justify, wrap = true, as: As = 'div', className, style, ...rest }: InlineProps) {
  return (
    <As
      className={cx('cn-inline', className)}
      data-align={align}
      data-justify={justify}
      data-wrap={wrap ? undefined : 'false'}
      style={{ '--cn-gap': gapOf(gap), ...style } as CSSProperties}
      {...rest}
    />
  );
}

export interface GridProps extends FlowProps {
  /** The narrowest a column may get before the grid drops a column. Defaults to 180px. */
  min?: number;
}

/** As many equal columns as fit, each at least `min` wide. Fields in a form, cards in a gallery. */
export function Grid({ gap = 5, min = 180, as: As = 'div', className, style, ...rest }: GridProps) {
  return <As className={cx('cn-grid', className)} style={{ '--cn-gap': gapOf(gap), '--cn-grid-min': `${min}px`, ...style } as CSSProperties} {...rest} />;
}

export interface SectionProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title: ReactNode;
  /** A quiet count after the title, such as the number of items. */
  count?: ReactNode;
  /** Controls at the end of the heading, such as an Add button. */
  action?: ReactNode;
  /** A line under the heading. */
  description?: ReactNode;
  /** h2 for a part of the page, h3 for a smaller group inside one. */
  level?: 2 | 3;
  /** small: a compact heading with a hairline under it, for groups in a list. */
  size?: 'md' | 'sm';
}

/** A titled part of a page. The heading labels the section, so screen readers can jump between them. */
export function Section({ title, count, action, description, level = 2, size = 'md', className, children, ...rest }: SectionProps) {
  const id = useId();
  const H = `h${level}` as 'h2' | 'h3';
  return (
    <section className={cx('cn-section', className)} data-size={size} aria-labelledby={id} {...rest}>
      <div className="cn-section-head">
        <H id={id} className={cx('cn-section-title', size === 'md' && 'cn-display')}>
          {title}
          {count !== undefined && count !== null ? <span className="cn-section-count">{count}</span> : null}
        </H>
        {action ? <div className="cn-section-action">{action}</div> : null}
      </div>
      {description ? <p className="cn-section-description">{description}</p> : null}
      {children}
    </section>
  );
}

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Lift the border toward the accent on hover, for a card that opens something. */
  interactive?: boolean;
}

/** A bordered surface for one item: a board card, a job, a file. Put a real link or button inside it to make it act. */
export function Card({ interactive, className, ...rest }: CardProps) {
  return <div className={cx('cn-card', className)} data-interactive={interactive ? 'true' : undefined} {...rest} />;
}

export interface EmptyStateProps {
  icon?: IconName;
  title: ReactNode;
  children?: ReactNode;
  /** A button or link that fills the space, such as "Add the first one". */
  action?: ReactNode;
  className?: string;
}

/** What a list or page shows when it has nothing in it yet: what goes here, and how to start. */
export function EmptyState({ icon, title, children, action, className }: EmptyStateProps) {
  return (
    <div className={cx('cn-empty', className)}>
      {icon ? (
        <span className="cn-empty-icon" aria-hidden="true">
          <Icon name={icon} size={20} />
        </span>
      ) : null}
      <p className="cn-empty-title">{title}</p>
      {children ? <div className="cn-empty-text">{children}</div> : null}
      {action ? <div className="cn-empty-action">{action}</div> : null}
    </div>
  );
}

export interface DisclosureProps {
  /** What the row is, such as a job title. */
  title: ReactNode;
  /** A short second line, such as dates or a count. */
  meta?: ReactNode;
  /** Something before the title inside the button, such as an icon. Not interactive. */
  lead?: ReactNode;
  /** Buttons beside the row (move, delete). Kept outside the toggle so each stays its own control. */
  actions?: ReactNode;
  /** Controlled: whether it is open. Leave it out to let the row keep its own state. Pick one for the row's life. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** sm for a dense list inside another disclosure, such as the bullets of a job. */
  size?: 'sm' | 'md';
  /**
   * What shows under the row while it is open. Not rendered while closed, so a long list of rows
   * stays light; keep anything typed in it in state above the row, or save it, before it closes.
   */
  children?: ReactNode;
  className?: string;
}

/**
 * A row that opens to show more under it. Several in a column make an accordion: pass
 * `open` and `onOpenChange` to keep one open at a time. The toggle is a real button with
 * aria-expanded, so Enter and Space work and screen readers say whether it is open.
 */
export function Disclosure({ title, meta, lead, actions, open, defaultOpen = false, onOpenChange, size = 'md', children, className }: DisclosureProps) {
  const [own, setOwn] = useState(defaultOpen);
  const shown = open ?? own;
  const id = useId();
  const toggle = () => {
    // Kept in step even while controlled, so a row that stops being controlled carries on from where it was.
    setOwn(!shown);
    onOpenChange?.(!shown);
  };
  return (
    <div className={cx('cn-disclosure', className)} data-open={shown ? 'true' : 'false'} data-size={size}>
      <div className="cn-disclosure-head">
        <button type="button" className="cn-disclosure-toggle" aria-expanded={shown} aria-controls={id} onClick={toggle}>
          <span className="cn-disclosure-chevron" aria-hidden="true">
            <Icon name="chevronRight" size={size === 'sm' ? 14 : 16} />
          </span>
          {lead}
          <span className="cn-disclosure-text">
            <span className="cn-disclosure-title">{title}</span>
            {meta ? <span className="cn-disclosure-meta">{meta}</span> : null}
          </span>
        </button>
        {actions ? <span className="cn-disclosure-actions">{actions}</span> : null}
      </div>
      <div id={id} className="cn-disclosure-body" hidden={!shown}>
        {shown ? children : null}
      </div>
    </div>
  );
}
