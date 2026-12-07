import '../styles/canopy.css';
import axe from 'axe-core';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { useState, type ReactNode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { Canopy, DatePicker } from '../src/index.js';
import { BRANDS } from '../stories/brands.js';

let host: HTMLDivElement;
let root: Root;

beforeEach(async () => {
  await page.viewport(1200, 900);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  root.unmount();
  host.remove();
});

function render(
  children: ReactNode,
  options?: { brand?: (typeof BRANDS)[string]; theme?: 'light' | 'dark' },
) {
  flushSync(() => {
    root.render(
      <Canopy brand={options?.brand ?? BRANDS.tickoff!} theme={options?.theme ?? 'light'} style={{ padding: 'var(--cn-space-6)' }}>
        <main>{children}</main>
      </Canopy>,
    );
  });
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 30));

function segments(container: ParentNode = host): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>('[data-segment]:not([data-segment="literal"])')];
}

function segmentMap(container: ParentNode = host): Record<string, string> {
  return Object.fromEntries(segments(container).map((s) => [s.dataset.segment!, s.textContent!]));
}

function calendarButton(container: ParentNode = host): HTMLButtonElement {
  return container.querySelector<HTMLButtonElement>('.cn-date-button')!;
}

function dialog(): HTMLElement | null {
  return document.querySelector<HTMLElement>('.cn-date-popover [role="dialog"]');
}

function cellFor(iso: string): HTMLElement {
  const cell = document.querySelector<HTMLElement>(`.cn-date-cell[data-date="${iso}"]`);
  expect(cell, `calendar cell ${iso}`).not.toBeNull();
  return cell!;
}

async function openCalendar(container: ParentNode = host) {
  await userEvent.click(calendarButton(container));
  await tick();
  expect(dialog()).not.toBeNull();
}

it('types a date segment by segment without opening the popup and emits one ISO value', async () => {
  const onChange = vi.fn();
  render(<DatePicker label="Start date" locale="en-US" onChange={onChange} />);

  expect(segments().map((s) => s.dataset.segment)).toEqual(['month', 'day', 'year']);
  expect(segments().every((s) => s.dataset.placeholder === 'true')).toBe(true);

  await userEvent.tab();
  expect(document.activeElement).toBe(segments()[0]);
  await userEvent.keyboard('02292024');
  await tick();

  expect(segmentMap()).toEqual({ month: '2', day: '29', year: '2024' });
  // React Aria commits as soon as every segment holds a value, so a partly typed year can be
  // emitted on the way; every emitted value is a real ISO date and the last one is the typed day.
  expect(onChange.mock.calls.at(-1)).toEqual(['2024-02-29']);
  for (const [value] of onChange.mock.calls) expect(value).toMatch(/^\d{4}-02-29$/);
  expect(dialog()).toBeNull();
});

it('names each segment with the label and supports left/right navigation and arrow increments', async () => {
  const onChange = vi.fn();
  render(<DatePicker label="Review date" locale="en-US" defaultValue="2024-05-15" onChange={onChange} />);

  const [month, day, year] = segments();
  const group = host.querySelector<HTMLElement>('[role="group"]')!;
  const labelId = host.querySelector('.cn-date-label')!.id;
  expect(group.getAttribute('aria-labelledby')).toContain(labelId);
  for (const segment of [month!, day!, year!]) {
    expect(segment.getAttribute('role')).toBe('spinbutton');
    expect(segment.getAttribute('aria-labelledby')).toContain(labelId);
  }

  await userEvent.click(day!);
  expect(document.activeElement).toBe(day);
  await userEvent.keyboard('{ArrowUp}');
  expect(onChange).toHaveBeenLastCalledWith('2024-05-16');
  await userEvent.keyboard('{ArrowRight}');
  expect(document.activeElement).toBe(year);
  await userEvent.keyboard('{ArrowDown}');
  expect(onChange).toHaveBeenLastCalledWith('2023-05-16');
  await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
  expect(document.activeElement).toBe(month);
  await userEvent.keyboard('{ArrowDown}');
  expect(onChange).toHaveBeenLastCalledWith('2023-04-16');
});

