import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import type { MenuItem } from './account.js';
import { Button, IconButton, type ButtonVariant, type ControlSize } from './components.js';
import { Kbd } from './controls.js';
import { cx } from './cx.js';
import { Icon, type IconName } from './icons.js';

/* Menus, tabs, drawers, the command menu and other things that sit over or switch the page. */

/** Opens a <dialog> as a modal while `open` is true, and closes it if it is removed while open. */
function useModal(open: boolean) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      el.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    }
    if (!open && el.open) el.close();
  }, [open]);
  useLayoutEffect(() => {
    const el = ref.current;
    return () => {
      if (el?.open) el.close();
    };
  }, []);
  return ref;
}

/* Menu */

export interface MenuProps {
  /** The button's words. With iconOnly they become its accessible name instead. */
  label: string;
  items: MenuItem[];
  icon?: IconName;
  /** Show only the icon, such as a "More" button on a row. Defaults to the more icon. */
  iconOnly?: boolean;
  variant?: ButtonVariant;
  size?: ControlSize;
  /** Which edge of the button the menu lines up with. */
  align?: 'start' | 'end';
  className?: string;
}

/**
 * A button that opens a list of actions. Enter, Space or the arrows open it; the arrows,
 * Home and End move; Escape or Tab closes it and focus goes back to the button.
 */
export function Menu({ label, items, icon, iconOnly, variant = 'secondary', size = 'md', align = 'start', className }: MenuProps) {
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

  const glyph = icon ?? (iconOnly ? 'more' : undefined);
  return (
    <div className={cx('cn-menu-wrap', className)} data-align={align}>
      <button
        ref={button}
        type="button"
        className={
          iconOnly
            ? 'cn-icon-btn'
            : cx('cn-btn', variant !== 'secondary' && `cn-btn-${variant}`, size === 'sm' && 'cn-btn-sm')
        }
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={iconOnly ? label : undefined}
        title={iconOnly ? label : undefined}
        onClick={() => (open ? close() : show('first'))}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault();
            show(e.key === 'ArrowUp' ? 'last' : 'first');
          }
        }}
      >
        {glyph ? <Icon name={glyph} size={iconOnly ? 17 : size === 'sm' ? 14 : 16} weight={iconOnly ? 1.8 : 2.2} /> : null}
        {iconOnly ? null : label}
        {iconOnly ? null : <Icon name="chevronDown" size={14} weight={2.2} className="cn-menu-caret" />}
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

/* Tabs */

export interface TabItem<T extends string> {
  value: T;
  label: ReactNode;
  /** A quiet number after the label. */
  count?: ReactNode;
  /** What the tab shows. Only the picked tab's content is rendered. */
  content: ReactNode;
}

export interface TabsProps<T extends string> {
  /** Required: what the tabs switch between, such as "Settings". */
  label: string;
  value: T;
  tabs: readonly TabItem<T>[];
  onChange: (value: T) => void;
  className?: string;
}

/**
 * Tabs over a panel. Tab lands on the picked tab; the arrows, Home and End pick another.
 * For a switch that changes how one view looks rather than what it shows, use Segmented.
 */
/** The tab button for a value, compared as data so a value with a quote or backslash cannot break a selector. */
function tabOf(list: HTMLElement | null | undefined, value: string | undefined) {
  return [...(list?.querySelectorAll<HTMLButtonElement>('[role=tab]') ?? [])].find((t) => t.dataset.value === value);
}

