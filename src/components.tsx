import {
  forwardRef,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { cx } from './cx.js';
import { NAV } from './color.js';
import { Icon, type IconName } from './icons.js';
import { useBrand } from './theme.js';

/* Brand */

export interface MarkProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/** The tilted accent tile (a rounded square, or a hexagon when the brand's shape is 'hexagon'). Shows the app's glyph (a letter or an inline SVG), or a check when it has none. */
export function Mark({ size = 'md', className }: MarkProps) {
  const { glyph, shape } = useBrand();
  const px = { sm: 12, md: 16, lg: 22 }[size];
  return (
    <span className={cx('cn-mark', `cn-mark-${size}`, className)} data-shape={shape === 'hexagon' ? 'hexagon' : undefined} aria-hidden="true">
      {glyph ?? <Icon name="check" size={px} weight={3.4} />}
    </span>
  );
}

export function Avatar({ initials, className, style }: { initials: string; className?: string; style?: CSSProperties }) {
  return (
    <span className={cx('cn-avatar', className)} style={style} aria-hidden="true">
      {initials.slice(0, 2).toUpperCase()}
    </span>
  );
}

/* Layout */

export interface AppShellProps {
  /** A `Sidebar`, drawn beside the work panel. Leave it out when the app uses `top`. */
  nav?: ReactNode;
  /** A `TopBar`, drawn above the work panel in place of a sidebar. Under 720px use a `TabBar` instead. */
  top?: ReactNode;
  aside?: ReactNode;
  asideLabel?: string;
  children: ReactNode;
}

/** Dark sidebar card (or a top bar), white work panel and an optional details panel. */
export function AppShell({ nav, top, aside, asideLabel = 'Details', children }: AppShellProps) {
  const content = (
    <>
      <main className="cn-shell-main">{children}</main>
      {aside ? (
        <aside className="cn-shell-aside" aria-label={asideLabel}>
          {aside}
        </aside>
      ) : null}
    </>
  );
  if (top) {
    return (
      <div className="cn-shell" data-top="true">
        {top}
        <div className="cn-shell-column">{content}</div>
      </div>
    );
  }
  return (
    <div className="cn-shell">
      {nav}
      {content}
    </div>
  );
}

export interface TopBarProps {
  /** The nav's accessible name. */
  label?: string;
  /** Where the mark and name lead. */
  homeHref: string;
  /** Right-hand area: buttons, a status link, an `AccountMenu variant="bar"`. */
  actions?: ReactNode;
  id?: string;
  className?: string;
  /** `TopBarItem`s. */
  children: ReactNode;
}

/**
 * A one-row dark bar for an app with a few top-level places: the mark and name as a home link, a nav of
 * links, and an actions area. It never wraps. Between 720px and 1100px the name hides and `TopBarLabel`s
 * shorten. Below 720px use a `TabBar`.
 */
export function TopBar({ label = 'Main', homeHref, actions, id, className, children }: TopBarProps) {
  const { name, label: stage } = useBrand();
  return (
    <header id={id} className={cx('cn-topbar', className)}>
      <a className="cn-topbar-home" href={homeHref}>
        <Mark size="md" />
        <span className="cn-topbar-name" aria-hidden="true">
          {name}
          {stage ? <> <span className="cn-brand-label">{stage}</span></> : null}
        </span>
        <span className="cn-visually-hidden">{`${name} home`}</span>
      </a>
      <nav className="cn-topbar-nav" aria-label={label}>
        {children}
      </nav>
      {actions ? <div className="cn-topbar-actions">{actions}</div> : null}
    </header>
  );
}

export interface TopBarItemProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  /** Marks the page you are on: aria-current and the accent tint. */
  current?: boolean;
}

export function TopBarItem({ current, className, ...rest }: TopBarItemProps) {
  return <a className={cx('cn-topbar-item', className)} aria-current={current ? 'page' : undefined} {...rest} />;
}