it('constrains impossible dates and handles the leap day', async () => {
  const onChange = vi.fn();
  render(<DatePicker label="Billing day" locale="en-US" defaultValue="2024-01-31" onChange={onChange} />);
  const [month, , year] = segments();

  // 31 January + one month is not 31 February: nothing invalid is emitted while editing, and
  // the day is constrained to the leap day when focus leaves the field.
  await userEvent.click(month!);
  await userEvent.keyboard('{ArrowUp}');
  expect(onChange).not.toHaveBeenCalled();
  await userEvent.keyboard('{Tab}{Tab}{Tab}');
  await tick();
  expect(onChange.mock.calls).toEqual([['2024-02-29']]);
  expect(segmentMap()).toEqual({ month: '2', day: '29', year: '2024' });

  // 29 February 2024 + one year is 28 February 2025.
  await userEvent.click(year!);
  await userEvent.keyboard('{ArrowUp}{Tab}');
  await tick();
  expect(onChange).toHaveBeenLastCalledWith('2025-02-28');
  expect(segmentMap()).toEqual({ month: '2', day: '28', year: '2025' });

  // The day segment never accepts more days than the month has.
  onChange.mockClear();
  render(<DatePicker label="Typed day" locale="en-US" onChange={onChange} />);
  await userEvent.click(segments()[0]!);
  await userEvent.keyboard('0231');
  await userEvent.keyboard('2023{Tab}');
  await tick();
  for (const [value] of onChange.mock.calls) expect(value).not.toBe('2023-02-31');
  expect(onChange.mock.calls.at(-1)).toEqual(['2023-02-28']);
  expect(segmentMap()).toEqual({ month: '2', day: '28', year: '2023' });
});

it('orders segments by locale and types in that order', async () => {
  const onChange = vi.fn();
  render(
    <>
      <DatePicker label="British date" locale="en-GB" onChange={onChange} />
      <DatePicker label="Japanese date" locale="ja-JP" defaultValue="2025-12-31" />
    </>,
  );
  const [gb, ja] = [...host.querySelectorAll<HTMLElement>('.cn-date-picker')];
  expect(segments(gb).map((s) => s.dataset.segment)).toEqual(['day', 'month', 'year']);
  expect(segments(ja).map((s) => s.dataset.segment)).toEqual(['year', 'month', 'day']);

  expect(gb!.getAttribute('dir')).toBe('ltr');
  render(<DatePicker label="Arabic date" locale="ar-EG" defaultValue="2024-02-29" />);
  const ar = host.querySelector<HTMLElement>('.cn-date-picker')!;
  expect(ar.getAttribute('dir')).toBe('rtl');
  const [first, second] = segments(ar);
  expect(first!.getBoundingClientRect().left).toBeGreaterThan(second!.getBoundingClientRect().left);
  render(
    <>
      <DatePicker label="British date" locale="en-GB" onChange={onChange} />
    </>,
  );
  await userEvent.click(segments(host.querySelector<HTMLElement>('.cn-date-picker')!)[0]!);
  await userEvent.keyboard('29022024');
  await tick();
  expect(onChange).toHaveBeenLastCalledWith('2024-02-29');
});

it('selects a day from the calendar with the keyboard, crossing month and year boundaries, and restores focus', async () => {
  const onChange = vi.fn();
  render(<DatePicker label="Due date" locale="en-US" defaultValue="2024-12-31" onChange={onChange} />);

  await userEvent.click(segments()[2]!);
  await userEvent.keyboard('{Tab}');
  expect(document.activeElement).toBe(calendarButton());
  expect(calendarButton().getAttribute('aria-label')).toMatch(/calendar/i);
  await userEvent.keyboard('{Enter}');
  await tick();

  const dlg = dialog()!;
  expect(dlg).not.toBeNull();
  expect(dlg.getAttribute('aria-labelledby') ?? dlg.getAttribute('aria-label')).toBeTruthy();
  expect(calendarButton().getAttribute('aria-expanded')).toBe('true');
  expect(document.activeElement).toBe(cellFor('2024-12-31').querySelector('[role="button"]') ?? cellFor('2024-12-31'));
  expect(cellFor('2024-12-31').getAttribute('aria-selected')).toBe('true');
  expect(dlg.querySelector('.cn-date-title')!.textContent).toBe('December 2024');

  // Day forward across the year boundary.
  await userEvent.keyboard('{ArrowRight}');
  await tick();
  expect(dlg.querySelector('.cn-date-title')!.textContent).toBe('January 2025');
  // Week forward, then month forward with PageDown.
  await userEvent.keyboard('{ArrowDown}{PageDown}');
  await tick();
  expect(dlg.querySelector('.cn-date-title')!.textContent).toBe('February 2025');
  expect(document.activeElement?.closest('.cn-date-cell')?.getAttribute('data-date')).toBe('2025-02-08');

  await userEvent.keyboard('{Enter}');
  await tick();
  expect(onChange).toHaveBeenLastCalledWith('2025-02-08');
  expect(dialog()).toBeNull();
  expect(document.activeElement).toBe(calendarButton());
  expect(segmentMap()).toEqual({ month: '2', day: '8', year: '2025' });
});

