import '../styles/canopy.css';
import axe from 'axe-core';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import {
  AppShell,
  Button,
  Canopy,
  NavGroup,
  NavItem,
  NavSearch,
  PageHeader,
  Sidebar,
  TabBar,
  TabBarItem,
  Toast,
  TopBar,
  TopBarItem,
  contrast,
  deriveDarkNav,
  type AppBrand,
} from '../src/index.js';
import { BRANDS } from '../stories/brands.js';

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

function rgbStringToHex(colorStr: string): string {
  const rgbMatch = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (rgbMatch) {
    return (
      '#' +
      [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])]
        .map((n) => n.toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase()
    );
  }
  const srgbMatch = colorStr.match(/color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/);
  if (srgbMatch) {
    return (
      '#' +
      [Number(srgbMatch[1]), Number(srgbMatch[2]), Number(srgbMatch[3])]
        .map((f) => Math.max(0, Math.min(255, Math.round(f * 255))).toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase()
    );
  }
  throw new Error(`Expected rgb(...) or color(srgb ...) color, got: ${colorStr}`);
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const s = parseInt(hex.slice(i, i + 2), 16) / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function rgbToLab(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047;
  const y = (r * 0.2126729 + g * 0.7151522 + b * 0.0721750) / 1.0;
  const z = (r * 0.0193339 + g * 0.1191920 + b * 0.9503041) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const [fx, fy, fz] = [f(x), f(y), f(z)];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function deltaE(a: string, b: string): number {
  const [l1, a1, b1] = rgbToLab(a);
  const [l2, a2, b2] = rgbToLab(b);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

describe('dark mode accent-tinted nav surfaces', () => {
  it('Sidebar, TopBar, TabBar and Toast stay visibly distinct from ground and work panel for every toolbar brand', async () => {
    await page.viewport(1280, 800);

    const seenNavHexes = new Set<string>();

    for (const [id, brand] of Object.entries(BRANDS) as Array<[string, AppBrand]>) {
      root.render(
        <Canopy brand={brand} theme="dark">
          <AppShell
            nav={
              <Sidebar brandHref="#home" top={<NavSearch href="#search" />}>
                <NavGroup label="Workspace">
                  <NavItem href="#today" icon="inbox" current count={4}>Today</NavItem>
                  <NavItem href="#upcoming" icon="calendar" count={2}>Upcoming</NavItem>
                </NavGroup>
              </Sidebar>
            }
          >
            <PageHeader title="Today" />
            <TopBar homeHref="#home" label="Secondary">
              <TopBarItem href="#a" current>Overview</TopBarItem>
              <TopBarItem href="#b">Reports</TopBarItem>
            </TopBar>
            <Toast action={<Button>Undo</Button>}>Archived item</Toast>
            <TabBar label="Phone tabs">
              <TabBarItem href="#t1" icon="inbox" current>Today</TabBarItem>
              <TabBarItem href="#t2" icon="calendar">Upcoming</TabBarItem>
            </TabBar>
          </AppShell>
        </Canopy>,
      );
      await nextFrame();

      const shell = host.querySelector('.cn-shell')!;
      const panel = host.querySelector('.cn-shell-main')!;
      const sidebar = host.querySelector('.cn-nav')!;
      const topbar = host.querySelector('.cn-topbar')!;
      const tabbar = host.querySelector('.cn-tabbar')!;
      const toast = host.querySelector('.cn-toast')!;
      const activeItem = host.querySelector('.cn-nav-item[aria-current="page"]')!;
      const navItem = host.querySelector('.cn-nav-item:not([aria-current="page"])')!;
      const navLabel = host.querySelector('.cn-nav-label')!;

      const groundHex = rgbStringToHex(getComputedStyle(shell).backgroundColor);
      const panelHex = rgbStringToHex(getComputedStyle(panel).backgroundColor);
      const sidebarHex = rgbStringToHex(getComputedStyle(sidebar).backgroundColor);
      const topbarHex = rgbStringToHex(getComputedStyle(topbar).backgroundColor);
      const tabbarHex = rgbStringToHex(getComputedStyle(tabbar).backgroundColor);
      const toastHex = rgbStringToHex(getComputedStyle(toast).backgroundColor);
      const activeBgHex = rgbStringToHex(getComputedStyle(activeItem).backgroundColor);
      const activeFgHex = rgbStringToHex(getComputedStyle(activeItem).color);
      const navTextHex = rgbStringToHex(getComputedStyle(navItem).color);
      const navMutedHex = rgbStringToHex(getComputedStyle(navLabel).color);

      // Sidebar, TopBar, TabBar and Toast all carry the same brand-tinted dark nav color (within 1/255 float rounding of deriveDarkNav).
      const expectedNav = deriveDarkNav(brand.accent).nav;
      for (const offset of [1, 3, 5]) {
        expect(
          Math.abs(parseInt(sidebarHex.slice(offset, offset + 2), 16) - parseInt(expectedNav.slice(offset, offset + 2), 16)),
          `${id} sidebar ${sidebarHex} vs deriveDarkNav ${expectedNav}`,
        ).toBeLessThanOrEqual(1);
      }
      expect(topbarHex, `${id} topbar matches sidebar`).toBe(sidebarHex);
      expect(tabbarHex, `${id} tabbar matches sidebar`).toBe(sidebarHex);
      expect(toastHex, `${id} toast matches sidebar`).toBe(sidebarHex);
      seenNavHexes.add(sidebarHex);

      // Visibly distinct from both dark ground and dark work panel (higher luminance AND Delta-E >= 15).
      expect(luminance(sidebarHex), `${id} sidebar lighter than ground`).toBeGreaterThan(luminance(groundHex));
      expect(luminance(sidebarHex), `${id} sidebar lighter than work panel`).toBeGreaterThan(luminance(panelHex));
      expect(deltaE(sidebarHex, groundHex), `${id} sidebar vs ground Delta-E`).toBeGreaterThanOrEqual(15);
      expect(deltaE(sidebarHex, panelHex), `${id} sidebar vs panel Delta-E`).toBeGreaterThanOrEqual(15);

      // Nav text, muted labels and active item all keep >= 4.5:1 on the tinted sidebar.
      expect(contrast(navTextHex, sidebarHex), `${id} nav text contrast`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(navMutedHex, sidebarHex), `${id} muted label contrast`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(activeFgHex, activeBgHex), `${id} active item contrast`).toBeGreaterThanOrEqual(4.5);

      // Real axe-core accessibility check on the full rendered screen.
      const results = await axe.run(host);
      expect(results.violations, `${id}: ${JSON.stringify(results.violations, null, 2)}`).toEqual([]);
    }

    // Each toolbar brand produces its own distinct tinted dark sidebar.
    expect(seenNavHexes.size).toBe(Object.keys(BRANDS).length);
  });

  it('keeps the light-mode sidebar warm and neutral across brands', async () => {
    await page.viewport(1280, 800);
    const lightNavHexes = new Set<string>();
    for (const brand of [BRANDS.tickoff!, BRANDS.notes!, BRANDS.budget!]) {
      root.render(
        <Canopy brand={brand} theme="light">
          <AppShell nav={<Sidebar brandHref="#home"><NavGroup><NavItem href="#a" current>Today</NavItem></NavGroup></Sidebar>}>
            <PageHeader title="Today" />
          </AppShell>
        </Canopy>,
      );
      await nextFrame();
      lightNavHexes.add(rgbStringToHex(getComputedStyle(host.querySelector('.cn-nav')!).backgroundColor));
    }
    expect(lightNavHexes.size).toBe(1);
  });
});