/** Text with a long and a short form. The short one shows between 720px and 1100px, such as "Helper" for "Ask the helper". */
export function TopBarLabel({ long, short }: { long: string; short: string }) {
  return (
    <>
      <span className="cn-topbar-long">{long}</span>
      <span className="cn-topbar-short">{short}</span>
    </>
  );
}

export interface SplitScreenProps {
  hero: ReactNode;
  children: ReactNode;
}

/** Dark hero card beside a white panel. Used for sign-in and simple landing pages. */
export function SplitScreen({ hero, children }: SplitScreenProps) {
  return (
    <div className="cn-split">
      <section className="cn-split-hero" aria-label="About">
        {hero}
      </section>
      <main className="cn-split-panel">{children}</main>
    </div>
  );
}

export function PageHeader({ title, badge, actions }: { title: ReactNode; badge?: ReactNode; actions?: ReactNode }) {
  return (
    <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
        <h1 className="cn-display cn-h1">{title}</h1>
        {badge}
      </div>
      {actions ? <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>{actions}</div> : null}
    </header>
  );
}

/* Sidebar */

export interface SidebarProps {
  label?: string;
  /** Extra controls beside the app name, such as a notifications button. */
  brandActions?: ReactNode;
  /** Makes the mark and name a link, usually to the app's home. */
  brandHref?: string;
  /** Controls under the name that stay put while the groups scroll, such as search. */
  top?: ReactNode;
  footer?: ReactNode;
  /**
   * On narrow screens (720px and under), shows only the mark, the name and a menu
   * button, and opens the rest as a panel floating over the page. Choosing an item,
   * Escape or a tap outside closes it.
   */
  collapsible?: boolean;
  id?: string;
  className?: string;
  children: ReactNode;
}

