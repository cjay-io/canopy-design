import '../styles/canopy.css';
import axe from 'axe-core';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import {
  Breadcrumbs,
  Canopy,
  PageHeader,
  Panel,
  Stack,
  type AppBrand,
  type BreadcrumbItem,
} from '../src/index.js';
import { BRANDS } from '../stories/brands.js';

type Theme = 'light' | 'dark';

const defaultBrand: AppBrand = { name: 'demo', accent: '#1A7F53', glyph: 'D' };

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

function resolveColor(rootEl: Element, expr: string): string {
  const probe = document.createElement('span');
  probe.style.color = expr;
  rootEl.append(probe);
  const rgb = getComputedStyle(probe).color;
  probe.remove();
  return rgb;
}

function assertFocusRingUnclipped(el: HTMLElement, rootEl: Element, contextLabel: string) {
  expect(el.matches(':focus-visible'), `${contextLabel}: should match :focus-visible`).toBe(true);
  const style = getComputedStyle(el);
  const outlineWidth = parseFloat(style.outlineWidth);
  const outlineOffset = parseFloat(style.outlineOffset);
  const focusRgb = resolveColor(rootEl, 'var(--cn-focus)');

  expect(style.outlineStyle, `${contextLabel}: outlineStyle`).not.toBe('none');
  expect(outlineWidth, `${contextLabel}: outlineWidth`).toBeGreaterThanOrEqual(2);
  expect(style.outlineColor, `${contextLabel}: warm focus color`).toBe(focusRgb);

  const outward = Math.max(0, outlineWidth + outlineOffset);
  const rect = el.getBoundingClientRect();
  const ring = {
    top: rect.top - outward,
    bottom: rect.bottom + outward,
    left: rect.left - outward,
    right: rect.right + outward,
  };

  expect(ring.top, `${contextLabel}: top within viewport`).toBeGreaterThanOrEqual(-0.5);
  expect(ring.left, `${contextLabel}: left within viewport`).toBeGreaterThanOrEqual(-0.5);
  expect(ring.right, `${contextLabel}: right within viewport`).toBeLessThanOrEqual(window.innerWidth + 0.5);
  expect(ring.bottom, `${contextLabel}: bottom within viewport`).toBeLessThanOrEqual(window.innerHeight + 0.5);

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

describe('Breadcrumbs keyboard behavior and warm focus rings', () => {
  it('tabs through ancestor links in document order, skips disabled ancestors and current page, and activates on Enter', async () => {
    await page.viewport(1280, 800);
    const onHomeClick = vi.fn((e: React.MouseEvent<HTMLAnchorElement>) => e.preventDefault());
    const onWorkspaceClick = vi.fn((e: React.MouseEvent<HTMLAnchorElement>) => e.preventDefault());

    const items: BreadcrumbItem[] = [
      { key: 'home', label: 'Home', href: '#home', onClick: onHomeClick },
      { key: 'restricted', label: 'Archived Division', href: '#restricted', disabled: true },
      { key: 'workspace', label: 'Workspaces', href: '#workspaces', onClick: onWorkspaceClick },
      { key: 'unavailable', label: 'External Group' },
      { key: 'current', label: 'Breadcrumbs' },
    ];

    root.render(
      <Canopy brand={defaultBrand} theme="light" style={{ padding: 24 }}>
        <main>
          <Panel>
            <Stack gap={4}>
              <Breadcrumbs items={items} />
              <PageHeader title="Breadcrumbs" />
              <button type="button" id="after-btn">After</button>
            </Stack>
          </Panel>
        </main>
      </Canopy>,
    );
    await nextFrame();

    const cnRoot = host.querySelector('.cn-root')!;
    const links = [...host.querySelectorAll<HTMLAnchorElement>('.cn-breadcrumb-link')];
    const afterBtn = host.querySelector<HTMLButtonElement>('#after-btn')!;
    expect(links.map((a) => a.textContent)).toEqual(['Home', 'Workspaces']);

    // Tab reaches first ancestor link ("Home").
    await userEvent.tab();
    await nextFrame();
    expect(document.activeElement).toBe(links[0]);
    assertFocusRingUnclipped(links[0]!, cnRoot, 'desktop first link');

    // Enter activates focused ancestor link.
    await userEvent.keyboard('{Enter}');
    expect(onHomeClick).toHaveBeenCalledTimes(1);

    // Tab skips the disabled ancestor and reaches "Workspaces".
    await userEvent.tab();
    await nextFrame();
    expect(document.activeElement).toBe(links[1]);
    assertFocusRingUnclipped(links[1]!, cnRoot, 'desktop second link');

    // Enter activates second ancestor link.
    await userEvent.keyboard('{Enter}');
    expect(onWorkspaceClick).toHaveBeenCalledTimes(1);

    // Next Tab skips unavailable ancestor and current page, moving straight to the next focusable control.
    await userEvent.tab();
    await nextFrame();
    expect(document.activeElement).toBe(afterBtn);

    // Shift+Tab returns to "Workspaces", then "Home" in reverse document order.
    await userEvent.tab({ shift: true });
    await nextFrame();
    expect(document.activeElement).toBe(links[1]);
    await userEvent.tab({ shift: true });
    await nextFrame();
    expect(document.activeElement).toBe(links[0]);
  });
});

describe('Breadcrumbs narrow phone layout, wrapping long paths, and 44px touch targets', () => {
  it.each([375, 320])('wraps deep long paths without hiding destinations, without overflow, with >=44px targets and unclipped focus rings at %ipx', async (width) => {
    await page.viewport(width, 800);
    const items: BreadcrumbItem[] = [
      { key: 'home', label: 'Home', href: '#home' },
      { key: 'org', label: 'Platform Engineering Organization', href: '#org' },
      { key: 'sys', label: 'Shared Design Systems & Accessibility Foundations', href: '#sys' },
      { key: 'cat', label: 'Navigation', href: '#nav' },
      { key: 'cur', label: 'Breadcrumbs and Hierarchical Page Orientation' },
    ];

    root.render(
      <Canopy brand={defaultBrand} theme="light" style={{ padding: 16 }}>
        <main>
          <Panel>
            <Stack gap={4}>
              <Breadcrumbs items={items} />
              <PageHeader title="Breadcrumbs" />
            </Stack>
          </Panel>
        </main>
      </Canopy>,
    );
    await nextFrame();

    const cnRoot = host.querySelector('.cn-root')!;
    const links = [...host.querySelectorAll<HTMLAnchorElement>('.cn-breadcrumb-link')];
    const current = host.querySelector<HTMLElement>('.cn-breadcrumb-current')!;

    // Zero horizontal overflow at narrow phone widths.
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);

    // Every ancestor link and the current page stay visible and within viewport bounds.
    for (const el of [...links, current]) {
      const r = el.getBoundingClientRect();
      expect(r.width, `visible width for ${el.textContent}`).toBeGreaterThan(0);
      expect(r.height, `visible height for ${el.textContent}`).toBeGreaterThan(0);
      expect(r.left, `left bound for ${el.textContent}`).toBeGreaterThanOrEqual(0);
      expect(r.right, `right bound for ${el.textContent}`).toBeLessThanOrEqual(width + 0.5);
    }

    // Every interactive ancestor link meets >= 44x44px touch hit area and keeps unclipped focus ring.
    for (const link of links) {
      const r = link.getBoundingClientRect();
      expect(r.height, `touch height >= 44 for ${link.textContent}`).toBeGreaterThanOrEqual(44);
      expect(r.width, `touch width >= 44 for ${link.textContent}`).toBeGreaterThanOrEqual(44);

      await userEvent.tab();
      await nextFrame();
      expect(document.activeElement).toBe(link);
      assertFocusRingUnclipped(link, cnRoot, `phone ${width}px "${link.textContent}"`);
    }
  });
});

