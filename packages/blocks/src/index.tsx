import { useId, type AnchorHTMLAttributes, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { CountTile, Mark, type ButtonVariant, cx, Icon, type IconName, useBrand } from '@canopy-design/react';

/* Public site: the pieces of a product's own marketing pages. They render on a server with no browser code. */

export interface SiteLink {
  href: string;
  label: ReactNode;
}

export interface ButtonLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  icon?: IconName;
}

/** A link that looks like a Button, for actions that go to another page (sign in, start a trial). */
export function ButtonLink({ variant = 'secondary', size = 'md', icon, className, children, ...rest }: ButtonLinkProps) {
  return (
    <a className={cx('cn-btn', variant !== 'secondary' && `cn-btn-${variant}`, size !== 'md' && `cn-btn-${size}`, className)} {...rest}>
      {icon ? <Icon name={icon} size={size === 'sm' ? 14 : 16} weight={2.2} /> : null}
      {children}
    </a>
  );
}

export interface SitePageProps extends HTMLAttributes<HTMLDivElement> {
  header?: ReactNode;
  footer?: ReactNode;
}

/** The frame of a public page: a header, full-bleed or centered bands in main, and a footer. */
export function SitePage({ header, footer, className, children, ...rest }: SitePageProps) {
  return (
    <div className={cx('cn-site', className)} {...rest}>
      {header}
      <main className="cn-site-main">{children}</main>
      {footer}
    </div>
  );
}

export interface SiteHeaderProps {
  /** Where the mark and name go. Defaults to "/". */
  homeHref?: string;
  /** Places on the page or site, such as Features and Pricing. In a row on wide screens, behind a Menu button on a phone. */
  links?: SiteLink[];
  /**
   * Sign in and the one primary action, at the end. On a phone they are
   * rendered a second time at the foot of the menu, so keep them to links and
   * buttons: nothing with an id, a form or state of its own.
   */
  actions?: ReactNode;
  /** What the phone menu's button is called to assistive technology. Defaults to "Menu". */
  menuLabel?: string;
}

/**
 * The top of a public page: the mark and name, a few links, and the actions.
 * On a phone the links move behind a menu button, and the actions are listed
 * again at the foot of the menu so the quiet one (Sign in) can leave the
 * crowded top row. The menu is a details element: it opens and closes with no
 * script, works from the keyboard, and tells assistive technology whether it
 * is open. It closes on the button only, not on a link or a tap outside; the
 * header is not sticky, so an open panel scrolls away with it.
 */
export function SiteHeader({ homeHref = '/', links = [], actions, menuLabel = 'Menu' }: SiteHeaderProps) {
  const list = links.map((l, i) => (
    <a key={`${l.href}-${i}`} href={l.href}>
      {l.label}
    </a>
  ));
  return (
    <header className="cn-site-header">
      <SiteBrand href={homeHref} />
      {links.length ? (
        <nav className="cn-site-nav" aria-label="Main">
          {list}
        </nav>
      ) : null}
      {actions ? <div className="cn-site-actions">{actions}</div> : null}
      {links.length || actions ? (
        <details className="cn-site-menu">
          <summary className="cn-site-menu-button" aria-label={menuLabel}>
            <Icon name="menu" size={18} weight={2.2} />
          </summary>
          <nav className="cn-site-menu-nav" aria-label={menuLabel}>
            {list}
            {actions ? <div className="cn-site-menu-actions">{actions}</div> : null}
          </nav>
        </details>
      ) : null}
    </header>
  );
}

function SiteBrand({ href }: { href: string }) {
  return (
    <a className="cn-site-brand" href={href}>
      <Mark />
      <span className="cn-site-name">
        <BrandName />
      </span>
    </a>
  );
}

function BrandName() {
  const { name, label } = useBrand();
  return (
    <>
      {name}
      {label ? <> <span className="cn-brand-label">{label}</span></> : null}
    </>
  );
}

export interface SiteShellNavItem {
  label: ReactNode;
  /** One letter or short glyph for the small sidebar icon tile. */
  glyph?: ReactNode;
  /** Line icon shown when no glyph is given. */
  icon?: IconName;
  /** Optional count shown at the end of the row. */
  count?: ReactNode;
  /** Marks the active place with Canopy's accent tint and tilted icon tile. */
  current?: boolean;
  /** Optional category hue from --cn-tag-*. */
  hue?: string;
}

