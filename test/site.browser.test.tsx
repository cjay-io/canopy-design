import '../styles/canopy.css';
import '../packages/blocks/styles/blocks.css';
import axe from 'axe-core';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { Canopy, contrast, type AppBrand } from '../src/index.js';
import { BRANDS } from '../stories/brands.js';
import { FullPage, HeroWithLinks } from '../stories/Site.stories.js';

type Theme = 'light' | 'dark';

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

async function renderFullPage(brand: AppBrand = BRANDS.tickoff!, theme: Theme = 'light') {
  const renderStory = FullPage.render!;
  root.render(
    <Canopy brand={brand} theme={theme} style={{ minHeight: '100vh' }}>
      {renderStory({} as never, {} as never)}
    </Canopy>,
  );
  await nextFrame();
}

describe('Public site FullPage browser layout and Canopy character', () => {
  it('shows the hero headline, lead sentence, primary action, and SiteShell above the 1280x800 fold', async () => {
    await page.viewport(1280, 800);
    await renderFullPage(BRANDS.tickoff!, 'light');

    const hero = host.querySelector('.cn-hero');
    const h1 = host.querySelector('.cn-hero h1');
    const lead = host.querySelector('.cn-hero-lead');
    const action = host.querySelector('.cn-hero-actions a.cn-btn-primary');
    const shell = host.querySelector('.cn-hero .cn-site-shell');
    const sidebar = host.querySelector('.cn-hero .cn-site-shell-nav');
    const panel = host.querySelector('.cn-hero .cn-site-shell-panel');

    expect(hero).not.toBeNull();
    expect(h1).not.toBeNull();
    expect(lead).not.toBeNull();
    expect(action).not.toBeNull();
    expect(shell).not.toBeNull();
    expect(sidebar).not.toBeNull();
    expect(panel).not.toBeNull();

    for (const el of [h1!, lead!, action!]) {
      const rect = el.getBoundingClientRect();
      expect(rect.top).toBeGreaterThanOrEqual(0);
      expect(rect.bottom).toBeLessThanOrEqual(800);
      expect(rect.height).toBeGreaterThan(0);
    }

    const shellRect = shell!.getBoundingClientRect();
    const h1Rect = h1!.getBoundingClientRect();
    expect(shellRect.left).toBeGreaterThan(h1Rect.right - 20);
    expect(shellRect.top).toBeLessThan(800);

    // Panel has the tilted card deck pseudo-element behind it.
    const deck = getComputedStyle(panel!, '::before');
    expect(deck.content).not.toBe('none');
    expect(deck.transform).not.toBe('none');
  });

  it('renders features as hairline-divided rows led by tilted tiles and avoids cards inside cards or announcing eyebrows', async () => {
    await page.viewport(1440, 900);
    await renderFullPage(BRANDS.tickoff!, 'light');

    // No announcing eyebrows anywhere on the full page.
    expect(host.querySelector('.cn-hero-eyebrow')).toBeNull();
    expect(host.querySelector('.cn-site-eyebrow')).toBeNull();

    // Features stack vertically as rows, with each tilted tile to the left of its title.
    const items = [...host.querySelectorAll('.cn-features .cn-feature')];
    expect(items.length).toBeGreaterThanOrEqual(3);
    const rects = items.map((el) => el.getBoundingClientRect());
    expect(rects[1]!.top).toBeGreaterThan(rects[0]!.bottom - 2);
    expect(rects[2]!.top).toBeGreaterThan(rects[1]!.bottom - 2);

    const tile = items[0]!.querySelector('.cn-feature-icon')!;
    const title = items[0]!.querySelector('.cn-feature-title')!;
    expect(tile.getBoundingClientRect().right).toBeLessThanOrEqual(title.getBoundingClientRect().left + 1);
    expect(getComputedStyle(tile).transform).not.toBe('none');

    // SiteSection is a flat band (no rounded outer card wrapping inner cards).
    const sections = [...host.querySelectorAll('.cn-site-section')];
    expect(sections.length).toBeGreaterThanOrEqual(2);
    for (const sec of sections) {
      expect(parseFloat(getComputedStyle(sec).borderTopLeftRadius)).toBe(0);
    }

    // Marketing buttons stand at least 44px tall.
    const buttons = [...host.querySelectorAll('.cn-site-main a.cn-btn')];
    expect(buttons.length).toBeGreaterThan(0);
    for (const btn of buttons) {
      expect(btn.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    }
  });

  it('straightens every tilted tile and deck when brand.tilt is false', async () => {
    await page.viewport(1280, 800);
    await renderFullPage(BRANDS.supportress!, 'light');

    const tile = host.querySelector('.cn-feature-icon')!;
    const panel = host.querySelector('.cn-site-shell-panel')!;
    expect(['none', 'matrix(1, 0, 0, 1, 0, 0)']).toContain(getComputedStyle(tile).transform);
    expect(['none', 'matrix(1, 0, 0, 1, 0, 0)']).toContain(getComputedStyle(panel, '::before').transform);
  });

  it('has zero horizontal overflow from 320px to 1920px', async () => {
    for (const width of [320, 375, 1280, 1440, 1920]) {
      await page.viewport(width, 800);
      await renderFullPage(BRANDS.tickoff!, 'light');
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width + 1);
    }
  });

  it.each([
    ['tickoff', 'light'],
    ['tickoff', 'dark'],
    ['supportress', 'light'],
    ['agentthumbs', 'dark'],
  ] as const)('passes axe-core accessibility checks for %s in %s theme', async (brandKey, theme) => {
    await page.viewport(1280, 800);
    await renderFullPage(BRANDS[brandKey]!, theme);
    const results = await axe.run(host, { rules: { region: { enabled: false } } });
    expect(results.violations).toEqual([]);
  });
});