export function Tabs<T extends string>({ label, value, tabs, onChange, className }: TabsProps<T>) {
  const base = useId();
  const list = useRef<HTMLDivElement>(null);
  const current = tabs.find((t) => t.value === value) ?? tabs[0];
  // A tab list wider than the screen scrolls sideways; keep the chosen tab in sight, so a page that opens on
  // a later tab (or moves to one by arrow key) shows which. Only the list scrolls, never the page.
  useEffect(() => {
    const el = list.current;
    const tab = tabOf(el, current?.value);
    if (!el || !tab || el.scrollWidth <= el.clientWidth) return;
    const left = tab.getBoundingClientRect().left - el.getBoundingClientRect().left + el.scrollLeft;
    if (left < el.scrollLeft) el.scrollLeft = left;
    else if (left + tab.offsetWidth > el.scrollLeft + el.clientWidth) el.scrollLeft = left + tab.offsetWidth - el.clientWidth;
  }, [current?.value]);
  function onKey(e: KeyboardEvent) {
    const at = tabs.findIndex((t) => t.value === current?.value);
    const to =
      e.key === 'ArrowRight' ? at + 1 : e.key === 'ArrowLeft' ? at - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    const next = tabs[(to + tabs.length) % tabs.length]!;
    onChange(next.value);
    requestAnimationFrame(() => tabOf(list.current, next.value)?.focus());
  }
  return (
    <div className={cx('cn-tabs', className)}>
      <div ref={list} className="cn-tab-list" role="tablist" aria-label={label} onKeyDown={onKey}>
        {tabs.map((t) => {
          const on = t.value === current?.value;
          return (
            <button
              key={t.value}
              type="button"
              role="tab"
              id={`${base}-tab-${t.value}`}
              data-value={t.value}
              aria-selected={on}
              aria-controls={`${base}-panel`}
              tabIndex={on ? 0 : -1}
              className="cn-tab"
              onClick={() => onChange(t.value)}
            >
              {t.label}
              {t.count !== undefined && t.count !== null ? <span className="cn-tab-count">{t.count}</span> : null}
            </button>
          );
        })}
      </div>
      <div className="cn-tab-panel" role="tabpanel" id={`${base}-panel`} aria-labelledby={current ? `${base}-tab-${current.value}` : undefined} tabIndex={0}>
        {current?.content}
      </div>
    </div>
  );
}

/* Drawer */

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Hide the title visually, for a drawer that holds the sidebar. */
  hideTitle?: boolean;
  /** left for navigation, right for details. */
  side?: 'left' | 'right';
  /** dark puts the content on the sidebar's ink, for a Sidebar shown as a drawer on a phone. */
  tone?: 'light' | 'dark';
  children: ReactNode;
  className?: string;
}

/** A panel that slides in from an edge over a veil. Built on <dialog>, so focus stays inside and Escape closes it. */
export function Drawer({ open, onClose, title, hideTitle, side = 'left', tone = 'light', children, className }: DrawerProps) {
  const ref = useModal(open);
  const titleId = useId();
  return (
    <dialog
      ref={ref}
      className={cx('cn-drawer', className)}
      data-side={side}
      data-tone={tone}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        // A click on the veil lands on the dialog itself, outside its body.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cn-drawer-body">
        <div className={cx('cn-drawer-head', hideTitle && 'cn-drawer-head-bare')}>
          <h2 id={titleId} className={hideTitle ? 'cn-visually-hidden' : 'cn-display cn-h2'}>
            {title}
          </h2>
          <IconButton icon="close" label="Close" onClick={onClose} />
        </div>
        {children}
      </div>
    </dialog>
  );
}

/* Bottom sheet */

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Hide the title visually, keeping it as the sheet's name. */
  hideTitle?: boolean;
  /** Kept at the bottom while the body scrolls, such as the sheet's main button. */
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** How far down, in CSS pixels, a drag on the handle must go to close the sheet. */
const SHEET_CLOSE_DRAG = 80;

/**
 * A modal panel that rises from the bottom edge on a phone, for one short task such as
 * adding an item or picking how to send something. Above 720px it is a centred dialog.
 * Built on <dialog>, so focus stays inside and Escape closes it; a tap on the veil closes
 * it too, and so does dragging the handle or the title down.
 */
