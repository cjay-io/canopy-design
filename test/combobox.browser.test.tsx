import '../styles/canopy.css';
import axe from 'axe-core';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { useState, type ReactNode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { Canopy, Combobox, type ComboboxOption } from '../src/index.js';
import { BRANDS } from '../stories/brands.js';

let host: HTMLDivElement;
let root: Root;

beforeEach(async () => {
  await page.viewport(1200, 800);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  root.unmount();
  host.remove();
});

function render(children: ReactNode, options?: { brand?: (typeof BRANDS)[string]; theme?: 'light' | 'dark' }) {
  flushSync(() => {
    root.render(
      <Canopy brand={options?.brand ?? BRANDS.tickoff!} theme={options?.theme ?? 'light'} style={{ padding: 'var(--cn-space-6)' }}>
        <main>{children}</main>
      </Canopy>,
    );
  });
}

const cities: ComboboxOption[] = [
  { id: 'lisbon', label: 'Lisbon' },
  { id: 'london', label: 'London' },
  { id: 'lyon', label: 'Lyon', disabled: true },
  { id: 'madrid', label: 'Madrid' },
  { id: 'malmo', label: 'Malmö', description: 'Sweden' },
];

const tick = () => new Promise((resolve) => setTimeout(resolve, 30));

function input(container: ParentNode = host): HTMLInputElement {
  const el = container.querySelector<HTMLInputElement>('input[role="combobox"]');
  expect(el).not.toBeNull();
  return el!;
}

function listbox(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[role="listbox"]');
}

function optionTexts(): string[] {
  return [...document.querySelectorAll<HTMLElement>('[role="option"]')].map((o) => o.querySelector('.cn-combobox-option-label')!.textContent ?? '');
}

function activeOptionText(): string | null {
  const id = input().getAttribute('aria-activedescendant');
  if (!id) return null;
  return document.getElementById(id)?.querySelector('.cn-combobox-option-label')?.textContent ?? null;
}

function hidden(): HTMLInputElement {
  return host.querySelector<HTMLInputElement>('input[type="hidden"]')!;
}

it('filters as you type, moves the active option with arrows skipping disabled ones, and commits on Enter while focus stays in the input', async () => {
  const onChange = vi.fn();
  const onInputChange = vi.fn();
  render(<Combobox label="City" options={cities} name="city" onChange={onChange} onInputChange={onInputChange} />);
  const field = input();
  expect(field.getAttribute('aria-expanded')).toBe('false');
  expect(document.getElementById(field.getAttribute('aria-labelledby') ?? field.id)).not.toBeNull();
  expect(page.getByRole('combobox', { name: 'City' }).element()).toBe(field);

  await userEvent.click(field);
  await userEvent.keyboard('l');
  await tick();
  expect(field.getAttribute('aria-expanded')).toBe('true');
  expect(optionTexts()).toEqual(['Lisbon', 'London', 'Lyon', 'Malmö']);
  expect(onInputChange).toHaveBeenLastCalledWith('l', 'type');

  await userEvent.keyboard('o');
  await tick();
  expect(optionTexts()).toEqual(['London']);

  await userEvent.keyboard('{Backspace}');
  await tick();
  await userEvent.keyboard('{ArrowDown}');
  expect(activeOptionText()).toBe('Lisbon');
  await userEvent.keyboard('{ArrowDown}{ArrowDown}');
  // Lyon is disabled, so the active option skips from London to Malmö.
  expect(activeOptionText()).toBe('Malmö');
  expect(document.activeElement).toBe(field);
  expect(document.getElementById(field.getAttribute('aria-activedescendant')!)!.getAttribute('aria-disabled')).toBeNull();
  const lyon = [...document.querySelectorAll('[role="option"]')].find((o) => o.textContent?.includes('Lyon'))!;
  expect(lyon.getAttribute('aria-disabled')).toBe('true');

  await userEvent.keyboard('{Enter}');
  await tick();
  expect(onChange.mock.calls).toEqual([['malmo']]);
  expect(field.value).toBe('Malmö');
  expect(hidden().value).toBe('malmo');
  expect(field.getAttribute('aria-expanded')).toBe('false');
  expect(onInputChange).toHaveBeenLastCalledWith('Malmö', 'select');
  expect(document.activeElement).toBe(field);
});

it('Escape closes and restores the committed text; Tab commits the active option and moves on; Home/End stay with the caret', async () => {
  const onChange = vi.fn();
  render(
    <>
      <Combobox label="City" options={cities} defaultValue="london" onChange={onChange} />
      <button type="button">After</button>
    </>,
  );
  const field = input();
  expect(field.value).toBe('London');

  await userEvent.click(field);
  await userEvent.keyboard('{Control>}a{/Control}ma');
  await tick();
  expect(optionTexts()).toEqual(['Madrid', 'Malmö']);
  await userEvent.keyboard('{Escape}');
  await tick();
  expect(field.getAttribute('aria-expanded')).toBe('false');
  expect(field.value).toBe('London');
  expect(onChange).not.toHaveBeenCalled();

  await userEvent.keyboard('{Control>}a{/Control}ma');
  await tick();
  await userEvent.keyboard('{ArrowDown}');
  expect(activeOptionText()).toBe('Madrid');
  // While the list is open, Home and End jump to the first and last option.
  await userEvent.keyboard('{End}');
  expect(activeOptionText()).toBe('Malmö');
  await userEvent.keyboard('{Home}');
  expect(activeOptionText()).toBe('Madrid');
  await userEvent.keyboard('{End}');
  await userEvent.tab();
  await tick();
  expect(document.activeElement?.textContent).toBe('After');
  expect(onChange.mock.calls).toEqual([['malmo']]);
  expect(field.value).toBe('Malmö');

  // While closed, Home and End move the caret in the text.
  await userEvent.click(field);
  await userEvent.keyboard('{Escape}{Home}');
  expect(field.selectionStart).toBe(0);
  expect(field.getAttribute('aria-expanded')).toBe('false');
  await userEvent.keyboard('{End}');
  expect(field.selectionStart).toBe(5);
});

it('opens the full list from the chevron, chooses with the pointer, and ignores disabled options', async () => {
  const onChange = vi.fn();
  render(<Combobox label="City" options={cities} defaultValue="lisbon" onChange={onChange} />);
  const field = input();
  const chevron = host.querySelector<HTMLButtonElement>('.cn-combobox-button')!;
  expect(chevron.tabIndex).toBe(-1);
  expect(chevron.getAttribute('aria-label')).toBeTruthy();

  await userEvent.click(chevron);
  await tick();
  // Opened from the button, the list shows everything even though the text is "Lisbon".
  expect(optionTexts()).toEqual(['Lisbon', 'London', 'Lyon', 'Madrid', 'Malmö']);
  expect(document.activeElement).toBe(field);
  const selected = document.querySelector('[role="option"][aria-selected="true"]');
  expect(selected?.textContent).toContain('Lisbon');

  const lyon = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find((o) => o.textContent?.includes('Lyon'))!;
  await userEvent.click(lyon, { force: true });
  await tick();
  expect(onChange).not.toHaveBeenCalled();

  const madrid = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find((o) => o.textContent?.includes('Madrid'))!;
  await userEvent.click(madrid);
  await tick();
  expect(onChange.mock.calls).toEqual([['madrid']]);
  expect(field.value).toBe('Madrid');
  expect(listbox()).toBeNull();
});

it('clears the value when the text is emptied and resets unmatched text on blur', async () => {
  const onChange = vi.fn();
  render(
    <>
      <Combobox label="City" options={cities} defaultValue="madrid" name="city" onChange={onChange} />
      <button type="button">After</button>
    </>,
  );
  const field = input();
  await userEvent.click(field);
  await userEvent.keyboard('{Control>}a{/Control}{Backspace}');
  await tick();
  expect(onChange.mock.calls).toEqual([[null]]);
  expect(hidden().value).toBe('');

  await userEvent.keyboard('zzz');
  await tick();
  await userEvent.tab();
  await tick();
  expect(field.value).toBe('');
  expect(onChange).toHaveBeenCalledTimes(1);

  // With a committed value, unmatched text goes back to the committed label.
  await userEvent.click(field);
  await userEvent.keyboard('Lon{ArrowDown}{Enter}');
  await tick();
  expect(field.value).toBe('London');
  await userEvent.keyboard('{Control>}a{/Control}qq');
  await userEvent.tab();
  await tick();
  expect(field.value).toBe('London');
  expect(hidden().value).toBe('london');
});

it('follows a controlled value and controlled text, including programmatic changes and reasons', async () => {
  const log: string[] = [];
  function Harness() {
    const [value, setValue] = useState<string | null>('lisbon');
    const [text, setText] = useState('Lisbon');
    return (
      <>
        <Combobox
          label="City"
          options={cities}
          value={value}
          onChange={(v) => {
            log.push(`change:${v}`);
            setValue(v);
          }}
          inputValue={text}
          onInputChange={(t, reason) => {
            log.push(`text:${t}:${reason}`);
            setText(t);
          }}
        />
        <button type="button" onClick={() => setValue('madrid')}>
          Pick Madrid
        </button>
        <button type="button" onClick={() => setValue(null)}>
          Clear
        </button>
        <output>{`${value ?? 'none'}|${text}`}</output>
      </>
    );
  }
  render(<Harness />);
  const field = input();
  const out = host.querySelector('output')!;

  await userEvent.click(page.getByRole('button', { name: 'Pick Madrid' }).element());
  await tick();
  expect(field.value).toBe('Madrid');
  expect(out.textContent).toBe('madrid|Madrid');

  await userEvent.click(field);
  await userEvent.keyboard('{Control>}a{/Control}lon{ArrowDown}{Enter}');
  await tick();
  expect(out.textContent).toBe('london|London');
  expect(log).toContain('text:lon:type');
  expect(log).toContain('change:london');
  expect(log).toContain('text:London:select');

  await userEvent.click(page.getByRole('button', { name: 'Clear' }).element());
  await tick();
  expect(field.value).toBe('');
  expect(out.textContent).toBe('none|');
});

it('keeps the chosen text when its option leaves the list, and fills it in when a late label arrives', async () => {
  let setOptions!: (o: ComboboxOption[]) => void;
  const onChange = vi.fn();
  function Harness({ initial, value }: { initial: ComboboxOption[]; value?: string }) {
    const [options, set] = useState(initial);
    setOptions = set;
    return value === undefined ? (
      <Combobox label="City" options={options} defaultValue="london" name="city" onChange={onChange} />
    ) : (
      <Combobox label="City" options={options} value={value} name="city" onChange={onChange} />
    );
  }
  render(<Harness initial={cities} />);
  const field = input();
  expect(field.value).toBe('London');
  flushSync(() => setOptions(cities.filter((c) => c.id !== 'london')));
  await tick();
  expect(field.value).toBe('London');
  expect(hidden().value).toBe('london');
  await userEvent.click(field);
  await userEvent.keyboard('{Escape}');
  await userEvent.tab();
  await tick();
  expect(field.value).toBe('London');
  expect(onChange).not.toHaveBeenCalled();

  // A controlled value set before its option has loaded shows the label once it arrives.
  root.unmount();
  root = createRoot(host);
  render(<Harness initial={[]} value="madrid" />);
  expect(input().value).toBe('');
  flushSync(() => setOptions(cities));
  await tick();
  expect(input().value).toBe('Madrid');
});

it('never chooses the wrong option when a late async result replaces the list', async () => {
  const onChange = vi.fn();
  let setResults!: (o: ComboboxOption[]) => void;
  function Async() {
    const [results, set] = useState<ComboboxOption[]>([
      { id: 'a', label: 'Alder' },
      { id: 'b', label: 'Aspen' },
      { id: 'c', label: 'Ash' },
    ]);
    setResults = set;
    return <Combobox label="Tree" options={results} filter="none" onChange={onChange} />;
  }
  render(<Async />);
  const field = input();
  await userEvent.click(field);
  await userEvent.keyboard('a');
  await tick();
  await userEvent.keyboard('{ArrowDown}{ArrowDown}');
  expect(activeOptionText()).toBe('Aspen');

  // A stale response arrives: Aspen is gone and another option sits where it was.
  flushSync(() => setResults([{ id: 'a', label: 'Alder' }, { id: 'x', label: 'Acacia' }]));
  await tick();
  expect(activeOptionText()).toBeNull();
  await userEvent.keyboard('{Enter}');
  await tick();
  expect(onChange).not.toHaveBeenCalled();

  // When the active option survives at a new position, Enter still chooses it by id.
  await userEvent.keyboard('{ArrowDown}{ArrowDown}');
  expect(activeOptionText()).toBe('Acacia');
  flushSync(() => setResults([{ id: 'x', label: 'Acacia' }, { id: 'a', label: 'Alder' }, { id: 'y', label: 'Apple' }]));
  await tick();
  expect(activeOptionText()).toBe('Acacia');
  await userEvent.keyboard('{Enter}');
  await tick();
  expect(onChange.mock.calls).toEqual([['x']]);
  expect(field.value).toBe('Acacia');
});

it('does not commit an option on Enter while an input method is composing', async () => {
  const onChange = vi.fn();
  render(<Combobox label="City" options={cities} onChange={onChange} />);
  const field = input();
  await userEvent.click(field);
  await userEvent.keyboard('l{ArrowDown}');
  expect(activeOptionText()).toBe('Lisbon');
  field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, isComposing: true }));
  await tick();
  expect(onChange).not.toHaveBeenCalled();
  expect(field.getAttribute('aria-expanded')).toBe('true');
});

