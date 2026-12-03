import '../styles/canopy.css';
import axe from 'axe-core';
import { useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import {
  Canopy,
  FlowDiagram,
  type AppBrand,
  type FlowEdge,
  type FlowNode,
} from '../src/index.js';
import { BRANDS } from '../stories/brands.js';

type Theme = 'light' | 'dark';

const SAMPLE_NODES: FlowNode[] = [
  { id: 'greet', title: 'Greeting', badge: 'Message', body: 'Welcome the visitor and ask what brings them here.' },
  { id: 'triage', title: 'Choose topic', badge: 'Branch', body: 'Route billing, technical, or general questions.' },
  { id: 'email', title: 'Collect email', badge: 'Input', body: 'Ask for a reply address.', problems: ['Validation pattern is empty'] },
  { id: 'review', title: 'Check status', badge: 'Condition', body: 'Inspect queue availability.' },
  { id: 'handoff', title: 'Assign queue', badge: 'Action', body: 'Send the conversation to the next open agent.' },
  { id: 'legacy', title: 'Legacy fallback', badge: 'Draft', body: 'Not connected to the start step.', problems: ['Unreachable from start', 'Missing next step'] },
];

const SAMPLE_EDGES: FlowEdge[] = [
  { from: 'greet', to: 'triage', label: 'Start' },
  { from: 'triage', to: 'email', label: 'Needs reply' },
  { from: 'triage', to: 'review', label: 'Live queue' },
  { from: 'email', to: 'email', label: 'Retry' },
  { from: 'email', to: 'handoff', label: 'Valid' },
  { from: 'review', to: 'handoff', label: 'Online' },
  { from: 'review', to: 'greet', label: 'Restart' },
];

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

function Harness({
  brand = BRANDS.supportress!,
  theme = 'light',
  initialSelected = 'email',
  onSelectSpy,
}: {
  brand?: AppBrand;
  theme?: Theme;
  initialSelected?: string | null;
  onSelectSpy?: (id: string) => void;
}) {
  const [selected, setSelected] = useState<string | null>(initialSelected);
  return (
    <Canopy brand={brand} theme={theme} style={{ padding: 12, maxWidth: '100%' }}>
      <FlowDiagram
        label="Example automation flow"
        nodes={SAMPLE_NODES}
        edges={SAMPLE_EDGES}
        start="greet"
        selected={selected}
        onSelect={(id) => {
          setSelected(id);
          onSelectSpy?.(id);
        }}
      />
    </Canopy>
  );
}

function assertFocusRingUnclipped(el: HTMLElement, contextLabel: string) {
  expect(el.matches(':focus-visible'), `${contextLabel}: should match :focus-visible`).toBe(true);
  const style = getComputedStyle(el);
  const outlineWidth = parseFloat(style.outlineWidth);
  const outlineOffset = parseFloat(style.outlineOffset);
  expect(style.outlineStyle, `${contextLabel}: outlineStyle`).not.toBe('none');
  expect(outlineWidth, `${contextLabel}: outlineWidth`).toBeGreaterThanOrEqual(2);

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

describe('FlowDiagram browser layout, selection, and 375px scrolling', () => {
  it('renders non-overlapping node buttons and handles click and keyboard selection', async () => {
    const onSelect = vi.fn();
    await page.viewport(1280, 900);
    root.render(<Harness onSelectSpy={onSelect} />);
    await nextFrame();

    const buttons = [...host.querySelectorAll<HTMLButtonElement>('.cn-flow-node')];
    expect(buttons).toHaveLength(SAMPLE_NODES.length);

    // Confirm no two rendered cards overlap in real Chromium layout.
    const rects = buttons.map((b) => b.getBoundingClientRect());
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i]!;
        const b = rects[j]!;
        const overlap = !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
        expect(overlap, `rendered cards ${i} and ${j} overlap`).toBe(false);
      }
    }

    // Initially selected node has aria-pressed="true".
    const emailBtn = buttons.find((b) => b.textContent?.includes('Collect email'))!;
    expect(emailBtn.getAttribute('aria-pressed')).toBe('true');
    expect(emailBtn.textContent).toContain('Validation pattern is empty');
    expect(emailBtn.hasAttribute('aria-label')).toBe(false);

    // Click another node button.
    const triageBtn = buttons.find((b) => b.textContent?.includes('Choose topic'))!;
    await userEvent.click(triageBtn);
    await nextFrame();
    expect(onSelect).toHaveBeenCalledWith('triage');
    expect(triageBtn.getAttribute('aria-pressed')).toBe('true');
    expect(emailBtn.getAttribute('aria-pressed')).toBe('false');

    // Keyboard activation with Enter.
    const legacyBtn = buttons.find((b) => b.textContent?.includes('Legacy fallback'))!;
    legacyBtn.focus();
    await userEvent.keyboard('{Enter}');
    await nextFrame();
    expect(onSelect).toHaveBeenCalledWith('legacy');
    expect(legacyBtn.getAttribute('aria-pressed')).toBe('true');
  });

  it('scrolls inside itself at 375px without page-level horizontal overflow and keeps focus rings unclipped', async () => {
    await page.viewport(375, 812);
    root.render(<Harness />);
    await nextFrame();

    const flow = host.querySelector<HTMLElement>('.cn-flow')!;
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(375);
    expect(flow.scrollWidth).toBeGreaterThan(flow.clientWidth);

    const buttons = [...host.querySelectorAll<HTMLButtonElement>('.cn-flow-node')];
    const checkIndices = new Set([0, Math.floor(buttons.length / 2), buttons.length - 1]);
    for (let i = 0; i < buttons.length; i++) {
      await userEvent.tab();
      await nextFrame();
      expect(document.activeElement).toBe(buttons[i]);
      if (checkIndices.has(i)) {
        assertFocusRingUnclipped(buttons[i]!, `375px node #${i} "${buttons[i]!.textContent?.slice(0, 24)}"`);
      }
    }
  });

  it('keeps focus rings unclipped on every node at desktop (1280px)', async () => {
    await page.viewport(1280, 900);
    root.render(<Harness />);
    await nextFrame();

    const buttons = [...host.querySelectorAll<HTMLButtonElement>('.cn-flow-node')];
    for (let i = 0; i < buttons.length; i++) {
      await userEvent.tab();
      await nextFrame();
      expect(document.activeElement).toBe(buttons[i]);
      assertFocusRingUnclipped(buttons[i]!, `1280px node #${i}`);
    }
  });
});

describe('FlowDiagram accessibility across themes and Canopy brands', () => {
  const combinations = (['light', 'dark'] as const).flatMap((theme) =>
    Object.entries(BRANDS).map(([brandKey, brand]) => ({ theme, brandKey, brand })),
  );

  it.each(combinations)('passes axe-core (including WCAG 2.5.3 and contrast) for $brandKey in $theme theme', async ({ theme, brand }) => {
    await page.viewport(1280, 900);
    root.render(<Harness brand={brand} theme={theme} initialSelected="email" />);
    await nextFrame();

    const results = await axe.run(host, {
      rules: {
        'label-content-name-mismatch': { enabled: true },
        'color-contrast': { enabled: true },
      },
    });
    expect(results.violations, `${brand.name} (${theme})`).toEqual([]);
  });
});