/** The dark sidebar card. The groups scroll between the top controls and the footer. */
export function Sidebar({ label = 'Main', brandActions, brandHref, top, footer, collapsible, id, className, children }: SidebarProps) {
  const { name, label: stage } = useBrand();
  const [open, setOpen] = useState(false);
  const panel = useId();
  const navRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  // The open phone menu floats over the page, so it closes like a popover: Escape (focus back on the
  // menu button) or a tap anywhere outside it.
  useEffect(() => {
    if (!collapsible || !open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    const onDown = (e: Event) => {
      if (!navRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [collapsible, open]);
  const brand = (
    <>
      <Mark size="md" />
      <span className="cn-nav-name">
        {name}
        {stage ? <> <span className="cn-brand-label">{stage}</span></> : null}
      </span>
    </>
  );
  return (
    <nav
      id={id}
      ref={navRef}
      className={cx('cn-nav', className)}
      aria-label={label}
      data-collapsible={collapsible || undefined}
      data-open={collapsible ? open : undefined}
      onClick={collapsible ? (e) => (e.target as Element).closest('a[href], button.cn-nav-item') && setOpen(false) : undefined}
    >
      <div className="cn-nav-brand">
        {brandHref ? (
          <a className="cn-nav-home" href={brandHref}>
            {brand}
          </a>
        ) : (
          brand
        )}
        {brandActions}
        {collapsible ? (
          <button ref={toggleRef} type="button" className="cn-icon-btn cn-nav-toggle" aria-expanded={open} aria-controls={panel} aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen((o) => !o)}>
            <Icon name={open ? 'close' : 'menu'} size={16} />
          </button>
        ) : null}
      </div>
      <div className="cn-nav-panel" id={panel}>
        {top ? <div className="cn-nav-top">{top}</div> : null}
        <div className="cn-nav-body">{children}</div>
        {footer ? <div className="cn-nav-foot">{footer}</div> : null}
      </div>
    </nav>
  );
}

export interface NavCalloutProps {
  title: ReactNode;
  /** A short line under the title. */
  children?: ReactNode;
  /** One button, such as an upgrade or a call to finish setup. */
  action?: ReactNode;
}

/** A small raised note in the sidebar, usually in the footer: a state, one line about it, and one action. */
export function NavCallout({ title, children, action }: NavCalloutProps) {
  return (
    <div className="cn-nav-callout">
      <div className="cn-nav-callout-title">{title}</div>
      {children ? <div className="cn-nav-callout-text">{children}</div> : null}
      {action}
    </div>
  );
}

export interface NavGroupProps {
  /** The group's heading. Without one the group is a plain run of items. */
  label?: string;
  /** A small control at the end of the heading, such as an IconButton that adds an item. */
  action?: ReactNode;
  children: ReactNode;
}

/** A labeled run of nav items. The label is a real heading, so screen readers can jump between groups. */
export function NavGroup({ label, action, children }: NavGroupProps) {
  const id = useId();
  if (!label) return <div className="cn-nav-group">{children}</div>;
  return (
    <section className="cn-nav-group" aria-labelledby={id}>
      <div className="cn-nav-head">
        <h2 id={id} className="cn-nav-label">
          {label}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** A list for nav items, when the items need list semantics or a row of their own. */
export function NavList({ className, ...rest }: HTMLAttributes<HTMLUListElement>) {
  return <ul className={cx('cn-nav-list', className)} {...rest} />;
}

export interface NavSearchProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'children'> {
  current?: boolean;
  /** The words in the box. Defaults to "Search". */
  children?: ReactNode;
}

/** A link shaped like a search box, for a search page or a search dialog. */
export function NavSearch({ current, children = 'Search', className, ...rest }: NavSearchProps) {
  return (
    <a className={cx('cn-nav-search', className)} aria-current={current ? 'page' : undefined} {...rest}>
      <Icon name="search" size={15} />
      <span className="cn-nav-text">{children}</span>
    </a>
  );
}

interface NavItemOwnProps {
  current?: boolean;
  /** A letter, number or icon name shown in the small tile. */
  glyph?: ReactNode;
  icon?: IconName;
  count?: ReactNode;
  /** A category color for the tile when the item is not current. */
  hue?: string;
  children: ReactNode;
}

export type NavItemProps = NavItemOwnProps & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'children'>;

export function NavItem({ current, glyph, icon, count, hue, children, className, ...rest }: NavItemProps) {
  const tileStyle = hue && !current ? { background: hue, color: NAV } : undefined;
  return (
    <a className={cx('cn-nav-item', className)} aria-current={current ? 'page' : undefined} {...rest}>
      <span className="cn-nav-icon" style={tileStyle} aria-hidden="true">
        {icon ? <Icon name={icon} size={12} weight={2.4} /> : glyph}
      </span>
      <span className="cn-nav-text">{children}</span>
      {count !== undefined && count !== null && count !== false && count !== '' ? <span className="cn-nav-count">{count}</span> : null}
    </a>
  );
}

/* Controls */

/** Shared height step for buttons, fields, selects, search, hold buttons and segmented controls: md (40px) or sm (32px). */
export type ControlSize = 'md' | 'sm';

export type ButtonVariant = 'primary' | 'secondary' | 'dark' | 'quiet' | 'danger';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ControlSize;
  icon?: IconName;
  block?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', icon, block, className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cx(
        'cn-btn',
        variant !== 'secondary' && `cn-btn-${variant}`,
        size === 'sm' && 'cn-btn-sm',
        block && 'cn-btn-block',
        className,
      )}
      {...rest}
    >
      {icon ? <Icon name={icon} size={size === 'sm' ? 14 : 16} weight={2.2} /> : null}
      {children}
    </button>
  );
});

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: IconName;
  /** Required: the button's accessible name. */
  label: string;
  /** primary fills it with the accent, for the one main action nearby. */
  variant?: 'quiet' | 'primary';
}

export function IconButton({ icon, label, variant = 'quiet', className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button type={type} className={cx('cn-icon-btn', variant === 'primary' && 'cn-icon-btn-primary', className)} aria-label={label} title={label} {...rest}>
      <Icon name={icon} size={17} />
    </button>
  );
}