describe('Breadcrumbs accessibility across both themes and all six Storybook brands', () => {
  const combinations = (['light', 'dark'] as const).flatMap((theme) =>
    Object.entries(BRANDS).map(([brandKey, brand]) => ({ theme, brandKey, brand })),
  );

  it.each(combinations)('passes axe-core for $brandKey in $theme theme (desktop and phone)', async ({ theme, brand }) => {
    for (const width of [1280, 375]) {
      await page.viewport(width, 900);
      root.render(
        <Canopy brand={brand} theme={theme} style={{ padding: 16 }}>
          <main>
            <Panel>
              <Stack gap={5}>
                <Breadcrumbs
                  label="Populated breadcrumb"
                  items={[
                    { key: 'home', label: 'Home', href: '#home' },
                    { key: 'projects', label: 'Projects', href: '#projects' },
                    { key: 'alpha', label: 'Project Alpha' },
                  ]}
                />
                <Breadcrumbs
                  label="Disabled ancestor breadcrumb"
                  items={[
                    { key: 'home', label: 'Home', href: '#home' },
                    { key: 'archived', label: 'Archived Folder', href: '#archived', disabled: true },
                    { key: 'unavailable', label: 'Unlinked Group' },
                    { key: 'doc', label: 'Specification' },
                  ]}
                />
                <Breadcrumbs
                  label="Single page breadcrumb"
                  items={[{ key: 'only', label: 'Overview' }]}
                />
                <Breadcrumbs
                  label="Long labels breadcrumb"
                  items={[
                    { key: 'a', label: 'Quarterly Operations & Regional Compliance Archive', href: '#a' },
                    { key: 'b', label: 'Cross-Department Accessibility Verification Records', href: '#b' },
                    { key: 'c', label: 'December 2026 Design System Breadcrumbs Audit' },
                  ]}
                />
                <PageHeader title="Breadcrumbs" />
              </Stack>
            </Panel>
          </main>
        </Canopy>,
      );
      await nextFrame();
      const results = await axe.run(host);
      expect(results.violations, `${brand.name} (${theme}, ${width}px): ${JSON.stringify(results.violations)}`).toEqual([]);
    }
  });
});
