import '../styles/canopy.css';
import axe from 'axe-core';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { Badge, Canopy, Notice, Panel, Stack, SyncAvatar, Toast, type AppBrand, type StatusTone } from '../src/index.js';

type Theme = 'light' | 'dark';
const brand: AppBrand = { name: 'demo', accent: '#1A7F53', glyph: 'D' };
const STATUS_TONES: readonly StatusTone[] = ['success', 'warning', 'info', 'danger'];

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

describe.each(['light', 'dark'] as const)('Audit 13 status colors in %s theme (browser)', (theme: Theme) => {
  it('renders Notice, Badge, Toast, and SyncAvatar with status tokens and zero axe violations', async () => {
    await page.viewport(1024, 768);
    root.render(
      <Canopy brand={brand} theme={theme} style={{ padding: 24 }}>
        <main>
          <Panel>
            <Stack gap={4}>
              {STATUS_TONES.map((tone) => (
                <Notice key={tone} tone={tone}>
                  {`${tone} notice text`}
                </Notice>
              ))}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Badge>Default</Badge>
                <Badge tone="neutral">Neutral</Badge>
                {STATUS_TONES.map((tone) => (
                  <Badge key={tone} tone={tone}>
                    {tone}
                  </Badge>
                ))}
              </div>
              <Stack gap={2} align="start">
                <Toast>Saved draft</Toast>
                {STATUS_TONES.map((tone) => (
                  <Toast key={tone} tone={tone}>
                    {`${tone} toast message`}
                  </Toast>
                ))}
              </Stack>
              <div style={{ display: 'flex', gap: 16 }}>
                <SyncAvatar name="Ada Lovelace" sync="synced" />
                <SyncAvatar name="Ada Lovelace" sync="syncing" />
                <SyncAvatar name="Ada Lovelace" sync="offline" />
                <SyncAvatar name="Ada Lovelace" sync="signin" />
              </div>
            </Stack>
          </Panel>
        </main>
      </Canopy>,
    );
    await nextFrame();

    const cnRoot = host.querySelector('.cn-root')!;

    for (const tone of STATUS_TONES) {
      const expectedSoft = resolveColor(cnRoot, `var(--cn-${tone}-soft)`);
      const expectedInk = resolveColor(cnRoot, `var(--cn-${tone}-ink)`);
      expect(expectedSoft, `--cn-${tone}-soft resolved`).not.toBe('');
      expect(expectedInk, `--cn-${tone}-ink resolved`).not.toBe('');

      const notice = host.querySelector<HTMLElement>(`.cn-notice[data-tone="${tone}"]`)!;
      expect(getComputedStyle(notice).backgroundColor, `Notice ${tone} background`).toBe(expectedSoft);
      expect(getComputedStyle(notice).color, `Notice ${tone} color`).toBe(expectedInk);
      expect(notice.querySelector('svg'), `Notice ${tone} icon`).not.toBeNull();

      const badge = host.querySelector<HTMLElement>(`.cn-badge[data-tone="${tone}"]`)!;
      expect(getComputedStyle(badge).backgroundColor, `Badge ${tone} background`).toBe(expectedSoft);
      expect(getComputedStyle(badge).color, `Badge ${tone} color`).toBe(expectedInk);
      expect(badge.querySelector('svg'), `Badge ${tone} icon`).not.toBeNull();

      const toast = host.querySelector<HTMLElement>(`.cn-toast[data-tone="${tone}"]`)!;
      expect(toast.querySelector('svg'), `Toast ${tone} icon`).not.toBeNull();
    }

    // Sync ring uses --cn-warning with dashed style
    const syncingRing = host.querySelector<HTMLElement>('.cn-avatar-ring[data-sync="syncing"]')!;
    const warningRgb = resolveColor(cnRoot, 'var(--cn-warning)');
    expect(getComputedStyle(syncingRing).borderTopStyle).toBe('dashed');
    expect(getComputedStyle(syncingRing).borderTopColor).toBe(warningRgb);

    const results = await axe.run(host);
    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
  });
});