export interface ChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> {
  pressed: boolean;
  onPressedChange?: (pressed: boolean) => void;
}

/** A filter toggle. Group several inside <Chips>. */
export function Chip({ pressed, onPressedChange, className, onClick, type = 'button', ...rest }: ChipProps) {
  return (
    <button
      type={type}
      className={cx('cn-chip', className)}
      aria-pressed={pressed}
      onClick={(e) => {
        onClick?.(e);
        onPressedChange?.(!pressed);
      }}
      {...rest}
    />
  );
}

export function Chips({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="cn-chips" role="group" aria-label={label}>
      {children}
    </div>
  );
}

export interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  /** The category color. Text and background tints are worked out from it. */
  color?: string;
}

export function Tag({ color, className, style, ...rest }: TagProps) {
  return <span className={cx('cn-tag', className)} style={{ ...(color ? { '--cn-tag': color } : {}), ...style } as CSSProperties} {...rest} />;
}

export type StatusTone = 'success' | 'warning' | 'info' | 'danger';
export type BadgeTone = 'accent' | 'neutral' | StatusTone;
export type NoticeTone = 'neutral' | 'accent' | StatusTone;

const STATUS_ICON: Record<StatusTone, IconName> = {
  success: 'check',
  warning: 'warning',
  info: 'info',
  danger: 'danger',
};

export function statusIconFor(tone: string): IconName | undefined {
  return tone in STATUS_ICON ? STATUS_ICON[tone as StatusTone] : undefined;
}

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  /** Leading icon. Status tones show their matching icon by default; pass false when words alone carry the status. */
  icon?: IconName | false;
}

export function Badge({ tone = 'accent', icon, className, children, ...rest }: BadgeProps) {
  const glyph = icon === false ? undefined : (icon ?? statusIconFor(tone));
  return (
    <span className={cx('cn-badge', className)} data-tone={tone !== 'accent' ? tone : undefined} {...rest}>
      {glyph ? <Icon name={glyph} size={13} weight={2.2} /> : null}
      {children}
    </span>
  );
}

export interface CheckProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  /** Required: what checking it does, such as "Complete Send invoice". */
  label: string;
  /** Ring color while unchecked, such as a priority color. */
  ring?: string;
}

/** Canopy's rounded-square checkbox. A real input, so it works with the keyboard and forms. */
export function Check({ label, ring, className, style, ...rest }: CheckProps) {
  return (
    <span className={cx('cn-check', className)} data-ring={ring ? 'true' : undefined} style={{ ...(ring ? { '--cn-ring': ring } : {}), ...style } as CSSProperties}>
      <input type="checkbox" aria-label={label} {...rest} />
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </span>
  );
}

/* Lists */

export interface RowProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title: ReactNode;
  meta?: ReactNode;
  lead?: ReactNode;
  trail?: ReactNode;
  /** Quiet buttons shown on hover and keyboard focus. */
  actions?: ReactNode;
  done?: boolean;
}

export function Row({ title, meta, lead, trail, actions, done, className, ...rest }: RowProps) {
  return (
    <div className={cx('cn-row', className)} data-done={done ? 'true' : undefined} {...rest}>
      {lead}
      <div className="cn-row-body">
        <span className="cn-row-title">{title}</span>
        {meta ? <span className="cn-row-meta">{meta}</span> : null}
      </div>
      {actions ? <span className="cn-row-actions">{actions}</span> : null}
      {trail}
    </div>
  );
}

export function List({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <section className="cn-list" aria-label={label}>
      {children}
    </section>
  );
}

/* Panels */

export function Panel({ sunk, className, ...rest }: HTMLAttributes<HTMLDivElement> & { sunk?: boolean }) {
  return <div className={cx('cn-panel', sunk && 'cn-panel-sunk', className)} {...rest} />;
}

export function Tiles({ children }: { children: ReactNode }) {
  return <div className="cn-tiles">{children}</div>;
}