export function BottomSheet({ open, onClose, title, hideTitle, footer, children, className }: BottomSheetProps) {
  const ref = useModal(open);
  const titleId = useId();
  const body = useRef<HTMLDivElement>(null);
  const drag = useRef<{ from: number; by: number } | null>(null);
  // Where the last press began: a text selection dragged from the body onto the veil ends
  // with a click on the dialog itself, which must not count as a tap on the veil.
  const pressedVeil = useRef(false);
  const move = (by: number) => {
    if (body.current) body.current.style.transform = by > 0 ? `translateY(${by}px)` : '';
  };
  const handle = {
    onPointerDown: (e: ReactPointerEvent) => {
      // A press on Close (or any control in the head) is a click, not a drag: capturing the
      // pointer here would send its click to the head instead.
      if ((e.target as Element).closest('button, a, input, select, textarea')) return;
      drag.current = { from: e.clientY, by: 0 };
      if (body.current) body.current.dataset.dragging = '';
      (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    },
    onPointerMove: (e: ReactPointerEvent) => {
      if (!drag.current) return;
      drag.current.by = e.clientY - drag.current.from;
      move(drag.current.by);
    },
    onPointerUp: () => {
      const by = drag.current?.by ?? 0;
      drag.current = null;
      if (body.current) delete body.current.dataset.dragging;
      move(0);
      if (by >= SHEET_CLOSE_DRAG) onClose();
    },
    onPointerCancel: () => {
      drag.current = null;
      if (body.current) delete body.current.dataset.dragging;
      move(0);
    },
  };
  return (
    <dialog
      ref={ref}
      className={cx('cn-sheet', className)}
      aria-labelledby={titleId}
      onClose={onClose}
      onPointerDown={(e) => {
        pressedVeil.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        // A click on the veil lands on the dialog itself, outside its body.
        if (e.target === e.currentTarget && pressedVeil.current) onClose();
      }}
    >
      <div ref={body} className="cn-sheet-body">
        <div className="cn-sheet-grab" aria-hidden="true" {...handle} />
        <div className={cx('cn-sheet-head', hideTitle && 'cn-sheet-head-bare')} {...handle}>
          <h2 id={titleId} className={hideTitle ? 'cn-visually-hidden' : 'cn-display cn-h2'}>
            {title}
          </h2>
          <IconButton icon="close" label="Close" onClick={onClose} />
        </div>
        <div className="cn-sheet-content">{children}</div>
        {footer ? <div className="cn-sheet-foot">{footer}</div> : null}
      </div>
    </dialog>
  );
}

/* Sticky action bar */

/**
 * The page's main actions, kept at the bottom of the screen while the page scrolls, such as
 * Download and Share under a document on a phone. It sits above a TabBar when one shows and
 * clears the phone's home indicator. Put one to three buttons in it; they share the width.
 */
export function StickyActionBar({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <section className={cx('cn-actionbar', className)} aria-label={label}>
      {children}
    </section>
  );
}

/* Confirm */

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  /** A question, such as "Delete this project?". */
  title: string;
  /** What happens, in a sentence or two. */
  children: ReactNode;
  /** The button that does it, named for the action: "Delete", not "OK". */
  confirmLabel: string;
  /** Defaults to "Cancel". */
  cancelLabel?: string;
  /** danger for something that cannot be undone. */
  tone?: 'danger' | 'primary';
}

