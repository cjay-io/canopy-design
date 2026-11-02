import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from './cx.js';
import { Button, Mark, SplitScreen } from './components.js';
import { useBrand } from './theme.js';

/* Account: the avatar with its sync ring, the account menu, and the sign-in screen
   that remembers who signed in on this device. */

/** How the app's copy stands with its server; the avatar ring shows it. */
export type SyncState = 'synced' | 'syncing' | 'offline' | 'signin';

const SYNC_WORDS: Record<SyncState, string> = {
  synced: 'Synced',
  syncing: 'Syncing',
  offline: 'Offline',
  signin: 'Sign in again',
};

/** Up to two initials from a name or an email. */
export function initialsOf(nameOrEmail: string): string {
  const base = nameOrEmail.split('@')[0]!.replace(/[._-]+/g, ' ').trim();
  const parts = base.split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0]![0]! + parts[parts.length - 1]![0]! : base.slice(0, 2);
  return letters.toUpperCase() || '?';
}

/** The avatar inside a ring that shows sync: solid, dashed amber, grey, or a badge. */
export function SyncAvatar({ name, sync, size = 30 }: { name: string; sync: SyncState; size?: number }) {
  return (
    <span className="cn-avatar-ring" data-sync={sync} aria-hidden="true">
      <span className="cn-avatar" style={{ width: size, height: size, borderRadius: '50%' }}>
        {initialsOf(name)}
      </span>
      {sync === 'signin' ? <span className="cn-avatar-badge">!</span> : null}
    </span>
  );
}

export interface MenuItem {
  id: string;
  label: string;
  icon?: ReactNode;
  /** Shown at the end of the row, such as a key hint. */
  hint?: string;
  /** Starts a new group with a divider above it. */
  divider?: boolean;
  onSelect: () => void;
}

export interface AccountMenuProps {
  name: string;
  /** The second line under the name, such as "Synced just now". */
  detail?: string;
  sync: SyncState;
  items: MenuItem[];
  /** footer: in the sidebar foot, opening upward. sheet: a phone tab, opening as a bottom sheet. */
  variant?: 'footer' | 'sheet';
  /** The button's accessible name, before the sync state. */
  label?: string;
}

/**
 * The account button and its menu. Enter, Space or the arrows open it; the arrows,
 * Home and End move; Escape or Tab closes it and focus goes back to the button.
 */
export function AccountMenu({ name, detail, sync, items, variant = 'footer', label = 'Account' }: AccountMenuProps) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const id = useId();
  const rows = () => [...(menu.current?.querySelectorAll<HTMLButtonElement>('[role=menuitem]') ?? [])];

  function close(refocus = true) {
    setOpen(false);
    if (refocus) button.current?.focus();
  }
  function show(at: 'first' | 'last') {
    setOpen(true);
    requestAnimationFrame(() => {
      const r = rows();
      (at === 'first' ? r[0] : r[r.length - 1])?.focus();
    });
  }

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!menu.current?.contains(t) && !button.current?.contains(t)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  function onButtonKey(e: KeyboardEvent) {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      show(e.key === 'ArrowUp' ? 'last' : 'first');
    }
  }
  function onMenuKey(e: KeyboardEvent) {
    const r = rows();
    const at = r.indexOf(document.activeElement as HTMLButtonElement);
    const go = (i: number) => r[(i + r.length) % r.length]?.focus();
    if (e.key === 'ArrowDown') go(at + 1);
    else if (e.key === 'ArrowUp') go(at - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(r.length - 1);
    else if (e.key === 'Escape') close();
    else if (e.key === 'Tab') return close(false);
    else return;
    e.preventDefault();
  }

  const words = SYNC_WORDS[sync];
  return (
    <div className="cn-account" data-variant={variant}>
      <button
        ref={button}
        type="button"
        className="cn-account-button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={`${label}: ${name}, ${words}`}
        onClick={() => (open ? close() : show('first'))}
        onKeyDown={onButtonKey}
      >
        <SyncAvatar name={name} sync={sync} />
        {variant === 'footer' ? (
          <span className="cn-account-text" aria-hidden="true">
            <span className="cn-account-name">{name}</span>
            <span className="cn-account-detail">{detail ?? words}</span>
          </span>
        ) : null}
      </button>
      {open ? (
        <div ref={menu} id={id} role="menu" aria-label={label} className="cn-menu" onKeyDown={onMenuKey}>
          {items.map((item) => (
            <div key={item.id} role="none" className={cx('cn-menu-row', item.divider && 'cn-menu-divider')}>
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                className="cn-menu-item"
                onClick={() => {
                  close();
                  item.onSelect();
                }}
              >
                {item.icon}
                <span className="cn-menu-label">{item.label}</span>
                {item.hint ? (
                  <span className="cn-menu-hint" aria-hidden="true">
                    {item.hint}
                  </span>
                ) : null}
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/* Remembered account */

/** The account this device remembers between visits: no token, no full email. */
export interface RememberedAccount {
  name: string;
  /** The email with most of its name part hidden, such as c••••@example.com. */
  masked: string;
}

/** Hides all but the first letter of an email's name part. */
export function maskEmail(email: string): string {
  const at = email.indexOf('@');
  if (at < 1) return '••••';
  return `${email[0]}••••${email.slice(at)}`;
}

/** A display name from an email: "sam.lee@…" becomes "Sam Lee". */
export function nameFromEmail(email: string): string {
  const base = email.split('@')[0]!.replace(/[._-]+/g, ' ').trim();
  return base.replace(/\b\w/g, (c) => c.toUpperCase()) || 'You';
}

const KEY = 'canopy.account';

/** The remembered account, if any. Storage may be blocked: then there is none. */
export function rememberedAccount(): RememberedAccount | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as RememberedAccount | null;
    return v && typeof v.name === 'string' && typeof v.masked === 'string' ? { name: v.name, masked: v.masked } : null;
  } catch {
    return null;
  }
}

/** Remembers who signed in, for the next sign-in screen on this device. */
export function rememberAccount(email: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ name: nameFromEmail(email), masked: maskEmail(email) }));
  } catch {
    // Private mode: the next visit shows the plain sign-in.
  }
}

export function forgetAccount(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing stored.
  }
}