it('opens with Alt+ArrowDown, dismisses with Escape without changing the value, and returns focus to the segment', async () => {
  const onChange = vi.fn();
  render(<DatePicker label="Check-in" locale="en-US" defaultValue="2024-03-01" onChange={onChange} />);
  await userEvent.click(segments()[1]!);
  await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
  await tick();
  expect(dialog()).not.toBeNull();
  // Day back across the month boundary.
  await userEvent.keyboard('{ArrowLeft}');
  await tick();
  expect(dialog()!.querySelector('.cn-date-title')!.textContent).toBe('February 2024');
  expect(document.activeElement?.closest('.cn-date-cell')?.getAttribute('data-date')).toBe('2024-02-29');
  await userEvent.keyboard('{Escape}');
  await tick();
  expect(dialog()).toBeNull();
  expect(onChange).not.toHaveBeenCalled();
  expect(segmentMap()).toEqual({ month: '3', day: '1', year: '2024' });
  expect(document.activeElement).toBe(segments()[1]);
});

it('produces the same value from typing and from calendar selection', async () => {
  const typed = vi.fn();
  const picked = vi.fn();
  render(
    <>
      <DatePicker label="Typed" locale="en-US" onChange={typed} />
      <DatePicker label="Picked" locale="en-US" defaultValue="2024-03-02" onChange={picked} />
    </>,
  );
  const [typedField, pickedField] = [...host.querySelectorAll<HTMLElement>('.cn-date-picker')];
  await userEvent.click(segments(typedField)[0]!);
  await userEvent.keyboard('03012024');
  await tick();
  await openCalendar(pickedField);
  await userEvent.click(cellFor('2024-03-01'));
  await tick();
  expect(typed.mock.calls.at(-1)).toEqual(['2024-03-01']);
  expect(picked.mock.calls.at(-1)).toEqual(['2024-03-01']);
});

it('keeps controlled values on the same day across updates and round trips', async () => {
  const seen: (string | null)[] = [];
  function Controlled() {
    const [value, setValue] = useState<string | null>('2024-03-10');
    return (
      <>
        <DatePicker
          label="Controlled"
          locale="en-US"
          value={value}
          onChange={(next) => {
            seen.push(next);
            setValue(next);
          }}
        />
        <output data-testid="value">{String(value)}</output>
        <button type="button" onClick={() => setValue('2024-11-03')}>Set November</button>
        <button type="button" onClick={() => setValue(null)}>Clear</button>
      </>
    );
  }
  render(<Controlled />);
  expect(segmentMap()).toEqual({ month: '3', day: '10', year: '2024' });

  await openCalendar();
  expect(cellFor('2024-03-10').getAttribute('aria-selected')).toBe('true');
  await userEvent.keyboard('{Escape}');
  await tick();

  await userEvent.click(host.querySelector<HTMLButtonElement>('button:not(.cn-date-button)')!);
  await tick();
  expect(segmentMap()).toEqual({ month: '11', day: '3', year: '2024' });
  await openCalendar();
  await userEvent.click(cellFor('2024-11-04'));
  await tick();
  expect(seen.at(-1)).toBe('2024-11-04');
  expect(host.querySelector('[data-testid="value"]')!.textContent).toBe('2024-11-04');
  expect(segmentMap()).toEqual({ month: '11', day: '4', year: '2024' });

  await userEvent.click([...host.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent === 'Clear')!);
  await tick();
  expect(segments().every((s) => s.dataset.placeholder === 'true')).toBe(true);
});

it('enforces min and max with a linked message and unavailable calendar days', async () => {
  render(<DatePicker label="Delivery" locale="en-US" min="2024-03-10" max="2024-03-20" defaultValue="2024-03-05" />);
  const field = host.querySelector<HTMLElement>('.cn-date-picker')!;
  expect(field.dataset.invalid).toBe('true');
  const error = host.querySelector<HTMLElement>('.cn-date-error')!;
  expect(error.textContent).toMatch(/3\/10\/2024 or later/);
  const describedBy = segments()[0]!.getAttribute('aria-describedby') ?? '';
  expect(describedBy.split(' ')).toContain(error.id);
  expect(segments()[0]!.getAttribute('aria-invalid')).toBe('true');

  await openCalendar();
  expect(cellFor('2024-03-09').getAttribute('aria-disabled')).toBe('true');
  expect(cellFor('2024-03-21').getAttribute('aria-disabled')).toBe('true');
  expect(cellFor('2024-03-15').getAttribute('aria-disabled')).not.toBe('true');
  await userEvent.click(cellFor('2024-03-15'));
  await tick();
  expect(field.dataset.invalid).toBeUndefined();
  expect(host.querySelector('.cn-date-error')).toBeNull();
});