/** Asks before an action. Focus starts on the safe choice, so Enter never destroys anything by accident. */
export function ConfirmDialog({ open, onClose, onConfirm, title, children, confirmLabel, cancelLabel = 'Cancel', tone = 'primary' }: ConfirmDialogProps) {
  const ref = useModal(open);
  const titleId = useId();
  const textId = useId();
  return (
    <dialog ref={ref} className="cn-dialog cn-dialog-sm" role="alertdialog" aria-labelledby={titleId} aria-describedby={textId} onClose={onClose}>
      <div className="cn-dialog-body">
        <h2 id={titleId} className="cn-display cn-h2">
          {title}
        </h2>
        <div id={textId} className="cn-confirm-text">
          {children}
        </div>
        <div className="cn-dialog-foot">
          <Button data-autofocus onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}

/* Command menu */

export interface Command {
  id: string;
  label: string;
  /** Shown at the end, such as a place name or a key hint. */
  hint?: string;
  /** Keys shown as key caps, such as ['⌘', 'N']. */
  keys?: string[];
  icon?: IconName;
  /** More words that should find this command. */
  keywords?: string;
  onSelect: () => void;
}

export interface CommandGroup {
  id: string;
  label: string;
  commands: Command[];
}

export interface CommandMenuProps {
  open: boolean;
  onClose: () => void;
  groups: CommandGroup[];
  /** The search box's accessible name. Defaults to "Search commands". */
  label?: string;
  placeholder?: string;
  /** Decides whether a command matches the query. Defaults to every word appearing in the label or keywords. */
  filter?: (command: Command, query: string) => boolean;
  /** Shown when nothing matches. */
  empty?: ReactNode;
}

function matches(command: Command, query: string) {
  const hay = `${command.label} ${command.keywords ?? ''}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => hay.includes(word));
}

/**
 * The ⌘K list of actions and places, filtered as you type. Focus stays in the box:
 * the arrows move, Enter runs, Escape closes. Opening it is up to the app.
 */
export function CommandMenu({ open, onClose, groups, label = 'Search commands', placeholder = 'Type a command or a name', filter = matches, empty = 'Nothing matches.' }: CommandMenuProps) {
  const ref = useModal(open);
  const base = useId();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActive(0);
    }
  }, [open]);

  const shown = useMemo(() => {
    const q = query.trim();
    return groups.map((g) => ({ ...g, commands: q ? g.commands.filter((c) => filter(c, q)) : g.commands })).filter((g) => g.commands.length > 0);
  }, [groups, query, filter]);
  const flat = shown.flatMap((g) => g.commands);
  const current = flat[Math.min(active, flat.length - 1)];
  const optionId = (c: Command) => `${base}-${c.id}`;

  useEffect(() => {
    if (current) document.getElementById(optionId(current))?.scrollIntoView?.({ block: 'nearest' });
  }, [current?.id]);

  function run(c: Command) {
    onClose();
    c.onSelect();
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!flat.length) return;
      const at = Math.min(active, flat.length - 1);
      setActive((at + (e.key === 'ArrowDown' ? 1 : flat.length - 1)) % flat.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (current) run(current);
    }
  }

  return (
    <dialog
      ref={ref}
      className="cn-dialog cn-cmdk"
      aria-label={label}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cn-cmdk-box">
        <Icon name="search" size={18} />
        <input
          className="cn-cmdk-input"
          role="combobox"
          aria-label={label}
          aria-expanded="true"
          aria-controls={`${base}-list`}
          aria-autocomplete="list"
          aria-activedescendant={current ? optionId(current) : undefined}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          data-autofocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKey}
        />
      </div>
      <div id={`${base}-list`} className="cn-cmdk-list" role="listbox" aria-label="Results">
        {shown.map((g) => (
          <div key={g.id} role="group" aria-labelledby={`${base}-g-${g.id}`}>
            <div id={`${base}-g-${g.id}`} className="cn-cmdk-head">
              {g.label}
            </div>
            {g.commands.map((c) => (
              <div
                key={c.id}
                id={optionId(c)}
                role="option"
                aria-selected={c === current}
                className="cn-cmdk-option"
                onMouseMove={() => c !== current && setActive(flat.indexOf(c))}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => run(c)}
              >
                {c.icon ? <Icon name={c.icon} size={16} /> : null}
                <span className="cn-cmdk-name">{c.label}</span>
                {c.hint ? <span className="cn-cmdk-hint">{c.hint}</span> : null}
                {c.keys ? (
                  <span className="cn-cmdk-keys" aria-hidden="true">
                    {c.keys.map((k) => (
                      <Kbd key={k}>{k}</Kbd>
                    ))}
                  </span>
                ) : null}
              </div>
            ))}
          </div>
        ))}
        {flat.length === 0 ? <p className="cn-cmdk-empty">{empty}</p> : null}
      </div>
      <p className="cn-cmdk-foot" aria-hidden="true">
        <Kbd>↑</Kbd>
        <Kbd>↓</Kbd> to choose <Kbd>Enter</Kbd> to run <Kbd>Esc</Kbd> to close
      </p>
    </dialog>
  );
}

/* Toast region */

/** Where toasts stack: fixed above the bottom edge, centred. Keep it mounted so new toasts are announced. */
export function ToastRegion({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <div className={cx('cn-toast-region', className)} aria-live="polite">
      {children}
    </div>
  );
}

/* Tab bar */

/** The phone's bottom bar of main places. Pair it with a Drawer that holds the full Sidebar. */
export function TabBar({ label = 'Main', children, className }: { label?: string; children: ReactNode; className?: string }) {
  return (
    <nav className={cx('cn-tabbar', className)} aria-label={label}>
      {children}
    </nav>
  );
}

export interface TabBarItemProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'children'> {
  icon: IconName;
  current?: boolean;
  children: ReactNode;
}

export function TabBarItem({ icon, current, children, className, ...rest }: TabBarItemProps) {
  return (
    <a className={cx('cn-tabbar-item', className)} aria-current={current ? 'page' : undefined} {...rest}>
      <Icon name={icon} size={20} />
      <span>{children}</span>
    </a>
  );
}

/* Side panel */

export interface SidePanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Buttons in the header beside Close, such as "Start over". */
  actions?: ReactNode;
  /** What the pull tab says while the panel is closed, such as "Chat". Defaults to the title. */
  tabLabel?: string;
  tabIcon?: IconName;
  /** Kept at the bottom while the body scrolls, such as a message box. */
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * A panel docked on the right of the page that can be pulled out and pushed back, such as an
 * assistant beside an editor. It is not modal: the page stays usable beside it. Put it in a
 * SidePanelLayout next to the page's content. Below 1100px wide it floats over the page from
 * the right edge, and on a phone it covers the screen. While closed it leaves a pull tab on
 * the right edge. Opening it moves focus into it and closing it puts focus back on the tab.
 * Escape closes it while focus is in the panel or on nothing in particular.
 */
export function SidePanel({ open, onOpenChange, title, actions, tabLabel, tabIcon = 'comment', footer, children, className }: SidePanelProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLElement>(null);
  const tabRef = useRef<HTMLButtonElement>(null);
  // Focus follows the person's own open or close, never the first render, so a page that
  // starts with the panel open keeps its focus where it was.
  const was = useRef(open);
  useEffect(() => {
    if (was.current === open) return;
    was.current = open;
    if (open) panelRef.current?.focus();
    else tabRef.current?.focus();
  }, [open]);
  // Escape closes it from inside the panel, or from nowhere in particular (focus on the page
  // body), but not from a field or menu elsewhere on the page that has its own use for Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const at = document.activeElement;
      if (at && at !== document.body && !panelRef.current?.contains(at)) return;
      e.preventDefault();
      onOpenChange(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onOpenChange]);
  if (!open) {
    return (
      <button ref={tabRef} type="button" className="cn-sidepanel-tab" aria-expanded={false} onClick={() => onOpenChange(true)}>
        <Icon name={tabIcon} size={16} />
        <span>{tabLabel ?? title}</span>
      </button>
    );
  }
  return (
    <aside ref={panelRef} className={cx('cn-sidepanel', className)} aria-labelledby={titleId} tabIndex={-1}>
      <div className="cn-sidepanel-head">
        <h2 id={titleId} className="cn-sidepanel-title">
          {title}
        </h2>
        {actions}
        <IconButton icon="close" label={`Close ${title}`} onClick={() => onOpenChange(false)} />
      </div>
      <div className="cn-sidepanel-body">{children}</div>
      {footer ? <div className="cn-sidepanel-foot">{footer}</div> : null}
    </aside>
  );
}

/** The page's content beside a SidePanel. The panel takes its column only while it is docked. */
export function SidePanelLayout({ panel, children, className }: { panel: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cx('cn-sidepanel-layout', className)}>
      <div className="cn-sidepanel-main">{children}</div>
      {panel}
    </div>
  );
}