function colorToHex(colorStr: string): string {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = colorStr;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return ('#' + [r, g, b].map((n) => n!.toString(16).padStart(2, '0')).join('')).toUpperCase();
}

function resolveTokenHex(inside: Element, token: string): string {
  const probe = document.createElement('span');
  probe.style.color = `var(${token})`;
  inside.append(probe);
  const hex = colorToHex(getComputedStyle(probe).color);
  probe.remove();
  return hex;
}

function effectiveBackgroundHex(el: Element): string {
  const ancestors: Element[] = [];
  for (let cur: Element | null = el; cur; cur = cur.parentElement) {
    ancestors.push(cur);
  }
  ancestors.reverse();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 1, 1);
  for (const node of ancestors) {
    const bg = getComputedStyle(node).backgroundColor;
    if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1, 1);
    }
  }
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return ('#' + [r, g, b].map((n) => n!.toString(16).padStart(2, '0')).join('')).toUpperCase();
}

describe('Hero eyebrow and note links', () => {
  const brandEntries = Object.entries(BRANDS) as Array<[string, AppBrand]>;

  async function renderHeroWithLinks(brand: AppBrand = BRANDS.tickoff!, theme: Theme = 'light') {
    const renderStory = HeroWithLinks.render!;
    root.render(
      <Canopy brand={brand} theme={theme} style={{ minHeight: '100vh' }}>
        <main>{renderStory({} as never, {} as never)}</main>
      </Canopy>,
    );
    await nextFrame();
  }

  it('Hero eyebrow and note links story renders links in both slots', async () => {
    await page.viewport(1280, 800);
    await renderHeroWithLinks(BRANDS.tickoff!, 'light');

    const cnRoot = host.querySelector('.cn-root')!;
    const eyebrowLink = host.querySelector<HTMLAnchorElement>('.cn-hero-eyebrow a');
    const noteLink = host.querySelector<HTMLAnchorElement>('.cn-hero-note a');

    expect(eyebrowLink).not.toBeNull();
    expect(noteLink).not.toBeNull();
    expect(eyebrowLink!.getAttribute('href')).toBeTruthy();
    expect(noteLink!.getAttribute('href')).toBeTruthy();

    // Open-ground Hero sits directly on --cn-ground in light and dark themes.
    const groundHex = resolveTokenHex(cnRoot, '--cn-ground');
    expect(effectiveBackgroundHex(eyebrowLink!)).toBe(groundHex);
    expect(effectiveBackgroundHex(noteLink!)).toBe(groundHex);
  });

  it('Hero eyebrow and note links meet 4.5:1 contrast at rest and on hover across all brands and both themes', async () => {
    await page.viewport(1280, 800);

    for (const theme of ['light', 'dark'] as const) {
      for (const [brandKey, brand] of brandEntries) {
        await renderHeroWithLinks(brand, theme);

        const cnRoot = host.querySelector('.cn-root')!;
        const title = host.querySelector<HTMLElement>('.cn-hero-title')!;
        const eyebrowLink = host.querySelector<HTMLAnchorElement>('.cn-hero-eyebrow a')!;
        const noteLink = host.querySelector<HTMLAnchorElement>('.cn-hero-note a')!;
        expect(eyebrowLink, `${brandKey} (${theme}) eyebrow link`).not.toBeNull();
        expect(noteLink, `${brandKey} (${theme}) note link`).not.toBeNull();

        const expectedRestHex = resolveTokenHex(cnRoot, '--cn-accent-ink');
        const expectedHoverHex = resolveTokenHex(cnRoot, '--cn-text');

        // Keep the pointer on the non-interactive heading before measuring rest states.
        await userEvent.hover(title);
        await nextFrame();

        for (const [slot, link] of [
          ['eyebrow', eyebrowLink],
          ['note', noteLink],
        ] as const) {
          expect(link.matches(':hover'), `${brandKey} (${theme}) ${slot} link should start unhovered`).toBe(false);

          const bgHex = effectiveBackgroundHex(link);
          const restFgHex = colorToHex(getComputedStyle(link).color);
          expect(restFgHex, `${brandKey} (${theme}) ${slot} rest color`).toBe(expectedRestHex);
          expect(
            contrast(restFgHex, bgHex),
            `${brandKey} (${theme}) ${slot} rest contrast (${restFgHex} on ${bgHex})`,
          ).toBeGreaterThanOrEqual(4.5);

          await userEvent.hover(link);
          await nextFrame();
          expect(link.matches(':hover'), `${brandKey} (${theme}) ${slot} link should be hovered`).toBe(true);

          const hoverBgHex = effectiveBackgroundHex(link);
          const hoverFgHex = colorToHex(getComputedStyle(link).color);
          expect(hoverFgHex, `${brandKey} (${theme}) ${slot} hover color`).toBe(expectedHoverHex);
          expect(
            contrast(hoverFgHex, hoverBgHex),
            `${brandKey} (${theme}) ${slot} hover contrast (${hoverFgHex} on ${hoverBgHex})`,
          ).toBeGreaterThanOrEqual(4.5);

          await userEvent.hover(title);
          await nextFrame();
        }

        const results = await axe.run(host);
        expect(results.violations, `${brandKey} (${theme}): ${JSON.stringify(results.violations, null, 2)}`).toEqual([]);
      }
    }
  });
});