export function Tile({ label, value, accent }: { label: ReactNode; value: ReactNode; accent?: boolean }) {
  return (
    <div className="cn-tile" data-accent={accent ? 'true' : undefined}>
      <div className="cn-tile-label">{label}</div>
      <div className="cn-tile-value">{value}</div>
    </div>
  );
}

export interface NoticeProps extends HTMLAttributes<HTMLDivElement> {
  tone?: NoticeTone;
  /** Leading icon. Status tones show their matching icon by default; pass false when words alone carry the status. */
  icon?: IconName | false;
}

export function Notice({ tone = 'neutral', icon, className, children, ...rest }: NoticeProps) {
  const glyph = icon === false ? undefined : (icon ?? statusIconFor(tone));
  return (
    <div className={cx('cn-notice', className)} data-tone={tone} role={tone === 'danger' ? 'alert' : 'status'} {...rest}>
      {glyph ? <Icon name={glyph} size={16} style={{ flex: 'none', marginTop: 1 }} /> : null}
      <div>{children}</div>
    </div>
  );
}

export function Divider({ children }: { children?: ReactNode }) {
  return (
    <div className="cn-divider" role="separator">
      {children}
    </div>
  );
}

export interface ProgressRingProps {
  value: number;
  max: number;
  size?: number;
  /** Accessible text, such as "2 of 6 done". Leave it out when the text next to the ring already says it. */
  label?: string;
}

export function ProgressRing({ value, max, size = 34, label }: ProgressRingProps) {
  const r = 15;
  const c = 2 * Math.PI * r;
  const share = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <circle className="cn-ring-track" cx="20" cy="20" r={r} fill="none" strokeWidth="6" />
      <circle
        className="cn-ring-value"
        cx="20"
        cy="20"
        r={r}
        fill="none"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={`${(share * c).toFixed(1)} ${c.toFixed(1)}`}
        transform="rotate(-90 20 20)"
      />
    </svg>
  );
}

/* Forms */

interface FieldOwnProps {
  label: string;
  hint?: ReactNode;
  error?: ReactNode;
}

function useField(hint: ReactNode, error: ReactNode) {
  const id = useId();
  const hintId = hint || error ? `${id}-hint` : undefined;
  return { id, hintId };
}

function FieldFrame({ id, hintId, label, hint, error, children }: FieldOwnProps & { id: string; hintId?: string; children: ReactNode }) {
  return (
    <div className="cn-field" data-invalid={error ? 'true' : undefined}>
      <label className="cn-label" htmlFor={id}>
        {label}
      </label>
      {children}
      {hintId ? (
        <span className="cn-hint" id={hintId}>
          {error ?? hint}
        </span>
      ) : null}
    </div>
  );
}

export type TextFieldProps = FieldOwnProps & Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  size?: ControlSize;
};

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField({ label, hint, error, size = 'md', className, ...rest }, ref) {
  const { id, hintId } = useField(hint, error);
  return (
    <FieldFrame id={rest.id ?? id} hintId={hintId} label={label} hint={hint} error={error}>
      <input ref={ref} id={id} className={cx('cn-input', size === 'sm' && 'cn-input-sm', className)} aria-describedby={hintId} aria-invalid={error ? true : undefined} {...rest} />
    </FieldFrame>
  );
});

export type TextAreaFieldProps = FieldOwnProps & TextareaHTMLAttributes<HTMLTextAreaElement>;

export const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(function TextAreaField({ label, hint, error, className, ...rest }, ref) {
  const { id, hintId } = useField(hint, error);
  return (
    <FieldFrame id={rest.id ?? id} hintId={hintId} label={label} hint={hint} error={error}>
      <textarea ref={ref} id={id} className={cx('cn-input', className)} aria-describedby={hintId} aria-invalid={error ? true : undefined} {...rest} />
    </FieldFrame>
  );
});

export type SelectFieldProps = FieldOwnProps & Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> & {
  size?: ControlSize;
};