it('shows empty, no-match, loading and load-error states, announces them, and retries', async () => {
  const onRetry = vi.fn();
  render(<Combobox label="Empty" options={[]} emptyMessage="Nothing to choose yet" />);
  await userEvent.click(host.querySelector<HTMLButtonElement>('.cn-combobox-button')!);
  await tick();
  expect(document.querySelector('.cn-combobox-popover')?.textContent).toContain('Nothing to choose yet');

  render(<Combobox label="City" options={cities} />);
  await userEvent.click(input());
  await userEvent.keyboard('qz');
  await tick();
  const popover = document.querySelector('.cn-combobox-popover')!;
  expect(popover.textContent).toContain('No matches');
  const status = host.querySelector<HTMLElement>('[role="status"]')!;
  expect(status.textContent).toContain('No matches');
  // The status region stays exposed while the open popup hides the rest of the page.
  expect(status.closest('[aria-hidden="true"]')).toBeNull();
  await userEvent.keyboard('{Escape}');

  render(<Combobox label="City" options={[]} filter="none" emptyMessage="Nothing to choose yet" noMatchesMessage="No server matches" />);
  await userEvent.click(host.querySelector<HTMLButtonElement>('.cn-combobox-button')!);
  await tick();
  expect(document.querySelector('.cn-combobox-popover')?.textContent).toContain('Nothing to choose yet');
  await userEvent.keyboard('qz');
  await tick();
  expect(document.querySelector('.cn-combobox-popover')?.textContent).toContain('No server matches');
  expect(host.querySelector('[role="status"]')!.textContent).toContain('No server matches');
  await userEvent.keyboard('{Escape}');
  await userEvent.tab();

  render(<Combobox label="City" options={[]} filter="none" loading />);
  await userEvent.click(input());
  await userEvent.keyboard('a');
  await tick();
  expect(input().getAttribute('aria-busy')).toBe('true');
  expect(document.querySelector('.cn-combobox-popover')?.textContent).toContain('Loading');
  expect(host.querySelector('[role="status"]')!.textContent).toContain('Loading');
  await userEvent.keyboard('{Escape}');
  await userEvent.tab();

  render(<Combobox label="City" options={[]} filter="none" loadError="Could not load cities." onRetry={onRetry} />);
  expect(host.textContent).toContain('Could not load cities.');
  const retry = page.getByRole('button', { name: 'Retry' }).element() as HTMLButtonElement;
  await userEvent.click(retry);
  expect(onRetry).toHaveBeenCalledTimes(1);

  // When a remote search fails while the list is open, Retry is rendered inside the popup,
  // stays exposed to assistive technology, and invokes onRetry on click without losing focus.
  const openRetry = vi.fn();
  render(<Combobox label="City" options={[]} filter="none" loadError="Could not load cities." onRetry={openRetry} />);
  const field = input();
  await userEvent.click(field);
  await userEvent.keyboard('err');
  await tick();
  expect(field.getAttribute('aria-expanded')).toBe('true');
  const popupRetry = document.querySelector<HTMLButtonElement>('.cn-combobox-popover .cn-combobox-message .cn-combobox-retry')!;
  expect(popupRetry).not.toBeNull();
  expect(popupRetry.closest('[aria-hidden="true"]')).toBeNull();
  expect(page.getByRole('button', { name: 'Retry' }).element()).toBe(popupRetry);
  const retryBox = popupRetry.getBoundingClientRect();
  expect(document.elementFromPoint(retryBox.left + retryBox.width / 2, retryBox.top + retryBox.height / 2)).toBe(popupRetry);
  await userEvent.click(popupRetry);
  await tick();
  expect(openRetry).toHaveBeenCalledTimes(1);
  expect(field.getAttribute('aria-expanded')).toBe('true');
  expect(document.activeElement).toBe(field);
  const openErrorAxe = await axe.run(document.body, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
    rules: { 'aria-hidden-focus': { enabled: false }, region: { enabled: false } },
  });
  expect(openErrorAxe.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((n) => n.target) }))).toEqual([]);
});

