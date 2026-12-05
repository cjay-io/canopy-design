import '../styles/canopy.css';
import axe from 'axe-core';
import { useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { Canopy, Chip, Chips, Panel, Stack, Steps, Tabs, type AppBrand } from '../src/index.js';
import { BRANDS } from '../stories/brands.js';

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

function rotationDegrees(el: Element): number {
  const transform = getComputedStyle(el).transform;
  if (!transform || transform === 'none') return 0;
  const match = transform.match(/^matrix\(([^)]+)\)$/);
  if (!match) return Number.NaN;
  const [a, b] = match[1]!.split(',').map((n) => Number.parseFloat(n.trim())) as [number, number];
  return Math.atan2(b, a) * (180 / Math.PI);
}

function resolveColor(rootEl: Element, expr: string): string {
  const probe = document.createElement('span');
  probe.style.color = expr;
  rootEl.append(probe);
  const rgb = getComputedStyle(probe).color;
  probe.remove();
  return rgb;
}

function SelectionShowcase({ brand, theme }: { brand: AppBrand; theme: Theme }) {
  const [tab, setTab] = useState<'open' | 'review' | 'done'>('open');
  const [filter, setFilter] = useState<'all' | 'mine'>('mine');
  return (
    <Canopy brand={brand} theme={theme} style={{ padding: 24 }}>
      <main>
        <Panel>
          <Stack gap={5}>
            <Steps label="Weekly review" current={1} steps={['Clear inbox', 'Plan the week', 'Finish']} />
            <Tabs
              label="Queue"
              value={tab}
              onChange={setTab}
              tabs={[
                { value: 'open', label: 'Open', count: 4, content: <p style={{ margin: 0 }}>Open items</p> },
                { value: 'review', label: 'In review', count: 2, content: <p style={{ margin: 0 }}>Review items</p> },
                { value: 'done', label: 'Done', content: <p style={{ margin: 0 }}>Done items</p> },
              ]}
            />
            <Chips label="Owner">
              <Chip pressed={filter === 'all'} onPressedChange={() => setFilter('all')}>All</Chip>
              <Chip pressed={filter === 'mine'} onPressedChange={() => setFilter('mine')}>Mine</Chip>
            </Chips>
          </Stack>
        </Panel>
      </main>
    </Canopy>
  );
}

describe.each(['light', 'dark'] as const)('Audit 16: selection tilt in %s theme (browser)', (theme: Theme) => {
  it('tilts current step tile and selected tab count by -7deg, leaves others straight, and keeps chips as an ink pill', async () => {
    await page.viewport(1024, 768);
    root.render(<SelectionShowcase brand={BRANDS.tailorleaf!} theme={theme} />);
    await nextFrame();

    const stepNos = [...host.querySelectorAll('.cn-step-no')];
    expect(stepNos).toHaveLength(3);
    expect(rotationDegrees(stepNos[0]!)).toBeCloseTo(0, 1); // done
    expect(rotationDegrees(stepNos[1]!)).toBeCloseTo(-7, 0); // current
    expect(rotationDegrees(stepNos[2]!)).toBeCloseTo(0, 1); // next

    const tabList = host.querySelector('.cn-tab-list')!;
    const tabCounts = [...host.querySelectorAll('.cn-tab-count')];
    expect(tabCounts).toHaveLength(2);
    expect(getComputedStyle(tabCounts[0]!).display).not.toBe('inline');
    expect(rotationDegrees(tabCounts[0]!)).toBeCloseTo(-7, 0); // selected
    expect(rotationDegrees(tabCounts[1]!)).toBeCloseTo(0, 1); // unselected

    // Selected tilted count tile stays vertically inside the tab list without clipping
    const listRect = tabList.getBoundingClientRect();
    const countRect = tabCounts[0]!.getBoundingClientRect();
    expect(countRect.top).toBeGreaterThanOrEqual(listRect.top - 0.5);
    expect(countRect.bottom).toBeLessThanOrEqual(listRect.bottom + 0.5);

    // Switching tabs moves the tilt to the newly selected tab's count
    const reviewTab = host.querySelector<HTMLButtonElement>('[role="tab"][data-value="review"]')!;
    await userEvent.click(reviewTab);
    await expect.poll(() => rotationDegrees(tabCounts[1]!), { timeout: 1000 }).toBeCloseTo(-7, 0);
    await expect.poll(() => rotationDegrees(tabCounts[0]!), { timeout: 1000 }).toBeCloseTo(0, 1);

    // Chips keep the ink pill without tilt
    const cnRoot = host.querySelector('.cn-root')!;
    const pressedChip = host.querySelector<HTMLButtonElement>('.cn-chip[aria-pressed="true"]')!;
    expect(rotationDegrees(pressedChip)).toBeCloseTo(0, 1);
    expect(getComputedStyle(pressedChip).backgroundColor).toBe(resolveColor(cnRoot, 'var(--cn-text)'));
    expect(getComputedStyle(pressedChip).color).toBe(resolveColor(cnRoot, 'var(--cn-surface)'));

    // Passes axe-core contrast & accessibility checks
    const results = await axe.run(host);
    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
  });

  it('shows current step tile and selected tab count straight under Supportress (tilt: false)', async () => {
    await page.viewport(1024, 768);
    root.render(<SelectionShowcase brand={BRANDS.supportress!} theme={theme} />);
    await nextFrame();

    const currentStepNo = host.querySelector('.cn-step[data-state="current"] .cn-step-no')!;
    const selectedTabCount = host.querySelector('.cn-tab[aria-selected="true"] .cn-tab-count')!;
    const pressedChip = host.querySelector<HTMLButtonElement>('.cn-chip[aria-pressed="true"]')!;

    expect(rotationDegrees(currentStepNo)).toBeCloseTo(0, 1);
    expect(rotationDegrees(selectedTabCount)).toBeCloseTo(0, 1);
    expect(rotationDegrees(pressedChip)).toBeCloseTo(0, 1);

    const results = await axe.run(host);
    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
  });
});
