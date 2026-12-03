import '../styles/canopy.css';
import axe from 'axe-core';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import {
  AccountMenu,
  AppShell,
  Button,
  Canopy,
  PageHeader,
  TopBar,
  TopBarItem,
  TopBarLabel,
  type AppBrand,
} from '../src/index.js';
import { BRANDS } from '../stories/brands.js';

type Theme = 'light' | 'dark';

const defaultBrand: AppBrand = { name: 'demo', accent: '#1F64B5', glyph: 'D' };
const FOUR_ITEMS = ['Overview', 'Projects', 'Reports', 'Settings'];
const NINE_ITEMS = ['Overview', 'Projects', 'Reports', 'Calendar', 'Messages', 'Files', 'Billing', 'Members', 'Settings'];

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  document.documentElement.style.margin = '0';
  document.documentElement.style.padding = '0';
  document.body.style.margin = '0';
  document.body.style.padding = '0';
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  root.unmount();
  host.remove();
});

async function nextFrame() {
  await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
}

async function renderApp(options: {
  brand?: AppBrand;
  theme?: Theme;
  items?: string[];
  onSignOut?: () => void;
  onSettings?: () => void;
} = {}) {
  const {
    brand = defaultBrand,
    theme = 'light',
    items = FOUR_ITEMS,
    onSignOut = () => {},
    onSettings = () => {},
  } = options;
  root.render(
    <Canopy brand={brand} theme={theme}>
      <AppShell
        top={
          <TopBar
            homeHref="#home"
            label="Main"
            actions={
              <>
                <a className="cn-btn" href="#status">Status</a>
                <Button><TopBarLabel long="Ask the helper" short="Helper" /></Button>
                <AccountMenu
                  variant="bar"
                  name="Ada Lovelace"
                  sync="synced"
                  items={[
                    { id: 'settings', label: 'Settings', onSelect: onSettings },
                    { id: 'out', label: 'Sign out', divider: true, onSelect: onSignOut },
                  ]}
                />
              </>
            }
          >
            {items.map((label, i) => (
              <TopBarItem key={label} href={`#${label.toLowerCase()}`} current={i === 0}>
                {label}
              </TopBarItem>
            ))}
          </TopBar>
        }
      >
        <PageHeader title="Overview" />
      </AppShell>
    </Canopy>,
  );
  await nextFrame();
}

function assertFocusRingUnclipped(el: HTMLElement, contextLabel: string) {
  expect(el.matches(':focus-visible'), `${contextLabel}: should match :focus-visible`).toBe(true);
  const style = getComputedStyle(el);
  const outlineWidth = parseFloat(style.outlineWidth);
  const outlineOffset = parseFloat(style.outlineOffset);
  expect(style.outlineStyle, `${contextLabel}: outlineStyle`).not.toBe('none');
  expect(outlineWidth, `${contextLabel}: outlineWidth`).toBeGreaterThanOrEqual(2);

  // Outward reach of the painted outline beyond the element's border box.
  const outward = Math.max(0, outlineWidth + outlineOffset);
  const rect = el.getBoundingClientRect();
  const ring = {
    top: rect.top - outward,
    bottom: rect.bottom + outward,
    left: rect.left - outward,
    right: rect.right + outward,
  };

  // Check viewport boundaries.
  expect(ring.top, `${contextLabel}: top within viewport`).toBeGreaterThanOrEqual(-0.5);
  expect(ring.left, `${contextLabel}: left within viewport`).toBeGreaterThanOrEqual(-0.5);
  expect(ring.right, `${contextLabel}: right within viewport`).toBeLessThanOrEqual(window.innerWidth + 0.5);
  expect(ring.bottom, `${contextLabel}: bottom within viewport`).toBeLessThanOrEqual(window.innerHeight + 0.5);

  // Check every clipping ancestor (overflow !== visible on either axis).
  for (let parent = el.parentElement; parent && parent !== document.documentElement; parent = parent.parentElement) {
    const ps = getComputedStyle(parent);
    if (ps.overflowX === 'visible' && ps.overflowY === 'visible') continue;
    const clip = parent.getBoundingClientRect();
    const who = `${contextLabel} inside .${parent.className.split(/\s+/).filter(Boolean).join('.')}`;
    expect(ring.top, `${who}: top clipped`).toBeGreaterThanOrEqual(clip.top - 0.5);
    expect(ring.bottom, `${who}: bottom clipped`).toBeLessThanOrEqual(clip.bottom + 0.5);
    expect(ring.left, `${who}: left clipped`).toBeGreaterThanOrEqual(clip.left - 0.5);
    expect(ring.right, `${who}: right clipped`).toBeLessThanOrEqual(clip.right + 0.5);
  }
}