it('wires required, invalid, read-only and disabled semantics and submits the option id', async () => {
  render(
    <form id="trip">
      <Combobox label="From" options={cities} defaultValue="lisbon" name="from" required error="Pick a city we fly from." description="Departure city." />
      <Combobox label="Fixed" options={cities} defaultValue="madrid" name="fixed" readOnly />
      <Combobox label="Off" options={cities} defaultValue="london" name="off" disabled />
    </form>,
  );
  const [from, fixed, off] = [...host.querySelectorAll<HTMLInputElement>('input[role="combobox"]')];
  expect(from!.getAttribute('aria-required')).toBe('true');
  expect(from!.getAttribute('aria-invalid')).toBe('true');
  const described = (from!.getAttribute('aria-describedby') ?? '').split(' ').map((id) => document.getElementById(id)?.textContent ?? '');
  expect(described.join(' ')).toContain('Pick a city we fly from.');
  expect(described.join(' ')).toContain('Departure city.');
  const invalidGroup = host.querySelector<HTMLElement>('.cn-combobox[data-invalid="true"] .cn-combobox-group')!;
  const dangerBeforeHover = getComputedStyle(invalidGroup).borderTopColor;
  await userEvent.hover(invalidGroup);
  expect(getComputedStyle(invalidGroup).borderTopColor).toBe(dangerBeforeHover);

  expect(fixed!.readOnly).toBe(true);
  await userEvent.click(fixed!);
  expect(document.activeElement).toBe(fixed);
  await userEvent.keyboard('{ArrowDown}x');
  await tick();
  expect(listbox()).toBeNull();
  expect(fixed!.value).toBe('Madrid');

  expect(off!.disabled).toBe(true);
  expect(host.querySelectorAll<HTMLButtonElement>('.cn-combobox-button')[2]!.disabled).toBe(true);

  const data = new FormData(host.querySelector('form')!);
  expect(data.get('from')).toBe('lisbon');
  expect(data.get('fixed')).toBe('madrid');
  expect(data.has('off')).toBe(false);
});

