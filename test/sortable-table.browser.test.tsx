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

interface Task { id: number; name: string; hours: number; due: Date }
const tasks: Task[] = [
  { id: 1, name: 'Plan', hours: 3, due: new Date('2026-02-01') },
  { id: 2, name: 'Build', hours: 8, due: new Date('2026-01-10') },
  { id: 3, name: 'Check', hours: 1, due: new Date('2026-03-05') },
];
const columns: CanopyCore.SortableColumn<Task>[] = [
  { key: 'name', label: 'Task', sortable: true, value: (t) => t.name },
  { key: 'hours', label: 'Hours', sortable: true, numeric: true, value: (t) => t.hours },
  { key: 'due', label: 'Due', sortable: true, value: (t) => t.due, render: (t) => t.due.toISOString().slice(0, 10) },
  { key: 'owner', label: 'Owner', value: () => 'Team' },
];

const bodyNames = () => [...host.querySelectorAll('tbody [role="rowheader"]')].map((c) => c.textContent);

it('sorts from headers with Enter, Space and click, and keeps focus on the pressed header', async () => {
  const { SortableTable } = CanopyCore;
  const changed = vi.fn();
  const original = [...tasks];
  render(<SortableTable label="Tasks" columns={columns} rows={tasks} getRowKey={(t) => t.id} onSortChange={changed} />);

  expect(bodyNames()).toEqual(['Plan', 'Build', 'Check']);
  const name = page.getByRole('columnheader', { name: 'Task' });
  const hours = page.getByRole('columnheader', { name: 'Hours' });
  const owner = page.getByRole('columnheader', { name: 'Owner' });
  await expect.element(name).toHaveAttribute('aria-sort', 'none');
  expect(owner.element().hasAttribute('aria-sort')).toBe(false);

  await userEvent.tab();
  await expect.element(name).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  await expect.element(name).toHaveAttribute('aria-sort', 'ascending');
  expect(bodyNames()).toEqual(['Build', 'Check', 'Plan']);
  await expect.element(name).toHaveFocus();
  await userEvent.keyboard(' ');
  await expect.element(name).toHaveAttribute('aria-sort', 'descending');
  expect(bodyNames()).toEqual(['Plan', 'Check', 'Build']);

  await userEvent.keyboard('{ArrowRight}');
  await expect.element(hours).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  await expect.element(hours).toHaveAttribute('aria-sort', 'ascending');
  await expect.element(name).toHaveAttribute('aria-sort', 'none');
  expect(bodyNames()).toEqual(['Check', 'Plan', 'Build']);

  // A static header takes focus but never sorts.
  await userEvent.keyboard('{ArrowRight}{ArrowRight}');
  await expect.element(owner).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  await owner.click();
  expect(changed.mock.calls).toEqual([
    [{ column: 'name', direction: 'ascending' }],
    [{ column: 'name', direction: 'descending' }],
    [{ column: 'hours', direction: 'ascending' }],
  ]);
  await expect.element(hours).toHaveAttribute('aria-sort', 'ascending');

  await page.getByRole('columnheader', { name: 'Due' }).click();
  expect(bodyNames()).toEqual(['Build', 'Plan', 'Check']);
  expect(tasks).toEqual(original);
});

it('moves through cells with arrows, leaves with one Tab and keeps a focused row when it moves', async () => {
  const { SortableTable } = CanopyCore;
  function Example() {
    const [sort, setSort] = useState<CanopyCore.SortDescriptor | undefined>(undefined);
    return (
      <>
        <button type="button">Before</button>
        <SortableTable label="Tasks" columns={columns} rows={tasks} getRowKey={(t) => t.id} sortDescriptor={sort} onSortChange={setSort} />
        <button type="button">After</button>
      </>
    );
  }
  render(<Example />);
  await userEvent.tab();
  await userEvent.tab();
  await expect.element(page.getByRole('columnheader', { name: 'Task' })).toHaveFocus();
  await userEvent.keyboard('{ArrowDown}');
  const plan = page.getByRole('rowheader', { name: 'Plan' });
  await expect.element(plan).toHaveFocus();
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(page.getByRole('gridcell', { name: '3' })).toHaveFocus();
  await userEvent.keyboard('{ArrowLeft}');
  await expect.element(plan).toHaveFocus();

  await userEvent.tab();
  await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
  await userEvent.tab({ shift: true });
  await expect.element(plan).toHaveFocus();

});

