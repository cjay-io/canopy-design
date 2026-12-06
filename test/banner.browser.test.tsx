import '../styles/canopy.css';
import axe from 'axe-core';
import type { CDPSession } from '@vitest/browser-playwright';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { createRef, useRef, useState, type ReactNode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cdp, page, userEvent } from 'vitest/browser';
import * as Core from '../src/index.js';
import { BRANDS } from '../stories/brands.js';

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => { root.unmount(); host.remove(); });
function render(content: ReactNode, brand = BRANDS.tickoff!, theme: 'light' | 'dark' = 'light') {
  flushSync(() => root.render(<Core.Canopy brand={brand} theme={theme} style={{ padding: 'var(--cn-space-6)' }}><main>{content}</main></Core.Canopy>));
}

it('uses native Tab and activation, calls dismissal once and restores focus only from inside', async () => {
  const { Banner, Button } = Core;
  expect(Banner).toBeDefined();
  const dismissed = vi.fn();
  const action = vi.fn();
  function Example() {
    const target = useRef<HTMLButtonElement>(null);
    const [shown, setShown] = useState(true);
    return <>
      {shown && <Banner heading="Warning: offline" action={<Button onClick={action}>Retry connection</Button>}
        onDismiss={() => { dismissed(); setShown(false); }} dismissLabel="Dismiss offline warning" dismissFocusRef={target}>
        Changes remain on this device.
      </Banner>}
      <Button ref={target}>Continue editing</Button>
    </>;
  }
  render(<Example />);
  expect(host.querySelector('.cn-banner')?.hasAttribute('tabindex')).toBe(false);
  await userEvent.tab();
  await expect.element(page.getByRole('button', { name: 'Retry connection' })).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  expect(action).toHaveBeenCalledTimes(1);
  await userEvent.tab();
  await expect.element(page.getByRole('button', { name: 'Dismiss offline warning' })).toHaveFocus();
  await userEvent.keyboard(' ');
  expect(dismissed).toHaveBeenCalledTimes(1);
  expect(host.querySelector('.cn-banner')).toBeNull();
  await expect.element(page.getByRole('button', { name: 'Continue editing' })).toHaveFocus();

  const target = createRef<HTMLButtonElement>();
  const controlled = vi.fn();
  render(<><Banner onDismiss={controlled} dismissLabel="Dismiss message" dismissFocusRef={target}>Info: retained until the app removes it.</Banner><Button ref={target}>Outside</Button></>);
  target.current!.focus();
  (page.getByRole('button', { name: 'Dismiss message' }).element() as HTMLButtonElement).click();
  expect(controlled).toHaveBeenCalledTimes(1);
  expect(host.querySelector('.cn-banner')).not.toBeNull();
  expect(document.activeElement).toBe(target.current);
});

it('keeps static messages silent and dynamic messages atomic without repeating unchanged content', async () => {
  const { Banner, Button } = Core;
  expect(Banner).toBeDefined();
  render(<Banner tone="danger" heading="Error: could not save">Try again.</Banner>);
  expect(host.querySelector('[role="alert"], [role="status"], [aria-live]')).toBeNull();

  for (const announcement of ['polite', 'assertive'] as const) {
    const target = createRef<HTMLButtonElement>();
    const show = (body?: string, heading?: string) => render(<>
      <Banner announcement={announcement} heading={heading} action={<Button>View details</Button>}
        onDismiss={vi.fn()} dismissLabel="Dismiss update" dismissFocusRef={target}>{body}</Banner>
      <Button ref={target}>After message</Button>
    </>);
    show();
    const live = host.querySelector('[role="status"], [role="alert"]')!;
    expect(live.getAttribute('role')).toBe(announcement === 'polite' ? 'status' : 'alert');
    expect(live.getAttribute('aria-atomic')).toBe('true');
    expect(live.hasAttribute('aria-live')).toBe(false);
    expect(live.textContent).toBe('');
    const mutations: MutationRecord[] = [];
    const observer = new MutationObserver((records) => mutations.push(...records));
    observer.observe(live, { childList: true, subtree: true, characterData: true });
    show('All records are available.', 'Success: sync complete');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(host.querySelector('[role="status"], [role="alert"]')).toBe(live);
    expect(mutations.length).toBeGreaterThan(0);
    expect(live.textContent).toBe('Success: sync completeAll records are available.');
    expect(live.querySelector('button, a')).toBeNull();
    expect(host.querySelectorAll('[role="alert"], [role="status"]').length).toBe(1);
    mutations.length = 0;
    show('All records are available.', 'Success: sync complete');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(mutations).toEqual([]);
    observer.disconnect();
  }
});

