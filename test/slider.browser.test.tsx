import '../styles/canopy.css';
import axe from 'axe-core';
import { I18nProvider } from 'react-aria/I18nProvider';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { useState, type ReactNode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { Canopy, Slider } from '../src/index.js';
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

function render(
  children: ReactNode,
  options?: { brand?: (typeof BRANDS)[string]; theme?: 'light' | 'dark'; density?: 'comfortable' | 'compact' },
) {
  flushSync(() => {
    root.render(
      <Canopy
        brand={options?.brand ?? BRANDS.tickoff!}
        theme={options?.theme ?? 'light'}
        density={options?.density}
        style={{ padding: 'var(--cn-space-6)' }}
      >
        <main>{children}</main>
      </Canopy>,
    );
  });
}

function dispatchPointer(target: EventTarget, type: string, pointerId: number, clientX: number, clientY: number) {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, pointerId, clientX, clientY }),
  );
}

function getSliderInput(container: ParentNode = host): HTMLInputElement {
  const input = container.querySelector<HTMLInputElement>('input[type="range"]');
  expect(input).not.toBeNull();
  return input!;
}

it('supports nonzero min, boundaries, keyboard steps, PageUp/PageDown, Home/End, and emits no duplicate or out-of-range callbacks', async () => {
  const onChange = vi.fn();
  const onChangeEnd = vi.fn();

  render(
    <Slider
      label="Temperature"
      min={20}
      max={80}
      step={5}
      defaultValue={25}
      onChange={onChange}
      onChangeEnd={onChangeEnd}
    />,
  );

  const input = getSliderInput();
  const output = host.querySelector('output')!;
  expect(input.value).toBe('25');
  expect(output.textContent).toBe('25');

  await userEvent.tab();
  expect(document.activeElement).toBe(input);

  // Step up by 5
  await userEvent.keyboard('{ArrowRight}');
  expect(input.value).toBe('30');
  expect(output.textContent).toBe('30');
  expect(onChange.mock.calls).toEqual([[30]]);
  expect(onChangeEnd.mock.calls).toEqual([[30]]);

  // ArrowUp increments, ArrowDown decrements
  await userEvent.keyboard('{ArrowUp}');
  expect(input.value).toBe('35');
  await userEvent.keyboard('{ArrowDown}');
  expect(input.value).toBe('30');
  expect(onChange.mock.calls).toEqual([[30], [35], [30]]);
  expect(onChangeEnd.mock.calls).toEqual([[30], [35], [30]]);

  // PageUp/PageDown move by Stately pageSize: (80 - 20) / 10 = 6 snapped to step 5 => 5
  await userEvent.keyboard('{PageUp}');
  expect(input.value).toBe('35');
  await userEvent.keyboard('{PageDown}');
  expect(input.value).toBe('30');
  expect(onChange.mock.calls).toEqual([[30], [35], [30], [35], [30]]);
  expect(onChangeEnd.mock.calls).toEqual([[30], [35], [30], [35], [30]]);

  // End jumps to max (80)
  await userEvent.keyboard('{End}');
  expect(input.value).toBe('80');
  expect(onChange.mock.calls).toEqual([[30], [35], [30], [35], [30], [80]]);
  expect(onChangeEnd.mock.calls).toEqual([[30], [35], [30], [35], [30], [80]]);

  // Pressing ArrowRight or End at max emits no callbacks and stays in range
  await userEvent.keyboard('{ArrowRight}');
  await userEvent.keyboard('{End}');
  expect(input.value).toBe('80');
  expect(onChange.mock.calls).toEqual([[30], [35], [30], [35], [30], [80]]);
  expect(onChangeEnd.mock.calls).toEqual([[30], [35], [30], [35], [30], [80]]);

  // Home jumps to min (20)
  await userEvent.keyboard('{Home}');
  expect(input.value).toBe('20');
  expect(onChange.mock.calls).toEqual([[30], [35], [30], [35], [30], [80], [20]]);
  expect(onChangeEnd.mock.calls).toEqual([[30], [35], [30], [35], [30], [80], [20]]);

  // Pressing ArrowLeft or Home at min emits no callbacks
  await userEvent.keyboard('{ArrowLeft}');
  await userEvent.keyboard('{Home}');
  expect(input.value).toBe('20');
  expect(onChange.mock.calls).toEqual([[30], [35], [30], [35], [30], [80], [20]]);
  expect(onChangeEnd.mock.calls).toEqual([[30], [35], [30], [35], [30], [80], [20]]);
});