/* Sign-in screen */

export interface SignInScreenProps {
  /** The big line on the dark hero card. */
  tagline: ReactNode;
  remembered: RememberedAccount | null;
  /** The app's name as a word in sentences. Defaults to the brand name. */
  appName?: string;
  /** A status line, such as the one after signing out. */
  notice?: ReactNode;
  footer?: ReactNode;
  /** The ways to sign in the identity provider offers, said under the button. */
  ways?: ReactNode;
  /** With children, a screen of the app's own in the same frame, such as "not on the list". */
  title?: string;
  children?: ReactNode;
  /** other: the person asked for another account than the remembered one. */
  onSignIn: (other?: boolean) => void;
  onForget: () => void;
}

/**
 * The sign-in screen on the split frame: the mark and tagline on the dark card, the
 * sign-in on the panel. With a remembered account it offers "Continue as"; every path
 * still goes through the app's identity provider.
 */
export function SignInScreen({ tagline, remembered, appName, notice, footer, ways, title, children, onSignIn, onForget }: SignInScreenProps) {
  const brand = useBrand();
  const name = appName ?? brand.name;
  const titleId = useId();
  return (
    <SplitScreen
      hero={
        <>
          <span className="cn-signin-name">
            <Mark size="lg" />
            <span className="cn-display">{brand.name}</span>
          </span>
          <p className="cn-display cn-signin-tagline">{tagline}</p>
        </>
      }
    >
      <section className="cn-signin" aria-labelledby={titleId}>
        {notice ? (
          <p className="cn-notice" data-tone="accent" role="status">
            {notice}
          </p>
        ) : null}
        <h1 id={titleId} className="cn-display cn-h1">
          {title ?? (remembered ? 'Welcome back' : `Sign in to ${name}`)}
        </h1>
        {children ??
          (remembered ? (
            <>
              <div className="cn-signin-account">
                <span className="cn-avatar" aria-hidden="true">
                  {initialsOf(remembered.name)}
                </span>
                <span className="cn-signin-who">
                  <strong>{remembered.name}</strong>
                  <span>{remembered.masked}</span>
                </span>
              </div>
              <Button variant="primary" onClick={() => onSignIn()}>
                Continue as {remembered.name.split(' ')[0]}
              </Button>
              <Button onClick={() => onSignIn(true)}>Use another account</Button>
              <Button variant="quiet" onClick={onForget}>
                Remove this account from this device
              </Button>
            </>
          ) : (
            <Button variant="primary" onClick={() => onSignIn()}>
              Sign in
            </Button>
          ))}
        {ways ? <p className="cn-signin-small">{ways}</p> : null}
        {footer ? <div className="cn-signin-small">{footer}</div> : null}
      </section>
    </SplitScreen>
  );
}

/* Provider buttons */

export type SignInProvider = 'google' | 'linkedin';

const PROVIDER_NAME: Record<SignInProvider, string> = { google: 'Google', linkedin: 'LinkedIn' };

/** Each provider's own mark, as its sign-in button rules ask. Not accent-tinted, on purpose. */
function ProviderMark({ provider }: { provider: SignInProvider }) {
  if (provider === 'google') {
    return (
      <svg className="cn-provider-mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      </svg>
    );
  }
  return (
    <svg className="cn-provider-mark" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="2" y="2" width="20" height="20" rx="2" fill="#FFFFFF" />
      <path
        fill="#0A66C2"
        d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"
      />
    </svg>
  );
}

export interface ProviderButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  provider: SignInProvider;
  /** Defaults to "Continue with Google" and so on. */
  children?: ReactNode;
}

/**
 * A full-width outlined button that signs in with another company's account, with
 * that company's mark beside a centred label. Put these under the email sign-in.
 */
export function ProviderButton({ provider, children, className, type = 'button', ...rest }: ProviderButtonProps) {
  return (
    <button type={type} className={cx('cn-btn cn-btn-provider', className)} {...rest}>
      <ProviderMark provider={provider} />
      {children ?? `Continue with ${PROVIDER_NAME[provider]}`}
    </button>
  );
}