it('shows an app error over the range message and marks required fields', () => {
  render(<DatePicker label="Birthday" locale="en-US" required error="Enter your birthday." />);
  expect(host.querySelector('.cn-date-error')!.textContent).toBe('Enter your birthday.');
  for (const segment of segments()) {
    expect(segment.getAttribute('aria-required')).toBe('true');
    expect(segment.getAttribute('aria-invalid')).toBe('true');
  }
});

it('blocks edits when disabled or read-only while keeping read-only focusable and submitted', async () => {
  const onChange = vi.fn();
  render(
    <form id="dates">
      <DatePicker label="Locked" locale="en-US" name="locked" defaultValue="2024-04-01" disabled onChange={onChange} />
      <DatePicker label="Fixed" locale="en-US" name="fixed" defaultValue="2024-04-02" readOnly onChange={onChange} />
      <DatePicker label="Open" locale="en-US" name="open" defaultValue="2024-04-03" />
    </form>,
  );
  const [locked, fixed] = [...host.querySelectorAll<HTMLElement>('.cn-date-picker')];
  expect(calendarButton(locked).disabled).toBe(true);
  expect(calendarButton(fixed).disabled).toBe(true);
  expect(segments(locked).every((s) => !s.hasAttribute('tabindex') || s.tabIndex < 0)).toBe(true);

  await userEvent.tab();
  expect(document.activeElement).toBe(segments(fixed)[0]);
  await userEvent.keyboard('{ArrowUp}5');
  expect(onChange).not.toHaveBeenCalled();
  expect(segmentMap(fixed)).toEqual({ month: '4', day: '2', year: '2024' });

  const data = new FormData(host.querySelector('form')!);
  expect(data.get('locked')).toBeNull();
  expect(data.get('fixed')).toBe('2024-04-02');
  expect(data.get('open')).toBe('2024-04-03');
});

it('keeps 44px targets and no overflow on a phone, with an unclipped calendar', async () => {
  await page.viewport(390, 800);
  render(
    <DatePicker
      label="A long label for the date this record should be reviewed again by the team"
      locale="en-US"
      defaultValue="2024-02-29"
      description="A long hint that wraps across several lines on a narrow phone screen without clipping."
    />,
  );
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(390);
  const button = calendarButton().getBoundingClientRect();
  expect(button.width).toBeGreaterThanOrEqual(44);
  expect(button.height).toBeGreaterThanOrEqual(44);
  expect(segments()[0]!.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);

  await openCalendar();
  const surface = document.querySelector<HTMLElement>('.cn-date-popover')!.getBoundingClientRect();
  expect(surface.left).toBeGreaterThanOrEqual(0);
  expect(surface.right).toBeLessThanOrEqual(390);
  const cell = cellFor('2024-02-14').getBoundingClientRect();
  expect(cell.width).toBeGreaterThanOrEqual(44);
  expect(cell.height).toBeGreaterThanOrEqual(44);
  for (const nav of document.querySelectorAll<HTMLElement>('.cn-date-nav')) {
    expect(nav.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  }
});

const combinations = (['light', 'dark'] as const).flatMap((theme) =>
  Object.entries(BRANDS).map(([name, brand]) => ({ name, theme, brand })),
);

it.each(combinations)('passes axe closed and open for $name in $theme', async ({ theme, brand }) => {
  render(
    <>
      <h1>DatePicker accessibility check</h1>
      <DatePicker label="Start date" locale="en-US" defaultValue="2024-02-29" description="First day of the plan." />
      <DatePicker label="Empty date" locale="en-US" />
      <DatePicker label="Out of range" locale="en-US" min="2024-03-10" defaultValue="2024-03-01" />
      <DatePicker label="Fixed date" locale="en-US" defaultValue="2024-04-02" readOnly />
      <DatePicker label="Locked date" locale="en-US" defaultValue="2024-04-01" disabled />
    </>,
    { brand, theme },
  );
  const rules = { runOnly: { type: 'tag' as const, values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } };
  const closed = await axe.run(host, rules);
  expect(closed.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((n) => n.target) }))).toEqual([]);

  await openCalendar(host.querySelector('.cn-date-picker')!);
  const surface = document.querySelector<HTMLElement>('.cn-date-popover')!;
  const selected = cellFor('2024-02-29').querySelector<HTMLElement>('.cn-date-day')!;
  expect(getComputedStyle(selected).getPropertyValue('--cn-accent').trim()).toBe(brand.accent);
  const open = await axe.run(surface.closest('.cn-portal-root')!, rules);
  expect(open.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((n) => n.target) }))).toEqual([]);
  await userEvent.keyboard('{Escape}');
  await tick();
});