it('handles decimal steps, custom formatValue sync, and controlled/uncontrolled updates without array payloads', async () => {
  const uncontrolledChange = vi.fn();

  // Uncontrolled without defaultValue starts at min and sends a number, never an array
  render(
    <Slider
      label="Gain"
      min={0.5}
      max={2.5}
      step={0.25}
      formatValue={(v: number) => `${v.toFixed(2)} dB`}
      onChange={uncontrolledChange}
    />,
  );
  let input = getSliderInput();
  expect(input.value).toBe('0.5');
  expect(input.getAttribute('aria-valuetext')).toBe('0.50 dB');
  expect(host.querySelector('output')?.textContent).toBe('0.50 dB');

  await userEvent.tab();
  await userEvent.keyboard('{ArrowRight}');
  await userEvent.keyboard('{ArrowRight}');
  expect(input.value).toBe('1');
  expect(input.getAttribute('aria-valuetext')).toBe('1.00 dB');
  expect(host.querySelector('output')?.textContent).toBe('1.00 dB');
  expect(uncontrolledChange.mock.calls).toEqual([[0.75], [1]]);

  // Controlled parent with out-of-range clamping, external updates, and rejected update guard
  const controlledChange = vi.fn();
  function ControlledExample() {
    const [val, setVal] = useState(1.25);
    const [lock, setLock] = useState(false);
    return (
      <>
        <Slider
          label="Opacity"
          min={0}
          max={1}
          step={0.1}
          value={val}
          formatValue={(v: number) => `${Math.round(v * 100)}%`}
          onChange={(next: number) => {
            controlledChange(next);
            if (!lock) setVal(next);
          }}
        />
        <button type="button" data-reset onClick={() => setVal(0.2)}>
          Reset to 20%
        </button>
        <button type="button" data-lock onClick={() => setLock(true)}>
          Lock updates
        </button>
      </>
    );
  }

  render(<ControlledExample />);
  input = getSliderInput();
  // Clamped from initial 1.25 to max 1
  expect(input.value).toBe('1');
  expect(input.getAttribute('aria-valuetext')).toBe('100%');
  expect(host.querySelector('output')?.textContent).toBe('100%');

  await userEvent.click(host.querySelector('[data-reset]')!);
  expect(input.value).toBe('0.2');
  expect(host.querySelector('output')?.textContent).toBe('20%');

  input.focus();
  await userEvent.keyboard('{ArrowRight}');
  expect(input.value).toBe('0.3');
  expect(input.getAttribute('aria-valuetext')).toBe('30%');
  expect(host.querySelector('output')?.textContent).toBe('30%');
  expect(controlledChange.mock.calls).toEqual([[0.3]]);

  // When controlled parent rejects updates, DOM and output stay at controlled value
  await userEvent.click(host.querySelector('[data-lock]')!);
  input.focus();
  await userEvent.keyboard('{ArrowRight}');
  expect(controlledChange.mock.calls).toEqual([[0.3], [0.4]]);
  expect(input.value).toBe('0.3');
  expect(host.querySelector('output')?.textContent).toBe('30%');
});