export interface SiteShellProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** Plain description of what the workspace preview shows, for assistive technology. */
  label?: string;
  /** Primary places in the floating dark sidebar card. */
  nav?: SiteShellNavItem[];
  /** Optional second group label inside the sidebar card. */
  groupLabel?: ReactNode;
  /** Optional second group of places inside the sidebar card. */
  groupNav?: SiteShellNavItem[];
  /** Heading shown inside the white work panel. */
  title?: ReactNode;
  /** Optional count drawn in Canopy's tilted CountTile beside the panel heading. */
  count?: ReactNode;
  /** Accessible label for the CountTile. Defaults to `${count} items`. */
  countLabel?: string;
  /** Optional badge or status shown at the end of the panel header. */
  headerTrail?: ReactNode;
  /** Sample rows or workspace content inside the white work panel. */
  children?: ReactNode;
}

function ShellNavItem({ item }: { item: SiteShellNavItem }) {
  const iconStyle = item.hue && !item.current ? ({ '--cn-shell-hue': item.hue } as CSSProperties) : undefined;
  return (
    <li className="cn-site-shell-item" data-current={item.current ? 'true' : undefined}>
      <span className="cn-site-shell-icon" style={iconStyle} aria-hidden="true">
        {item.glyph ?? (item.icon ? <Icon name={item.icon} size={13} /> : null)}
      </span>
      <span className="cn-site-shell-label">{item.label}</span>
      {item.count !== undefined && item.count !== null ? <span className="cn-site-shell-count">{item.count}</span> : null}
    </li>
  );
}

/**
 * Canopy's real app shell composed for a public hero: the floating dark sidebar card
 * with the active brand's tilted mark and tilted current nav tile beside the white
 * work panel and its peeking tilted deck card. Server-rendered with no focus traps.
 */
export function SiteShell({
  label = 'App workspace preview',
  nav = [],
  groupLabel,
  groupNav = [],
  title,
  count,
  countLabel,
  headerTrail,
  className,
  children,
  ...rest
}: SiteShellProps) {
  return (
    <figure className={cx('cn-site-shell', className)} aria-label={label} {...rest}>
      <div className="cn-site-shell-nav">
        <div className="cn-site-shell-brand">
          <Mark size="sm" />
          <span className="cn-site-shell-brand-name">
            <BrandName />
          </span>
        </div>
        {nav.length ? (
          <ul className="cn-site-shell-list">
            {nav.map((item, i) => (
              <ShellNavItem key={i} item={item} />
            ))}
          </ul>
        ) : null}
        {groupNav.length ? (
          <div className="cn-site-shell-group">
            {groupLabel ? <p className="cn-site-shell-group-label">{groupLabel}</p> : null}
            <ul className="cn-site-shell-list">
              {groupNav.map((item, i) => (
                <ShellNavItem key={i} item={item} />
              ))}
            </ul>
          </div>
        ) : null}
      </div>
      <div className="cn-site-shell-panel">
        {title || count !== undefined || headerTrail ? (
          <div className="cn-site-shell-head">
            <div className="cn-site-shell-heading">
              {title ? <span className="cn-display cn-site-shell-title">{title}</span> : null}
              {count !== undefined && count !== null ? (
                <CountTile label={countLabel ?? `${String(count)} items`}>{count}</CountTile>
              ) : null}
            </div>
            {headerTrail ? <div className="cn-site-shell-trail">{headerTrail}</div> : null}
          </div>
        ) : null}
        {children ? <div className="cn-site-shell-body">{children}</div> : null}
      </div>
    </figure>
  );
}

export interface HeroProps {
  /**
   * @deprecated Announcing labels before headings are deprecated.
   * Still rendered if passed so existing callers keep working; move the plain label into `title` or put any real fact into `lead` or `note`.
   */
  eyebrow?: ReactNode;
  /** The page's one h1. */
  title: ReactNode;
  lead?: ReactNode;
  actions?: ReactNode;
  /** Small print under the actions, such as "No card needed". */
  note?: ReactNode;
  /** The real product beside the words on wide screens (such as SiteShell or Screenshot), under them on a phone. */
  visual?: ReactNode;
}