it('keeps focus in the table when a focused row moves during a controlled sort', async () => {
  const { SortableTable } = CanopyCore;
  let setSort: (d: CanopyCore.SortDescriptor) => void = () => {};
  function Example() {
    const [sort, set] = useState<CanopyCore.SortDescriptor | undefined>(undefined);
    setSort = set;
    return <SortableTable label="Tasks" columns={columns} rows={tasks} getRowKey={(t) => t.id} sortDescriptor={sort} onSortChange={set} />;
  }
  render(<Example />);
  await userEvent.tab();
  await userEvent.keyboard('{ArrowDown}');
  // Plan is first; sorting by name moves its DOM row to the end, which a browser treats as removing it.
  const plan = page.getByRole('rowheader', { name: 'Plan' });
  await expect.element(plan).toHaveFocus();
  flushSync(() => setSort({ column: 'name', direction: 'ascending' }));
  expect(bodyNames()).toEqual(['Build', 'Check', 'Plan']);
  await expect.element(plan).toHaveFocus();
  await userEvent.keyboard('{ArrowUp}');
  await expect.element(page.getByRole('rowheader', { name: 'Check' })).toHaveFocus();
});

it('leaves server-sorted rows in their given order in manual mode', async () => {
  const { SortableTable } = CanopyCore;
  const changed = vi.fn();
  render(<SortableTable label="Tasks" sorting="manual" columns={columns} rows={tasks} getRowKey={(t) => t.id}
    sortDescriptor={{ column: 'name', direction: 'ascending' }} onSortChange={changed} />);
  expect(bodyNames()).toEqual(['Plan', 'Build', 'Check']);
  await page.getByRole('columnheader', { name: 'Task' }).click();
  expect(changed).toHaveBeenCalledWith({ column: 'name', direction: 'descending' });
  expect(bodyNames()).toEqual(['Plan', 'Build', 'Check']);
});

it('fits a narrow phone with 44px headers, an unclipped warm ring and a scrolling long table', async () => {
  const { SortableTable } = CanopyCore;
  await page.viewport(320, 800);
  const wide: CanopyCore.SortableColumn<Task>[] = [
    ...columns,
    { key: 'notes', label: 'A long column heading that needs room', value: () => 'Some long explanatory text in each row of the table' },
  ];
  render(<SortableTable label="Tasks" columns={wide} rows={tasks} getRowKey={(t) => t.id} />);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  const header = page.getByRole('columnheader', { name: 'Task' }).element() as HTMLElement;
  expect(header.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);

  await userEvent.tab();
  expect(document.activeElement).toBe(header);
  expect(header.matches(':focus-visible')).toBe(true);
  const style = getComputedStyle(header);
  const probe = document.createElement('span');
  probe.style.color = 'var(--cn-focus)';
  header.append(probe);
  expect(style.outlineColor).toBe(getComputedStyle(probe).color);
  probe.remove();
  expect(style.outlineStyle).toBe('solid');
  // Inset ring: drawn inside the cell, so the scrolling wrapper cannot clip it.
  expect(parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth)).toBeLessThanOrEqual(0);
});

const combinations = (['light', 'dark'] as const).flatMap((theme) =>
  Object.entries(BRANDS).map(([name, brand]) => ({ name, theme, brand })),
);

it.each(combinations)('passes axe for $name in $theme', async ({ theme, brand }) => {
  const { SortableTable, Button } = CanopyCore;
  await page.viewport(375, 800);
  render(<>
    <SortableTable label="Sorted tasks" columns={columns} rows={tasks} getRowKey={(t) => t.id}
      defaultSortDescriptor={{ column: 'hours', direction: 'descending' }} />
    <SortableTable label="Empty tasks" columns={columns} rows={[]} getRowKey={(t) => t.id} empty="No tasks yet" />
    <SortableTable label="Loading tasks" columns={columns} rows={[]} getRowKey={(t) => t.id} loading />
    <SortableTable label="Refreshing tasks" columns={columns} rows={tasks} getRowKey={(t) => t.id} loading
      error={<>Could not refresh. <Button size="sm">Try again</Button></>} />
  </>, brand, theme);
  (host.querySelector('[role="columnheader"]') as HTMLElement).focus();
  const results = await axe.run(host, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
  });
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
});