/** A labelled native select, laid out like TextField. */
export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(function SelectField({ label, hint, error, size = 'md', className, ...rest }, ref) {
  const { id, hintId } = useField(hint, error);
  return (
    <FieldFrame id={rest.id ?? id} hintId={hintId} label={label} hint={hint} error={error}>
      <select ref={ref} id={id} className={cx('cn-select', size === 'sm' && 'cn-select-sm', className)} aria-describedby={hintId} aria-invalid={error ? true : undefined} {...rest} />
    </FieldFrame>
  );
});

export interface ColorFieldProps extends FieldOwnProps {
  /** A #RRGGBB code, or whatever the person has typed so far. */
  value: string;
  /** Hears every change: a picked color, or the text in the hex box (a code typed without # gets one). */
  onChange: (value: string) => void;
  size?: ControlSize;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  className?: string;
}

const HEX6 = /^#?[0-9a-fA-F]{6}$/;

/**
 * A color picked from a swatch or typed as a hex code, laid out like TextField.
 * Both inputs show the same color; a half-typed code stays in the box and leaves the swatch where it was.
 */
export function ColorField({ label, hint, error, value, onChange, size = 'md', disabled, required, name, className }: ColorFieldProps) {
  const { id, hintId } = useField(hint, error);
  // The swatch holds on to the last whole code, so typing never makes it jump to black.
  const whole = HEX6.test(value) ? (value.startsWith('#') ? value : `#${value}`) : null;
  const [last, setLast] = useState(whole ?? '#000000');
  useEffect(() => {
    if (whole) setLast(whole);
  }, [whole]);
  const shown = (whole ?? last).toLowerCase();
  return (
    <FieldFrame id={id} hintId={hintId} label={label} hint={hint} error={error}>
      <div className={cx('cn-color', className)} data-size={size === 'sm' ? 'sm' : undefined}>
        <input
          type="color"
          className="cn-color-swatch"
          aria-label={`${label} picker`}
          value={shown}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
        />
        <input
          type="text"
          id={id}
          name={name}
          className={cx('cn-input', 'cn-color-hex', size === 'sm' && 'cn-input-sm')}
          value={value}
          placeholder="#RRGGBB"
          maxLength={7}
          spellCheck={false}
          autoComplete="off"
          disabled={disabled}
          required={required}
          aria-describedby={hintId}
          aria-invalid={error ? true : undefined}
          onChange={(e) => {
            const typed = e.target.value.trim();
            onChange(/^[0-9a-fA-F]{6}$/.test(typed) ? `#${typed}` : typed);
          }}
        />
      </div>
    </FieldFrame>
  );
}

/* Dialog */

export interface DialogProps {
  /** Defaults to true, for a dialog that is rendered only while it is open. */
  open?: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  /** lg suits a dialog with a form in two columns, such as settings. */
  size?: 'md' | 'lg';
  className?: string;
}

/**
 * A modal built on <dialog>, so focus trapping and Escape come from the browser.
 * Mark the field to start in with data-autofocus: it gets the focus once the dialog shows.
 */
export function Dialog({ open = true, onClose, title, children, footer, size = 'md', className }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      // React's autoFocus runs before showModal, so the browser's own pick would win.
      el.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    }
    if (!open && el.open) el.close();
  }, [open]);
  // A dialog removed while open still closes, so the browser returns focus to where it was.
  // A layout effect, so this runs while the element is still in the document.
  useLayoutEffect(() => {
    const el = ref.current;
    return () => {
      if (el?.open) el.close();
    };
  }, []);
  return (
    <dialog ref={ref} className={cx('cn-dialog', size === 'lg' && 'cn-dialog-lg', className)} aria-labelledby={titleId} onClose={onClose}>
      <div className="cn-dialog-body">
        <div className="cn-dialog-head">
          <h2 id={titleId} className="cn-display cn-h2">
            {title}
          </h2>
          <IconButton icon="close" label="Close" onClick={onClose} />
        </div>
        {children}
        {footer ? <div className="cn-dialog-foot">{footer}</div> : null}
      </div>
    </dialog>
  );
}