/** The opening band of a public page: statement on the ground beside the real Canopy shell or screenshot on a tilted deck. */
export function Hero({ eyebrow, title, lead, actions, note, visual }: HeroProps) {
  return (
    <section className="cn-hero" data-visual={visual ? 'true' : undefined}>
      <div className="cn-hero-inner">
        <div className="cn-hero-words">
          {eyebrow ? <p className="cn-hero-eyebrow">{eyebrow}</p> : null}
          <h1 className="cn-display cn-hero-title">{title}</h1>
          {lead ? <p className="cn-hero-lead">{lead}</p> : null}
          {actions ? <div className="cn-hero-actions">{actions}</div> : null}
          {note ? <p className="cn-hero-note">{note}</p> : null}
        </div>
        {visual ? <div className="cn-hero-visual">{visual}</div> : null}
      </div>
    </section>
  );
}

export interface SiteSectionProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /**
   * @deprecated Announcing labels before headings are deprecated.
   * Still rendered if passed so existing callers keep working; fold the plain name into `title` or put context in `lead`.
   */
  eyebrow?: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  /** sunk sets the band on the inset tonal surface across the page width instead of nesting cards. */
  tone?: 'plain' | 'sunk';
  /** center centres the heading, for pricing and closing calls to action. */
  align?: 'start' | 'center';
}

/** A titled band of a public page. Give it an id so the header can link to it. */
export function SiteSection({ eyebrow, title, lead, tone = 'plain', align = 'start', className, children, ...rest }: SiteSectionProps) {
  const id = useId();
  return (
    <section className={cx('cn-site-section', className)} data-tone={tone} data-align={align} aria-labelledby={id} {...rest}>
      <div className="cn-site-section-inner">
        <div className="cn-site-section-head">
          {eyebrow ? <p className="cn-site-eyebrow">{eyebrow}</p> : null}
          <h2 className="cn-display cn-site-title" id={id}>
            {title}
          </h2>
          {lead ? <p className="cn-site-lead">{lead}</p> : null}
        </div>
        {children}
      </div>
    </section>
  );
}

/** Features as hairline-divided Canopy rows led by tilted tiles. */
export function FeatureGrid({ className, ...rest }: HTMLAttributes<HTMLUListElement>) {
  return <ul className={cx('cn-features', className)} {...rest} />;
}

/** Row-oriented alias for FeatureGrid. Both render the same hairline-divided feature rows led by tilted tiles. */
export const FeatureList = FeatureGrid;

export interface FeatureProps {
  icon?: IconName;
  /** Optional category color (such as a --cn-tag-* token) for the tilted leading tile. Defaults to the brand accent. */
  color?: string;
  title: ReactNode;
  /** A short label after the title, such as the plan that has it. */
  tag?: ReactNode;
  children?: ReactNode;
}

/** One feature row: a tilted Canopy tile, a title with an optional plan tag, and a concise description. */
export function Feature({ icon, color, title, tag, children }: FeatureProps) {
  return (
    <li className="cn-feature">
      {icon ? (
        <span
          className="cn-feature-icon"
          data-tinted={color ? 'true' : undefined}
          style={color ? ({ '--cn-lead': color } as CSSProperties) : undefined}
          aria-hidden="true"
        >
          <Icon name={icon} size={18} />
        </span>
      ) : null}
      <h3 className="cn-feature-title">
        {title}
        {tag ? <span className="cn-badge cn-feature-tag">{tag}</span> : null}
      </h3>
      {children ? <div className="cn-feature-body">{children}</div> : null}
    </li>
  );
}

export interface PlanCardProps {
  name: ReactNode;
  /** The price as it should read, such as "$10". */
  price: ReactNode;
  /** What the price is for, such as "a month". */
  period?: ReactNode;
  /** A second price line, such as the yearly price. */
  alt?: ReactNode;
  description?: ReactNode;
  /** What the plan includes, one line each. */
  features?: ReactNode[];
  action?: ReactNode;
  /** The plan most people should pick: an accent edge, tilted deck peek and the badge. */
  featured?: boolean;
  badge?: ReactNode;
}