it('updates on track press and thumb pointer drag, keeps focus on the thumb, and focuses on label click', async () => {
  const onChange = vi.fn();
  const onChangeEnd = vi.fn();

  render(
    <div style={{ width: 400 }}>
      <Slider
        label="Playback speed"
        min={0}
        max={100}
        step={5}
        defaultValue={20}
        onChange={onChange}
        onChangeEnd={onChangeEnd}
      />
    </div>,
  );

  const label = host.querySelector('label')!;
  const input = getSliderInput();
  const track = host.querySelector<HTMLElement>('.cn-slider-track')!;
  const thumb = host.querySelector<HTMLElement>('.cn-slider-thumb')!;

  // Clicking the label focuses the range input
  await userEvent.click(label);
  expect(document.activeElement).toBe(input);

  // Track press near 75% moves value to ~75 and keeps focus on input
  const trackBox = track.getBoundingClientRect();
  const targetX = trackBox.left + trackBox.width * 0.75;
  const centerY = trackBox.top + trackBox.height / 2;

  dispatchPointer(track, 'pointerdown', 1, targetX, centerY);
  dispatchPointer(window, 'pointerup', 1, targetX, centerY);
  await expect.poll(() => Number(input.value)).toBeGreaterThanOrEqual(70);
  expect(Number(input.value)).toBeLessThanOrEqual(80);
  expect(document.activeElement).toBe(input);
  expect(onChangeEnd).toHaveBeenCalledTimes(1);

  // Pointer drag on thumb moves it left toward ~25%
  const thumbBox = thumb.getBoundingClientRect();
  const startX = thumbBox.left + thumbBox.width / 2;
  const startY = thumbBox.top + thumbBox.height / 2;
  const dragDistance = trackBox.width * 0.5;

  dispatchPointer(thumb, 'pointerdown', 2, startX, startY);
  await expect.poll(() => thumb.dataset.dragging).toBe('true');

  dispatchPointer(window, 'pointermove', 2, startX - dragDistance, startY);
  dispatchPointer(window, 'pointerup', 2, startX - dragDistance, startY);

  await expect.poll(() => thumb.dataset.dragging).toBeUndefined();
  expect(Number(input.value)).toBeLessThanOrEqual(30);
  expect(Number(input.value)).toBeGreaterThanOrEqual(20);
  expect(document.activeElement).toBe(input);
  expect(onChangeEnd).toHaveBeenCalledTimes(2);
});

it('enforces disabled and read-only semantics and serializes raw values with native form reset', async () => {
  const disabledChange = vi.fn();
  const readOnlyChange = vi.fn();

  render(
    <form>
      <Slider
        label="Editable limit"
        name="editable"
        min={0}
        max={100}
        step={5}
        defaultValue={40}
        formatValue={(v: number) => `${v} items`}
      />
      <Slider
        label="Locked limit"
        name="readonly"
        min={0}
        max={100}
        step={5}
        defaultValue={60}
        readOnly
        onChange={readOnlyChange}
        onChangeEnd={readOnlyChange}
      />
      <Slider
        label="Unavailable limit"
        name="disabled"
        min={0}
        max={100}
        step={5}
        defaultValue={80}
        disabled
        onChange={disabledChange}
        onChangeEnd={disabledChange}
      />
      <button type="reset">Reset</button>
    </form>,
  );

  const form = host.querySelector('form')!;
  const inputs = [...host.querySelectorAll<HTMLInputElement>('input[type="range"]')];
  const [editableInput, readOnlyInput, disabledInput] = inputs as [HTMLInputElement, HTMLInputElement, HTMLInputElement];

  // Initial FormData: editable and read-only submitted as raw numbers, disabled omitted
  const initialData = new FormData(form);
  expect(initialData.get('editable')).toBe('40');
  expect(initialData.get('readonly')).toBe('60');
  expect(initialData.get('disabled')).toBeNull();
  expect(readOnlyInput.getAttribute('aria-readonly')).toBe('true');
  expect(readOnlyInput.disabled).toBe(false);
  expect(disabledInput.disabled).toBe(true);

  // Tab hits editable, then read-only, skips disabled, lands on Reset button
  await userEvent.tab();
  expect(document.activeElement).toBe(editableInput);
  await userEvent.keyboard('{ArrowRight}');
  expect(editableInput.value).toBe('45');
  expect(host.querySelector('output')?.textContent).toBe('45 items');
  expect(new FormData(form).get('editable')).toBe('45');

  await userEvent.tab();
  expect(document.activeElement).toBe(readOnlyInput);
  await userEvent.keyboard('{ArrowRight}');
  await userEvent.keyboard('{ArrowLeft}');
  await userEvent.keyboard('{Home}');
  await userEvent.keyboard('{End}');
  await userEvent.keyboard('{PageUp}');
  expect(readOnlyInput.value).toBe('60');
  expect(readOnlyChange).not.toHaveBeenCalled();

  // Clicking the read-only track does not change its value
  const readOnlyTrack = readOnlyInput.closest('.cn-slider-track') as HTMLElement;
  const roBox = readOnlyTrack.getBoundingClientRect();
  dispatchPointer(readOnlyTrack, 'pointerdown', 3, roBox.left + roBox.width * 0.9, roBox.top + roBox.height / 2);
  dispatchPointer(window, 'pointerup', 3, roBox.left + roBox.width * 0.9, roBox.top + roBox.height / 2);
  expect(readOnlyInput.value).toBe('60');
  expect(readOnlyChange).not.toHaveBeenCalled();

  // Tab skips disabled slider and reaches the Reset button
  await userEvent.tab();
  expect(document.activeElement).toBe(host.querySelector('button[type="reset"]'));

  // Clicking the disabled track does not fire callbacks
  const disabledTrack = disabledInput.closest('.cn-slider-track') as HTMLElement;
  const disBox = disabledTrack.getBoundingClientRect();
  dispatchPointer(disabledTrack, 'pointerdown', 4, disBox.left + disBox.width * 0.1, disBox.top + disBox.height / 2);
  expect(disabledInput.value).toBe('80');
  expect(disabledChange).not.toHaveBeenCalled();

  // Form reset restores the uncontrolled slider display and submitted value
  await userEvent.click(host.querySelector('button[type="reset"]')!);
  await expect.poll(() => editableInput.value).toBe('40');
  expect(host.querySelector('output')?.textContent).toBe('40 items');
  expect(new FormData(form).get('editable')).toBe('40');
  expect(readOnlyInput.value).toBe('60');
});