describe('TopBar browser layout and responsive compact transition', () => {
  it.each([
    { width: 720, compact: true },
    { width: 768, compact: true },
    { width: 1099, compact: true },
    { width: 1100, compact: false },
    { width: 1360, compact: false },
  ])('stays on one row with >=44px targets and correct compact state at $width px', async ({ width, compact }) => {
    await page.viewport(width, 900);
    await renderApp();

    const header = host.querySelector<HTMLElement>('.cn-topbar')!;
    const home = host.querySelector<HTMLAnchorElement>('.cn-topbar-home')!;
    const name = host.querySelector<HTMLElement>('.cn-topbar-name')!;
    const nav = host.querySelector<HTMLElement>('.cn-topbar-nav')!;
    const items = [...host.querySelectorAll<HTMLAnchorElement>('.cn-topbar-item')];
    const actions = host.querySelector<HTMLElement>('.cn-topbar-actions')!;
    const longLabel = host.querySelector<HTMLElement>('.cn-topbar-long')!;
    const shortLabel = host.querySelector<HTMLElement>('.cn-topbar-short')!;
    const controls = [
      home,
      ...items,
      ...actions.querySelectorAll<HTMLElement>('a, button'),
    ];

    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
    expect(nav.scrollWidth).toBeLessThanOrEqual(nav.clientWidth + 1);

    const barRect = header.getBoundingClientRect();
    expect(barRect.height).toBeLessThanOrEqual(64);
    const barMidY = barRect.top + barRect.height / 2;

    for (const control of controls) {
      const r = control.getBoundingClientRect();
      expect(r.height, `height of ${control.textContent || control.getAttribute('aria-label')}`).toBeGreaterThanOrEqual(44);
      expect(Math.abs(r.top + r.height / 2 - barMidY), 'single row alignment').toBeLessThanOrEqual(2);
    }

    // Items flow strictly left-to-right on a single row.
    for (let i = 1; i < items.length; i++) {
      expect(items[i]!.getBoundingClientRect().left).toBeGreaterThanOrEqual(items[i - 1]!.getBoundingClientRect().right - 0.5);
    }

    if (compact) {
      expect(getComputedStyle(name).display).toBe('none');
      expect(getComputedStyle(longLabel).display).toBe('none');
      expect(getComputedStyle(shortLabel).display).not.toBe('none');
      expect(home.querySelector('.cn-visually-hidden')?.textContent).toBe('demo home');
    } else {
      expect(getComputedStyle(name).display).not.toBe('none');
      expect(getComputedStyle(longLabel).display).not.toBe('none');
      expect(getComputedStyle(shortLabel).display).toBe('none');
    }
  });
});

describe('TopBar keyboard focus rings', () => {
  it.each([
    { label: 'desktop', width: 1360 },
    { label: 'tablet', width: 768 },
  ])('shows unclipped focus rings on first, middle, and last TopBarItem links at $label ($width px)', async ({ label, width }) => {
    await page.viewport(width, 900);
    await renderApp();

    const home = host.querySelector<HTMLAnchorElement>('.cn-topbar-home')!;
    const items = [...host.querySelectorAll<HTMLAnchorElement>('.cn-topbar-item')];
    const actions = [...host.querySelectorAll<HTMLElement>('.cn-topbar-actions a, .cn-topbar-actions button')];

    // Tab to home link first.
    await userEvent.tab();
    expect(document.activeElement).toBe(home);
    assertFocusRingUnclipped(home, `${label} home`);

    // Tab through first, middle, and last nav items.
    for (const item of items) {
      await userEvent.tab();
      await nextFrame();
      expect(document.activeElement).toBe(item);
      assertFocusRingUnclipped(item, `${label} item "${item.textContent}"`);
    }

    // Tab through all three right-hand actions.
    for (const action of actions) {
      await userEvent.tab();
      await nextFrame();
      expect(document.activeElement).toBe(action);
      assertFocusRingUnclipped(action, `${label} action "${action.textContent || action.getAttribute('aria-label')}"`);
    }
  });

  it('keeps focus rings unclipped when tabbing across a horizontally scrolling nav list at tablet width (768px)', async () => {
    await page.viewport(768, 900);
    await renderApp({ items: NINE_ITEMS });

    const nav = host.querySelector<HTMLElement>('.cn-topbar-nav')!;
    const items = [...host.querySelectorAll<HTMLAnchorElement>('.cn-topbar-item')];
    expect(nav.scrollWidth).toBeGreaterThan(nav.clientWidth);

    // Tab past home link into the nav items.
    await userEvent.tab();
    const checkIndices = new Set([0, Math.floor(items.length / 2), items.length - 1]);
    for (let i = 0; i < items.length; i++) {
      await userEvent.tab();
      await nextFrame();
      expect(document.activeElement).toBe(items[i]);
      if (checkIndices.has(i)) {
        assertFocusRingUnclipped(items[i]!, `scrollable tablet item #${i} "${items[i]!.textContent}"`);
      }
    }
  });
});

