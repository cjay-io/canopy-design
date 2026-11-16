import { useId, type AnchorHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react';
import { Mark, type ButtonVariant } from './components.js';
import { cx } from './cx.js';
import { Icon, type IconName } from './icons.js';
import { useBrand } from './theme.js';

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

/** The frame of a public page: a header, the main content in a centred column, and a footer. */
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
  const list = links.map((l) => (
    <a key={l.href} href={l.href}>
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

export interface HeroProps {
  /** A short line above the title. */
  eyebrow?: ReactNode;
  /** The page's one h1. */
  title: ReactNode;
  lead?: ReactNode;
  actions?: ReactNode;
  /** Small print under the actions, such as "No card needed". */
  note?: ReactNode;
  /** A picture of the product beside the words on wide screens, under them on a phone. */
  visual?: ReactNode;
}

/** The dark opening card of a public page, like the sidebar card in the app. */
export function Hero({ eyebrow, title, lead, actions, note, visual }: HeroProps) {
  return (
    <section className="cn-hero" data-visual={visual ? 'true' : undefined}>
      <div className="cn-hero-words">
        {eyebrow ? <p className="cn-hero-eyebrow">{eyebrow}</p> : null}
        <h1 className="cn-display cn-hero-title">{title}</h1>
        {lead ? <p className="cn-hero-lead">{lead}</p> : null}
        {actions ? <div className="cn-hero-actions">{actions}</div> : null}
        {note ? <p className="cn-hero-note">{note}</p> : null}
      </div>
      {visual ? <div className="cn-hero-visual">{visual}</div> : null}
    </section>
  );
}

export interface SiteSectionProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  eyebrow?: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  /** sunk sets the band on the grey inset surface. */
  tone?: 'plain' | 'sunk';
  /** center centres the heading, for pricing and closing calls to action. */
  align?: 'start' | 'center';
}

/** A titled band of a public page. Give it an id so the header can link to it. */
export function SiteSection({ eyebrow, title, lead, tone = 'plain', align = 'start', className, children, ...rest }: SiteSectionProps) {
  const id = useId();
  return (
    <section className={cx('cn-site-section', className)} data-tone={tone} data-align={align} aria-labelledby={id} {...rest}>
      <div className="cn-site-section-head">
        {eyebrow ? <p className="cn-site-eyebrow">{eyebrow}</p> : null}
        <h2 className="cn-display cn-site-title" id={id}>
          {title}
        </h2>
        {lead ? <p className="cn-site-lead">{lead}</p> : null}
      </div>
      {children}
    </section>
  );
}

/** Features as a list of cards that wraps to fewer columns on narrow screens. */
export function FeatureGrid({ className, ...rest }: HTMLAttributes<HTMLUListElement>) {
  return <ul className={cx('cn-features', className)} {...rest} />;
}

export interface FeatureProps {
  icon?: IconName;
  title: ReactNode;
  /** A short label after the title, such as the plan that has it. */
  tag?: ReactNode;
  children?: ReactNode;
}

/** One feature: an icon tile, a title and a line or two. */
export function Feature({ icon, title, tag, children }: FeatureProps) {
  return (
    <li className="cn-feature">
      {icon ? (
        <span className="cn-feature-icon">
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
  /** The plan most people should pick: an accent edge and the badge. */
  featured?: boolean;
  badge?: ReactNode;
}

/** One plan on a pricing page. Put them in a Grid. */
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
      <div className="cn-site-footer-brand">
        <SiteBrand href={homeHref} />
        {note ? <p className="cn-site-footer-note">{note}</p> : null}
      </div>
      {groups.map((g, i) => (
        <nav key={i} className="cn-site-footer-group" aria-label={typeof g.title === 'string' ? g.title : undefined}>
          <p className="cn-site-footer-title">{g.title}</p>
          <ul>
            {g.links.map((l) => (
              <li key={l.href}>
                <a href={l.href}>{l.label}</a>
              </li>
            ))}
          </ul>
        </nav>
      ))}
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
 * A real screenshot of the product, framed: rounded, a hairline edge and a soft
 * shadow, with an optional dark-theme copy and a caption. For the hero's
 * visual and for SiteShowcase.
 */
export function Screenshot({ src, alt, darkSrc, width, height, caption, loading = 'lazy' }: ScreenshotProps) {
  const img = <img className="cn-shot-img" src={src} alt={alt} width={width} height={height} loading={loading} decoding="async" />;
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
  /** A short line above the title, such as a step or a time of day. */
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