it('reverses horizontal keyboard, pointer, and fill geometry in RTL (both dir="rtl" and I18nProvider)', async () => {
  // Case 1: DOM dir="rtl" without I18nProvider
  render(
    <div dir="rtl" style={{ width: 400 }}>
      <Slider label="مستوى الصوت" min={0} max={100} step={10} defaultValue={20} />
    </div>,
  );

  let input = getSliderInput();
  let thumb = host.querySelector<HTMLElement>('.cn-slider-thumb')!;
  const track = host.querySelector<HTMLElement>('.cn-slider-track')!;

  await expect.poll(() => thumb.style.left).toBe('80%');
  await userEvent.tab();
  expect(document.activeElement).toBe(input);

  // In RTL, ArrowLeft increments and moves the thumb leftward (smaller left %)
  await userEvent.keyboard('{ArrowLeft}');
  expect(input.value).toBe('30');
  expect(thumb.style.left).toBe('70%');

  await userEvent.keyboard('{ArrowRight}');
  expect(input.value).toBe('20');
  expect(thumb.style.left).toBe('80%');

  // Clicking near the left side of the track in RTL sets a high value near max
  const box = track.getBoundingClientRect();
  const nearLeftX = box.left + box.width * 0.1;
  const centerY = box.top + box.height / 2;
  dispatchPointer(track, 'pointerdown', 5, nearLeftX, centerY);
  dispatchPointer(window, 'pointerup', 5, nearLeftX, centerY);
  await expect.poll(() => Number(input.value)).toBeGreaterThanOrEqual(80);

  // Case 2: I18nProvider locale="ar" without DOM dir attribute
  render(
    <I18nProvider locale="ar">
      <div style={{ width: 400 }}>
        <Slider label="Volume RTL" min={0} max={100} step={10} defaultValue={20} />
      </div>
    </I18nProvider>,
  );

  input = getSliderInput();
  thumb = host.querySelector<HTMLElement>('.cn-slider-thumb')!;
  expect(thumb.style.left).toBe('80%');
  input.focus();
  await userEvent.keyboard('{ArrowLeft}');
  expect(input.value).toBe('30');
  expect(thumb.style.left).toBe('70%');
});