it('wraps long content at 320px with actual 44px controls and unclipped warm focus', async () => {
  const { Banner, Button } = Core;
  expect(Banner).toBeDefined();
  await page.viewport(320, 900);
  const target = createRef<HTMLButtonElement>();
  render(<><Banner heading="Warning: connection unavailable" action={<Button>Retry connection</Button>}
    onDismiss={vi.fn()} dismissLabel="Dismiss connection warning" dismissFocusRef={target}>
    Changes to this unusually long record stay on this device until a connection returns. {'record'.repeat(35)}
  </Banner><Button ref={target}>Continue</Button></>);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  for (const button of host.querySelectorAll<HTMLButtonElement>('.cn-banner button')) {
    await userEvent.tab();
    expect(document.activeElement).toBe(button);
    expect(button.matches(':focus-visible')).toBe(true);
    const rect = button.getBoundingClientRect();
    const style = getComputedStyle(button);
    const probe = document.createElement('span');
    probe.style.color = 'var(--cn-focus)'; button.append(probe);
    expect(style.outlineColor).toBe(getComputedStyle(probe).color); probe.remove();
    const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
    expect(style.outlineStyle).toBe('solid');
    expect(rect.width).toBeGreaterThanOrEqual(44);
    expect(rect.height).toBeGreaterThanOrEqual(44);
    expect(rect.left - ring).toBeGreaterThanOrEqual(0);
    expect(rect.right + ring).toBeLessThanOrEqual(320);
    expect(rect.top - ring).toBeGreaterThanOrEqual(0);
    expect(rect.bottom + ring).toBeLessThanOrEqual(900);
  }
});

const combinations = (['light', 'dark'] as const).flatMap((theme) => Object.entries(BRANDS).map(([name, brand]) => ({ name, brand, theme })));
it('keeps compact action and dismissal targets at 44px on a wide coarse-pointer screen', async () => {
  await page.viewport(1024, 768);
  const session = cdp() as CDPSession;
  const target = createRef<HTMLButtonElement>();
  try {
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await expect.poll(() => matchMedia('(pointer: coarse)').matches).toBe(true);
    render(<Core.Canopy brand={BRANDS.tickoff!} density="compact"><Core.Banner action={<Core.Button>Retry</Core.Button>} onDismiss={vi.fn()} dismissLabel="Dismiss error" dismissFocusRef={target}>Error: could not sync.</Core.Banner><Core.Button ref={target}>Continue</Core.Button></Core.Canopy>);
    for (const button of host.querySelectorAll('.cn-banner button')) {
      const rect = button.getBoundingClientRect();
      expect(rect.height).toBeGreaterThanOrEqual(44);
      expect(rect.width).toBeGreaterThanOrEqual(44);
    }
  } finally {
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  }
});
it.each(combinations)('passes axe for all Banner tones for $name in $theme', async ({ theme, brand }) => {
  const { Banner, Button } = Core;
  expect(Banner).toBeDefined();
  await page.viewport(375, 900);
  const target = createRef<HTMLButtonElement>();
  render(<>
    {(['info', 'success', 'warning', 'danger'] as const).map((tone) => <Banner key={tone} tone={tone} heading={`${tone}: message`}
      action={<Button>Review {tone}</Button>} onDismiss={vi.fn()} dismissLabel={`Dismiss ${tone}`} dismissFocusRef={target}>
      This message stays until you act. <a href="#continue">Read {tone} details</a>.
    </Banner>)}
    <Button id="continue" ref={target}>Continue</Button>
  </>, brand, theme);
  const results = await axe.run(host, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } });
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
});