it('keeps 44px phone targets, wraps long content without overflow, and shows an unclipped warm focus ring', async () => {
  await page.viewport(390, 800);
  const long: ComboboxOption[] = Array.from({ length: 30 }, (_, i) => ({
    id: `o${i}`,
    label: i === 0 ? 'An extremely long option label that has to wrap onto more than one line on a phone screen' : `Option ${i + 1}`,
  }));
  render(
    <>
      <button type="button">Before</button>
      <Combobox label="A long field label that also needs to wrap on a narrow phone" options={long} />
    </>,
  );
  const field = input();
  await userEvent.click(host.querySelector<HTMLButtonElement>('.cn-combobox-button')!);
  await tick();
  expect(field.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  const button = host.querySelector<HTMLButtonElement>('.cn-combobox-button')!.getBoundingClientRect();
  expect(button.width).toBeGreaterThanOrEqual(44);
  expect(button.height).toBeGreaterThanOrEqual(44);
  const first = document.querySelector<HTMLElement>('[role="option"]')!.getBoundingClientRect();
  expect(first.height).toBeGreaterThanOrEqual(44);
  expect(first.right).toBeLessThanOrEqual(390);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(390);
  const list = listbox()!;
  expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
  // Keyboard users reach the end of a long list: the active option scrolls into view.
  await userEvent.keyboard('{ArrowDown}{End}');
  await tick();
  expect(activeOptionText()).toBe('Option 30');
  const last = document.getElementById(field.getAttribute('aria-activedescendant')!)!.getBoundingClientRect();
  const box = list.getBoundingClientRect();
  expect(last.bottom).toBeLessThanOrEqual(box.bottom + 1);
  expect(last.top).toBeGreaterThanOrEqual(box.top - 1);

  await userEvent.keyboard('{Escape}');
  await userEvent.click(page.getByRole('button', { name: 'Before' }).element());
  const group = host.querySelector<HTMLElement>('.cn-combobox-group')!;
  const probe = document.createElement('span');
  probe.style.color = 'var(--cn-focus)';
  group.append(probe);
  const focusColor = getComputedStyle(probe).color;
  probe.remove();
  await userEvent.tab();
  expect(document.activeElement).toBe(field);
  const style = getComputedStyle(group);
  expect(style.outlineStyle).toBe('solid');
  expect(style.outlineColor).toBe(focusColor);
  const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
  const rect = group.getBoundingClientRect();
  expect(rect.left - ring).toBeGreaterThanOrEqual(0);
  expect(rect.right + ring).toBeLessThanOrEqual(390);
});

const combinations = (['light', 'dark'] as const).flatMap((theme) =>
  Object.entries(BRANDS).map(([name, brand]) => ({ name, theme, brand })),
);

it.each(combinations)('passes axe with the popup open on desktop and phone for $name in $theme', async ({ theme, brand }) => {
  for (const width of [1200, 390]) {
    await page.viewport(width, 800);
    render(
      <>
        <h1>Combobox accessibility check</h1>
        <Combobox label="City" options={cities} defaultValue="london" description="Where the trip starts." />
        <Combobox label="Return city" options={cities} error="Choose a different city." required />
        <Combobox label="Fixed city" options={cities} defaultValue="madrid" readOnly />
        <Combobox label="Unavailable city" options={cities} defaultValue="lisbon" disabled />
        <Combobox label="Remote city" options={[]} filter="none" loadError="Could not load cities." onRetry={() => {}} />
      </>,
      { brand, theme },
    );
    const field = input();
    await userEvent.click(host.querySelector<HTMLButtonElement>('.cn-combobox-button')!);
    await userEvent.keyboard('{ArrowDown}');
    await tick();
    expect(field.getAttribute('aria-expanded')).toBe('true');
    expect(activeOptionText()).not.toBeNull();
    const active = document.querySelector<HTMLElement>('[role="option"][data-focused="true"]')!;
    expect(getComputedStyle(active).getPropertyValue('--cn-accent').trim()).toBe(brand.accent);
    if (width === 390) expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(390);

    // Open: React Aria hides the rest of the page from screen readers (aria-hidden) while the list
    // is open. Tab closes the list before focus can reach those fields, so aria-hidden-focus is
    // checked with the list closed below. The list is portaled outside <main>, as in Popover.
    const open = await axe.run(document.body, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
      rules: { 'aria-hidden-focus': { enabled: false }, region: { enabled: false } },
    });
    expect(open.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((n) => n.target) }))).toEqual([]);
    await userEvent.keyboard('{Escape}');
    field.blur();
    await tick();
    expect(document.querySelector('[aria-hidden="true"] .cn-combobox')).toBeNull();
    const closed = await axe.run(host, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
    });
    expect(closed.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((n) => n.target) }))).toEqual([]);
  }
});