it('keeps 44px phone targets, wraps long labels/values without overflow, shows unclipped warm focus at min and max, and responds to density', async () => {
  // Desktop density check: comfortable (40px) vs compact (32px)
  await page.viewport(1200, 800);
  render(<Slider label="Comfortable" defaultValue={50} />, { density: 'comfortable' });
  const comfortableHeight = host.querySelector<HTMLElement>('.cn-slider-track')!.getBoundingClientRect().height;
  expect(comfortableHeight).toBe(40);

  render(<Slider label="Compact" defaultValue={50} />, { density: 'compact' });
  const compactHeight = host.querySelector<HTMLElement>('.cn-slider-track')!.getBoundingClientRect().height;
  expect(compactHeight).toBe(32);

  // Phone viewport check with long label, long formatted value, and focus ring at min (0%) and max (100%)
  await page.viewport(360, 800);
  render(
    <Slider
      label="Maximum concurrent background synchronization workers per region"
      description="Applies to all active workers immediately once saved."
      min={0}
      max={100}
      step={10}
      defaultValue={0}
      formatValue={(v: number) => `${v} concurrent workers across regions`}
    />,
    { density: 'compact' },
  );

  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(360);

  const input = getSliderInput();
  const track = host.querySelector<HTMLElement>('.cn-slider-track')!;
  const thumb = host.querySelector<HTMLElement>('.cn-slider-thumb')!;
  const knob = host.querySelector<HTMLElement>('.cn-slider-knob')!;

  expect(track.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  expect(thumb.getBoundingClientRect().width).toBeGreaterThanOrEqual(44);
  expect(thumb.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  expect(input.getBoundingClientRect().width).toBeGreaterThanOrEqual(44);
  expect(input.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);

  const focusProbe = document.createElement('span');
  focusProbe.style.color = 'var(--cn-focus)';
  knob.append(focusProbe);
  const expectedFocusColor = getComputedStyle(focusProbe).color;
  focusProbe.remove();

  await userEvent.tab();
  expect(document.activeElement).toBe(input);

  const checkUnclippedFocus = () => {
    const style = getComputedStyle(knob);
    expect(style.outlineStyle).toBe('solid');
    expect(style.outlineColor).toBe(expectedFocusColor);
    const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
    expect(ring).toBeGreaterThan(0);
    const rect = knob.getBoundingClientRect();
    expect(rect.left - ring).toBeGreaterThanOrEqual(0);
    expect(rect.right + ring).toBeLessThanOrEqual(360);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(360);
  };

  // At min (0%)
  checkUnclippedFocus();

  // Jump to max (100%) and verify unclipped focus there too
  await userEvent.keyboard('{End}');
  expect(input.value).toBe('100');
  checkUnclippedFocus();
});

const combinations = (['light', 'dark'] as const).flatMap((theme) =>
  Object.entries(BRANDS).map(([name, brand]) => ({ name, theme, brand })),
);

it.each(combinations)('passes axe and keeps brand accent across desktop and phone for $name in $theme', async ({ theme, brand }) => {
  for (const width of [1200, 390]) {
    await page.viewport(width, 800);
    render(
      <>
        <h1>Slider accessibility check</h1>
        <Slider
          label="Notification delay"
          min={0}
          max={60}
          step={5}
          defaultValue={25}
          formatValue={(v: number) => `${v} seconds`}
          description="Delay before sending reminders."
        />
        <Slider
          label="Daily budget cap"
          min={10}
          max={200}
          step={10}
          defaultValue={180}
          formatValue={(v: number) => `$${v}`}
          error="Exceeds the $150 workspace policy."
        />
        <Slider label="Fixed threshold" min={0} max={100} defaultValue={50} readOnly />
        <Slider label="Paused limit" min={0} max={100} defaultValue={30} disabled />
      </>,
      { brand, theme },
    );

    const fill = host.querySelector<HTMLElement>('.cn-slider-fill')!;
    expect(getComputedStyle(fill).getPropertyValue('--cn-accent').trim()).toBe(brand.accent);

    if (width === 390) {
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(390);
      expect(host.querySelector<HTMLElement>('.cn-slider-thumb')!.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    }

    const results = await axe.run(host, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
    });
    expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((n) => n.target) }))).toEqual([]);
  }
});
