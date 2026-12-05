import '../styles/canopy.css';
import '../packages/blocks/styles/blocks.css';
import { createRoot, type Root } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { Canopy, contrast } from '../src/index.js';
import { ButtonLink, SiteHeader } from '../packages/blocks/src/index.js';
import { BRANDS } from '../stories/brands.js';

let host: HTMLDivElement;
let root: Root;

beforeEach(async () => {
  await page.viewport(375, 700);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  root.unmount();
  host.remove();
});

function rgbToHex(rgb: string): string {
  const [r, g, b] = rgb.match(/\d+(\.\d+)?/g)!.slice(0, 3).map((n) => Math.round(Number(n)));
  return `#${[r, g, b].map((n) => (n ?? 0).toString(16).padStart(2, '0')).join('')}`;
}

function openMenu(accent: string, theme: 'light' | 'dark') {
  flushSync(() =>
    root.render(
      <Canopy brand={{ name: 'demo', accent, glyph: 'D' }} theme={theme}>
        <SiteHeader
          links={[{ href: '#pricing', label: 'Pricing' }]}
          actions={
            <>
              <ButtonLink href="/in" variant="quiet">Sign in</ButtonLink>
              <ButtonLink href="/start" variant="primary">Start</ButtonLink>
            </>
          }
        />
      </Canopy>,
    ),
  );
  const menu = host.querySelector<HTMLDetailsElement>('.cn-site-menu')!;
  menu.open = true;
  const primary = menu.querySelector<HTMLAnchorElement>('.cn-site-menu-actions .cn-btn-primary')!;
  const plain = menu.querySelector<HTMLAnchorElement>('.cn-site-menu-nav > a')!;
  return { primary, plain };
}

describe('SiteHeader mobile menu', () => {
  for (const theme of ['light', 'dark'] as const) {
    for (const brand of Object.values(BRANDS)) {
      it(`keeps the primary action readable on ${brand.accent} (${theme})`, () => {
        const { primary } = openMenu(brand.accent, theme);
        const style = getComputedStyle(primary);
        expect(rgbToHex(style.color)).toBe(resolveColor(primary, 'var(--cn-on-accent)'));
        expect(contrast(rgbToHex(style.color), rgbToHex(style.backgroundColor))).toBeGreaterThanOrEqual(4.5);
      });
    }
  }

  it('keeps the primary action readable on hover', async () => {
    const { primary } = openMenu('#4E7D1E', 'light');
    await userEvent.hover(primary);
    const style = getComputedStyle(primary);
    expect(rgbToHex(style.color)).toBe(resolveColor(primary, 'var(--cn-on-accent)'));
    expect(contrast(rgbToHex(style.color), rgbToHex(style.backgroundColor))).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps a dark ButtonLink readable on hover anywhere', async () => {
    flushSync(() =>
      root.render(
        <Canopy brand={{ name: 'demo', accent: '#4E7D1E', glyph: 'D' }}>
          <ButtonLink href="/x" variant="dark">Go</ButtonLink>
        </Canopy>,
      ),
    );
    const link = host.querySelector<HTMLAnchorElement>('.cn-btn-dark')!;
    await userEvent.hover(link);
    const style = getComputedStyle(link);
    expect(contrast(rgbToHex(style.color), rgbToHex(style.backgroundColor))).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps plain menu links in the text color, with the sunk background on hover', async () => {
    const { plain } = openMenu('#4E7D1E', 'light');
    expect(rgbToHex(getComputedStyle(plain).color)).toBe(resolveColor(plain, 'var(--cn-text)'));
    await userEvent.hover(plain);
    const hovered = getComputedStyle(plain);
    expect(rgbToHex(hovered.color)).toBe(resolveColor(plain, 'var(--cn-text)'));
    expect(rgbToHex(hovered.backgroundColor)).toBe(resolveColor(plain, 'var(--cn-surface-sunk)'));
  });

  it('lets a one-class link rule still set its own hover color', async () => {
    const style = document.createElement('style');
    style.textContent = '.custom-link:hover { color: rgb(1, 2, 3); }';
    document.head.append(style);
    flushSync(() =>
      root.render(
        <Canopy brand={{ name: 'demo', accent: '#4E7D1E', glyph: 'D' }}>
          <a className="custom-link" href="/x">Plain</a>
        </Canopy>,
      ),
    );
    const link = host.querySelector<HTMLAnchorElement>('.custom-link')!;
    await userEvent.hover(link);
    expect(getComputedStyle(link).color).toBe('rgb(1, 2, 3)');
    style.remove();
  });
});

/** Resolves a CSS color value to hex by painting it on a probe inside the same element. */
function resolveColor(inside: HTMLElement, value: string): string {
  const probe = document.createElement('span');
  probe.style.color = value;
  inside.append(probe);
  const hex = rgbToHex(getComputedStyle(probe).color);
  probe.remove();
  return hex;
}