/** One plan on a pricing page. Put them in a Grid inside a SiteSection. */
export function PlanCard({ name, price, period, alt, description, features = [], action, featured, badge }: PlanCardProps) {
  return (
    <article className="cn-plan" data-featured={featured ? 'true' : undefined}>
      <div className="cn-plan-head">
        <h3 className="cn-plan-name">{name}</h3>
        {badge ? <span className="cn-badge">{badge}</span> : null}
      </div>
      <p className="cn-plan-price">
        <span className="cn-display cn-plan-amount">{price}</span>
        {period ? <span className="cn-plan-period">{period}</span> : null}
      </p>
      {alt ? <p className="cn-plan-alt">{alt}</p> : null}
      {description ? <p className="cn-plan-desc">{description}</p> : null}
      {features.length ? (
        <ul className="cn-plan-list">
          {features.map((f, i) => (
            <li key={i}>
              <Icon name="check" size={15} weight={2.6} />
              <span>{f}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {action ? <div className="cn-plan-action">{action}</div> : null}
    </article>
  );
}

export interface SiteFooterProps {
  homeHref?: string;
  /** Small print beside the mark, such as a line about the product or the year. */
  note?: ReactNode;
  groups?: { title: ReactNode; links: SiteLink[] }[];
}

/** The foot of a public page: the mark and a note, then groups of links. */
export function SiteFooter({ homeHref = '/', note, groups = [] }: SiteFooterProps) {
  return (
    <footer className="cn-site-footer">
      <div className="cn-site-footer-inner">
        <div className="cn-site-footer-brand">
          <SiteBrand href={homeHref} />
          {note ? <p className="cn-site-footer-note">{note}</p> : null}
        </div>
        {groups.map((g, i) => (
          <nav key={i} className="cn-site-footer-group" aria-label={typeof g.title === 'string' ? g.title : undefined}>
            <p className="cn-site-footer-title">{g.title}</p>
            <ul>
              {g.links.map((l, j) => (
                <li key={`${l.href}-${j}`}>
                  <a href={l.href}>{l.label}</a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}

export interface ScreenshotProps {
  /** The picture, for the light theme (or both, with no darkSrc). */
  src: string;
  /** What the picture shows, for people who cannot see it. Required: a screenshot is never decoration. */
  alt: string;
  /**
   * The same screen taken in the dark theme. Shown when the visitor's system is
   * dark (a picture source with a prefers-color-scheme media query), so it
   * follows the system setting, not a theme forced on the page.
   */
  darkSrc?: string;
  /** The picture's size in pixels, so the page keeps its place while it loads. */
  width?: number;
  height?: number;
  /** A line under the picture. */
  caption?: ReactNode;
  /** eager for the first screen's picture; lazy (the default) for the rest. */
  loading?: 'eager' | 'lazy';
}

/**
 * A real screenshot of the product, framed: rounded with a crisp hairline edge,
 * optional dark-theme copy and a caption. For the hero's visual and for SiteShowcase.
 */
export function Screenshot({ src, alt, darkSrc, width, height, caption, loading = 'lazy' }: ScreenshotProps) {
  const img = (
    <img
      className="cn-shot-img"
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      fetchPriority={loading === 'eager' ? 'high' : undefined}
      decoding="async"
    />
  );
  return (
    <figure className="cn-shot">
      {darkSrc ? (
        <picture>
          <source srcSet={darkSrc} media="(prefers-color-scheme: dark)" />
          {img}
        </picture>
      ) : (
        img
      )}
      {caption ? <figcaption className="cn-shot-caption">{caption}</figcaption> : null}
    </figure>
  );
}

export interface SiteShowcaseProps {
  /**
   * @deprecated Announcing labels before headings are deprecated.
   * Still rendered if passed so existing callers keep working; lead with a clear heading in `title` instead.
   */
  eyebrow?: ReactNode;
  /** The showcase's heading, an h3 under its SiteSection's h2. */
  title: ReactNode;
  /** A sentence or two. */
  children?: ReactNode;
  /** Short points under the words, each with a check. */
  points?: ReactNode[];
  /** What the words are about, usually a Screenshot. */
  visual: ReactNode;
  /** Puts the picture on the left on wide screens, to alternate down a page. The words always come first on a phone. */
  reverse?: boolean;
}

/**
 * Words beside a picture of the product: one step of a story or one feature
 * shown properly. Stack several in a SiteSection, alternating with reverse.
 */
export function SiteShowcase({ eyebrow, title, children, points = [], visual, reverse }: SiteShowcaseProps) {
  return (
    <div className="cn-showcase" data-reverse={reverse ? 'true' : undefined}>
      <div className="cn-showcase-words">
        {eyebrow ? <p className="cn-site-eyebrow">{eyebrow}</p> : null}
        <h3 className="cn-display cn-showcase-title">{title}</h3>
        {children ? <div className="cn-showcase-body">{children}</div> : null}
        {points.length ? (
          <ul className="cn-showcase-points">
            {points.map((p, i) => (
              <li key={i}>
                <Icon name="check" size={15} weight={2.6} />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <div className="cn-showcase-visual">{visual}</div>
    </div>
  );
}
