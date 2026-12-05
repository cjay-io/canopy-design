import '../styles/canopy.css';
import axe from 'axe-core';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  Badge,
  Button,
  Canopy,
  Check,
  Inline,
  Mark,
  Meter,
  Notice,
  Panel,
  Stack,
  Tag,
  deriveAccent,
  type AppBrand,
} from '../src/index.js';
import { BRANDS } from '../stories/brands.js';

type Theme = 'light' | 'dark';

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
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

function hexToRgb(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

function computedTokenRgb(rootEl: Element, tokenName: string): [number, number, number] {
  const probe = document.createElement('span');
  probe.style.color = `var(${tokenName})`;
  rootEl.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();

  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r!, g!, b!];
}

const brandEntries = Object.entries(BRANDS) as Array<[string, AppBrand]>;

describe.each(['light', 'dark'] as const)('OKLCH accent tints in %s theme (browser)', (theme: Theme) => {
  it.each(brandEntries)('CSS --cn-accent-* tokens match deriveAccent for %s', async (_key, brand) => {
    root.render(
      <Canopy brand={brand} theme={theme}>
        <Panel>
          <p>Probe</p>
        </Panel>
      </Canopy>,
    );
    await nextFrame();

    const cnRoot = host.querySelector('.cn-root')!;
    const derived = deriveAccent(brand.accent, theme);
    const pairs: Array<[string, string]> = [
      ['--cn-accent', derived.accent],
      ['--cn-accent-soft', derived.soft],
      ['--cn-accent-ink', derived.ink],
      ['--cn-accent-on-dark', derived.onDark],
      ['--cn-accent-active', derived.active],
      ['--cn-accent-avatar', derived.avatar],
    ];

    for (const [token, expectedHex] of pairs) {
      const actual = computedTokenRgb(cnRoot, token);
      const expected = hexToRgb(expectedHex);
      const maxChannelDiff = Math.max(...actual.map((v, i) => Math.abs(v - expected[i]!)));
      expect(
        maxChannelDiff,
        `${brand.name} (${theme}) ${token}: browser rgb(${actual.join(',')}) vs deriveAccent ${expectedHex} rgb(${expected.join(',')})`,
      ).toBeLessThanOrEqual(1);
    }
  });

  it.each(brandEntries)('Accent tryout components pass axe-core for %s', async (_key, brand) => {
    root.render(
      <Canopy brand={brand} theme={theme} style={{ padding: 24 }}>
        <main>
          <Panel>
            <Stack gap={4}>
              <Inline>
                <Mark />
                <Button variant="primary" icon="plus">Add</Button>
                <Badge>12 open</Badge>
                <Tag>Tag</Tag>
                <Check label="Done" defaultChecked />
              </Inline>
              <Notice tone="accent" icon="sparkle">The soft tint with accent ink on it.</Notice>
              <p><a href="#accent-link">Accent link on surface</a></p>
              <Meter label="Progress" value={3} max={5} />
            </Stack>
          </Panel>
        </main>
      </Canopy>,
    );
    await nextFrame();

    const results = await axe.run(host);
    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
  });
});