describe('TopBar AccountMenu interaction', () => {
  it.each([1360, 768])('opens downward inside the viewport, supports keyboard navigation, and restores focus at %i px', async (width) => {
    const onSettings = vi.fn();
    const onSignOut = vi.fn();
    await page.viewport(width, 900);
    await renderApp({ onSettings, onSignOut });

    const accountBtn = host.querySelector<HTMLButtonElement>('.cn-account-button')!;
    expect(accountBtn.getAttribute('aria-expanded')).toBe('false');

    // Click to open.
    await userEvent.click(accountBtn);
    await nextFrame();
    expect(accountBtn.getAttribute('aria-expanded')).toBe('true');

    const menu = host.querySelector<HTMLElement>('[role="menu"]')!;
    expect(menu).not.toBeNull();
    const btnRect = accountBtn.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();
    expect(menuRect.top).toBeGreaterThanOrEqual(btnRect.bottom);
    expect(menuRect.left).toBeGreaterThanOrEqual(0);
    expect(menuRect.right).toBeLessThanOrEqual(width + 0.5);

    const menuItems = [...menu.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')];
    expect(document.activeElement).toBe(menuItems[0]);

    // ArrowDown moves to second item; Escape closes and returns focus to button.
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(menuItems[1]);
    await userEvent.keyboard('{Escape}');
    await nextFrame();
    expect(host.querySelector('[role="menu"]')).toBeNull();
    expect(accountBtn.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(accountBtn);

    // Re-open with ArrowDown and select the first item with Enter.
    await userEvent.keyboard('{ArrowDown}');
    await nextFrame();
    expect(host.querySelector('[role="menu"]')).not.toBeNull();
    await userEvent.keyboard('{Enter}');
    await nextFrame();
    expect(onSettings).toHaveBeenCalledTimes(1);
    expect(onSignOut).not.toHaveBeenCalled();
    expect(host.querySelector('[role="menu"]')).toBeNull();
    expect(document.activeElement).toBe(accountBtn);
  });
});

describe('TopBar accessibility across both themes and all Storybook brands', () => {
  const combinations = (['light', 'dark'] as const).flatMap((theme) =>
    Object.entries(BRANDS).map(([brandKey, brand]) => ({ theme, brandKey, brand })),
  );

  it.each(combinations)('passes axe-core for $brandKey in $theme theme (desktop and tablet)', async ({ theme, brand }) => {
    for (const width of [1360, 768]) {
      await page.viewport(width, 900);
      await renderApp({ brand, theme });
      const results = await axe.run(host);
      expect(results.violations, `${brand.name} (${theme}, ${width}px)`).toEqual([]);
    }
  });

  it.each(['light', 'dark'] as const)('passes axe-core with the bar AccountMenu open in %s theme', async (theme) => {
    await page.viewport(1360, 900);
    await renderApp({ brand: BRANDS.tailorleaf, theme });
    const accountBtn = host.querySelector<HTMLButtonElement>('.cn-account-button')!;
    await userEvent.click(accountBtn);
    await nextFrame();
    const results = await axe.run(host);
    expect(results.violations, `open AccountMenu (${theme})`).toEqual([]);
  });
});
