import '../styles/canopy.css';
import axe from 'axe-core';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { useState, type ReactNode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import * as CanopyCore from '../src/index.js';
import { BRANDS } from '../stories/brands.js';

const { Canopy } = CanopyCore;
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

function render(children: ReactNode, brand = BRANDS.tickoff!, theme: 'light' | 'dark' = 'light') {
  flushSync(() => root.render(
    <Canopy brand={brand} theme={theme} style={{ padding: 'var(--cn-space-5)' }}>
      <main>{children}</main>
    </Canopy>,
  ));
}

it('moves by keyboard and retains focus when the activated control becomes current or unavailable', async () => {
  const { Pagination } = CanopyCore;
  expect(Pagination).toBeDefined();
  const changed = vi.fn();

  function Example() {
    const [current, setCurrent] = useState(1);
    return <Pagination page={current} pageCount={3} onPageChange={(next) => {
      changed(next);
      setCurrent(next);
    }} />;
  }

  render(<Example />);
  const previous = page.getByRole('button', { name: 'Previous page' });
  const next = page.getByRole('button', { name: 'Next page' });
  const second = page.getByRole('button', { name: 'Page 2' });
  await expect.element(previous).toBeDisabled();
  (previous.element() as HTMLButtonElement).click();
  expect(changed).not.toHaveBeenCalled();

  await userEvent.tab();
  await expect.element(second).toHaveFocus();
  await userEvent.keyboard(' ');
  await expect.element(second).toHaveAttribute('aria-current', 'page');
  await expect.element(second).toHaveFocus();
  await userEvent.tab({ shift: true });
  await expect.element(page.getByRole('button', { name: 'Page 1' })).toHaveFocus();

  await next.click();
  await expect.element(next).toBeDisabled();
  await expect.element(next).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  await userEvent.tab({ shift: true });
  await expect.element(second).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  expect(changed.mock.calls).toEqual([[2], [3], [2]]);
});

it('clamps stale pages after count changes and hides navigation for empty or invalid counts', () => {
  const { Pagination } = CanopyCore;
  expect(Pagination).toBeDefined();
  const changed = vi.fn();
  const show = (count: number, current = 500) => render(
    <Pagination label="Search pages" page={current} pageCount={count} onPageChange={changed} />,
  );

  show(1000);
  expect(host.querySelectorAll('button').length).toBeLessThanOrEqual(9);
  expect(host.querySelectorAll('li[aria-hidden="true"]').length).toBe(2);
  show(3);
  expect(host.querySelector('[aria-current="page"]')?.textContent).toBe('3');
  (page.getByRole('button', { name: 'Next page' }).element() as HTMLButtonElement).click();
  expect(changed).not.toHaveBeenCalled();
  (page.getByRole('button', { name: 'Previous page' }).element() as HTMLButtonElement).click();
  expect(changed.mock.calls).toEqual([[2]]);

  show(1, NaN);
  expect(host.querySelector('[aria-current="page"]')?.textContent).toBe('1');
  expect(host.querySelectorAll('button[aria-disabled="true"]').length).toBe(3);
  for (const count of [0, -1, 1.5, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    show(count);
    expect(host.querySelector('nav')).toBeNull();
  }
});

it('wraps at 320px with visible warm focus and actual 44px targets', async () => {
  const { Pagination } = CanopyCore;
  expect(Pagination).toBeDefined();
  await page.viewport(320, 800);
  render(<Pagination page={500_000} pageCount={1_000_000} onPageChange={vi.fn()} />);
  const buttons = host.querySelectorAll<HTMLButtonElement>('button:not([aria-disabled="true"])');
  expect(buttons.length).toBe(6);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);

  for (const button of buttons) {
    await userEvent.tab();
    expect(document.activeElement).toBe(button);
    expect(button.matches(':focus-visible')).toBe(true);
    const rect = button.getBoundingClientRect();
    const style = getComputedStyle(button);
    const focusProbe = document.createElement('span');
    focusProbe.style.color = 'var(--cn-focus)';
    button.append(focusProbe);
    expect(style.outlineColor).toBe(getComputedStyle(focusProbe).color);
    focusProbe.remove();
    const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
    expect(style.outlineStyle).toBe('solid');
    expect(ring).toBeGreaterThan(0);
    expect(rect.width).toBeGreaterThanOrEqual(44);
    expect(rect.height).toBeGreaterThanOrEqual(44);
    expect(rect.left - ring).toBeGreaterThanOrEqual(0);
    expect(rect.right + ring).toBeLessThanOrEqual(320);
    expect(rect.top - ring).toBeGreaterThanOrEqual(0);
    expect(rect.bottom + ring).toBeLessThanOrEqual(800);
  }
});

const combinations = (['light', 'dark'] as const).flatMap((theme) =>
  Object.entries(BRANDS).map(([name, brand]) => ({ name, theme, brand })),
);

it.each(combinations)('passes axe for $name in $theme', async ({ theme, brand }) => {
  const { Pagination } = CanopyCore;
  expect(Pagination).toBeDefined();
  await page.viewport(375, 800);
  render(<>
    <Pagination label="First page example" page={1} pageCount={20} onPageChange={vi.fn()} />
    <Pagination label="Middle page example" page={7} pageCount={20} onPageChange={vi.fn()} />
    <Pagination label="Last page example" page={20} pageCount={20} onPageChange={vi.fn()} />
  </>, brand, theme);
  const results = await axe.run(host, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
  });
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
});
