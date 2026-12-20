import '../styles/canopy.css';
import axe from 'axe-core';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { useOverlayTriggerState } from 'react-stately/useOverlayTriggerState';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { Button, Canopy, Dialog, Popover, PopoverSurface, TextField } from '../src/index.js';
import { BRANDS } from '../stories/brands.js';

let host: HTMLDivElement;
let root: Root;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const dialogs = () => [...document.querySelectorAll<HTMLElement>('[role="dialog"]')];
const openDialog = () => dialogs().at(-1) ?? null;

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

async function render(children: ReactNode) {
  root.render(
    <Canopy brand={BRANDS.tickoff!} theme="light" style={{ padding: 32 }}>
      {children}
    </Canopy>,
  );
  await expect.poll(() => host.querySelector('button, input')).not.toBeNull();
}

it('opens with Enter and Space, links ARIA attributes, contains Tab/Shift+Tab, and restores focus on Escape', async () => {
  const outsideClick = vi.fn();
  await render(
    <>
      <Popover
        title="Filter items"
        trigger={(props, ref) => <Button {...props} ref={ref}>Filters</Button>}
      >
        <TextField label="Keyword" />
        <Button variant="primary">Apply</Button>
      </Popover>
      <Button onClick={outsideClick}>Outside action</Button>
    </>,
  );
  const trigger = [...host.querySelectorAll('button')].find((b) => b.textContent === 'Filters')!;
  const outside = [...host.querySelectorAll('button')].find((b) => b.textContent === 'Outside action')!;

  expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
  expect(trigger.getAttribute('aria-expanded')).toBe('false');
  expect(trigger.getAttribute('aria-controls')).toBeNull();

  await userEvent.tab();
  expect(document.activeElement).toBe(trigger);
  await userEvent.keyboard('{Enter}');

  await expect.poll(openDialog).not.toBeNull();
  const panel = openDialog()!;
  expect(trigger.getAttribute('aria-expanded')).toBe('true');
  expect(trigger.getAttribute('aria-controls')).toBe(panel.id);
  expect(panel.getAttribute('aria-labelledby')).toBeTruthy();
  const titleEl = document.getElementById(panel.getAttribute('aria-labelledby')!)!;
  expect(titleEl.textContent).toBe('Filter items');

  // Initial focus lands on the dialog panel itself on keyboard open, with warm focus ring.
  await expect.poll(() => document.activeElement).toBe(panel);
  expect(panel.matches(':focus-visible')).toBe(true);
  expect(getComputedStyle(panel).outlineStyle).toBe('solid');

  // Tab cycles strictly inside the dialog (Close, Keyword input, Apply, back to Close).
  const visited: Element[] = [];
  for (let i = 0; i < 5; i++) {
    await userEvent.tab();
    expect(panel.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(outside);
    visited.push(document.activeElement!);
  }
  expect(new Set(visited).size).toBe(3);

  // Shift+Tab also stays contained inside the dialog.
  for (let i = 0; i < 4; i++) {
    await userEvent.tab({ shift: true });
    expect(panel.contains(document.activeElement)).toBe(true);
  }

  // Escape closes and restores focus to the trigger.
  await userEvent.keyboard('{Escape}');
  await expect.poll(openDialog).toBeNull();
  expect(trigger.getAttribute('aria-expanded')).toBe('false');
  expect(trigger.getAttribute('aria-controls')).toBeNull();
  await expect.poll(() => document.activeElement).toBe(trigger);

  // Space also opens the popover.
  await userEvent.keyboard(' ');
  await expect.poll(openDialog).not.toBeNull();
  await userEvent.keyboard('{Escape}');
  await expect.poll(openDialog).toBeNull();
  await expect.poll(() => document.activeElement).toBe(trigger);
});

it('honors autoFocus inside the panel, supports aria-label without a visible heading, and supports close render prop', async () => {
  await render(
    <Popover
      aria-label="Quick note"
      trigger={(props, ref) => <Button {...props} ref={ref}>Add note</Button>}
    >
      {(close) => (
        <>
          <TextField label="Note" autoFocus />
          <Button onClick={close}>Done</Button>
        </>
      )}
    </Popover>,
  );
  const trigger = host.querySelector('button')!;
  await userEvent.click(trigger);
  await expect.poll(openDialog).not.toBeNull();
  const panel = openDialog()!;
  expect(panel.getAttribute('aria-label')).toBe('Quick note');
  expect(panel.querySelector('h2')).toBeNull();
  const input = panel.querySelector('input')!;
  await expect.poll(() => document.activeElement).toBe(input);

  const done = [...panel.querySelectorAll('button')].find((b) => b.textContent === 'Done')!;
  await userEvent.click(done);
  await expect.poll(openDialog).toBeNull();
  await expect.poll(() => document.activeElement).toBe(trigger);
});

it('marks the background inert, locks page scroll, dismisses on outside press without firing outside controls, and supports controlled/uncontrolled modes', async () => {
  const outsideClick = vi.fn();
  const spacer = document.createElement('div');
  spacer.style.height = '2400px';
  document.body.append(spacer);
  try {
    function Demo() {
      const [controlledOpen, setControlledOpen] = useState(false);
      return (
        <>
          <Popover
            title="Uncontrolled"
            trigger={(props, ref) => <Button {...props} ref={ref}>Open modal</Button>}
          >
            <p>Modal content</p>
          </Popover>
          <Popover
            title="Controlled"
            open={controlledOpen}
            onOpenChange={setControlledOpen}
            trigger={(props, ref) => <Button {...props} ref={ref}>Open controlled</Button>}
          >
            <p>Controlled body</p>
          </Popover>
          <Button onClick={outsideClick}>Outside button</Button>
        </>
      );
    }

    await render(<Demo />);
    const openBtn = [...host.querySelectorAll('button')].find((b) => b.textContent === 'Open modal')!;
    const controlledBtn = [...host.querySelectorAll('button')].find((b) => b.textContent === 'Open controlled')!;
    const outsideBtn = [...host.querySelectorAll('button')].find((b) => b.textContent === 'Outside button')!;

    await userEvent.click(openBtn);
    await expect.poll(openDialog).not.toBeNull();

    // Background is inert and scroll is locked while open.
    await expect.poll(() => outsideBtn.closest('[inert]')).not.toBeNull();
    expect(getComputedStyle(document.documentElement).overflow).toBe('hidden');

    // Clicking outside at the outside button's coordinates closes the popover without activating it.
    const box = outsideBtn.getBoundingClientRect();
    await userEvent.click(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)!);
    await expect.poll(openDialog).toBeNull();
    expect(outsideClick).not.toHaveBeenCalled();

    // Inert and scroll lock are removed once closed.
    await expect.poll(() => outsideBtn.closest('[inert]')).toBeNull();
    expect(getComputedStyle(document.documentElement).overflow).not.toBe('hidden');

    // Outside button works again once closed.
    await userEvent.click(outsideBtn);
    expect(outsideClick).toHaveBeenCalledOnce();

    // Controlled open/onOpenChange works and dismisses on Escape.
    await userEvent.click(controlledBtn);
    await expect.poll(() => openDialog()?.textContent).toContain('Controlled body');
    await userEvent.keyboard('{Escape}');
    await expect.poll(openDialog).toBeNull();
    await expect.poll(() => document.activeElement).toBe(controlledBtn);

    // defaultOpen opens initially and restores focus to trigger on Escape.
    root.render(
      <Canopy brand={BRANDS.tickoff!} theme="light" style={{ padding: 32 }}>
        <Popover
          defaultOpen
          title="Initially open"
          trigger={(props, ref) => <Button {...props} ref={ref}>Default trigger</Button>}
        >
          <p>Started open</p>
        </Popover>
      </Canopy>,
    );
    await expect.poll(() => openDialog()?.textContent).toContain('Started open');
    const defaultTrigger = host.querySelector('button')!;
    await userEvent.keyboard('{Escape}');
    await expect.poll(openDialog).toBeNull();
    await expect.poll(() => document.activeElement).toBe(defaultTrigger);
  } finally {
    spacer.remove();
  }
});

it('flips on viewport collision and repositions on viewport resize', async () => {
  await page.viewport(800, 600);
  await render(
    <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 480 }}>
      <Popover
        defaultOpen
        placement="bottom right"
        title="Edge panel"
        trigger={(props, ref) => <Button {...props} ref={ref}>Near edge</Button>}
      >
        <p style={{ width: 240 }}>Content that flips back into the viewport near an edge.</p>
      </Popover>
    </div>,
  );
  await expect.poll(openDialog).not.toBeNull();
  const trigger = host.querySelector('button')!;
  const panel = openDialog()!;

  // Near bottom-right edge, panel must flip above/inside viewport bounds.
  await expect.poll(() => panel.getBoundingClientRect().right).toBeLessThanOrEqual(800);
  const initialBox = panel.getBoundingClientRect();
  const triggerBox = trigger.getBoundingClientRect();
  expect(initialBox.left).toBeGreaterThanOrEqual(0);
  expect(initialBox.top).toBeGreaterThanOrEqual(0);
  expect(initialBox.bottom).toBeLessThanOrEqual(600);
  expect(initialBox.bottom).toBeLessThanOrEqual(triggerBox.top + 4);

  // Resizing to a phone viewport keeps the panel inside the new bounds.
  await page.viewport(390, 600);
  await expect.poll(() => panel.getBoundingClientRect().right).toBeLessThanOrEqual(390);
  const resizedBox = panel.getBoundingClientRect();
  expect(resizedBox.left).toBeGreaterThanOrEqual(0);
  expect(resizedBox.bottom).toBeLessThanOrEqual(600);
});

it('dismisses nested popovers top-first with Escape and outside press, restoring focus one level at a time', async () => {
  await render(
    <Popover
      title="Outer panel"
      trigger={(props, ref) => <Button {...props} ref={ref}>Open outer</Button>}
    >
      <p>Outer text</p>
      <Popover
        title="Inner panel"
        trigger={(props, ref) => <Button {...props} ref={ref}>Open inner</Button>}
      >
        <Button>Inner action</Button>
      </Popover>
    </Popover>,
  );
  const outerTrigger = host.querySelector('button')!;
  await userEvent.click(outerTrigger);
  await expect.poll(() => dialogs().length).toBe(1);
  const outerPanel = dialogs()[0]!;
  const innerTrigger = [...outerPanel.querySelectorAll('button')].find((b) => b.textContent === 'Open inner')!;

  await userEvent.click(innerTrigger);
  await expect.poll(() => dialogs().length).toBe(2);
  const innerPanel = dialogs()[1]!;
  await expect.poll(() => innerPanel.contains(document.activeElement)).toBe(true);

  // First Escape closes only the inner popover and restores focus to innerTrigger inside outerPanel.
  await userEvent.keyboard('{Escape}');
  await expect.poll(() => dialogs().length).toBe(1);
  await expect.poll(() => document.activeElement).toBe(innerTrigger);

  // Reopen inner and click on outer panel area: only inner closes, outer stays open.
  await userEvent.click(innerTrigger);
  await expect.poll(() => dialogs().length).toBe(2);
  const outerHeading = outerPanel.querySelector('h2')!;
  const headingBox = outerHeading.getBoundingClientRect();
  await userEvent.click(document.elementFromPoint(headingBox.left + 4, headingBox.top + 4)!);
  await expect.poll(() => dialogs().length).toBe(1);

  // Second Escape closes the outer popover and restores focus to outerTrigger.
  await userEvent.keyboard('{Escape}');
  await expect.poll(() => dialogs().length).toBe(0);
  await expect.poll(() => document.activeElement).toBe(outerTrigger);
});

it('portals inside a native modal dialog top layer and lets Escape close only the popover first', async () => {
  await render(
    <Dialog title="Host dialog" onClose={() => {}}>
      <div style={{ '--cn-accent': '#7A2E8E' } as CSSProperties}>
        <Popover
          title="Nested in dialog"
          trigger={(props, ref) => <Button {...props} ref={ref}>Open in dialog</Button>}
        >
          <Button>Action inside popover</Button>
        </Popover>
      </div>
    </Dialog>,
  );
  const nativeDialog = host.querySelector('dialog')!;
  await expect.poll(() => nativeDialog.open).toBe(true);
  await pause(260);

  const trigger = [...nativeDialog.querySelectorAll('button')].find((b) => b.textContent === 'Open in dialog')!;
  await userEvent.click(trigger);
  await expect.poll(openDialog).not.toBeNull();
  const panel = openDialog()!;

  // Portaled inside the native dialog so it stays in the top layer and inherits custom accent.
  expect(nativeDialog.contains(panel)).toBe(true);
  expect(getComputedStyle(panel).getPropertyValue('--cn-accent').trim()).toBe('#7A2E8E');

  const actionBtn = [...panel.querySelectorAll('button')].find((b) => b.textContent === 'Action inside popover')!;
  const box = actionBtn.getBoundingClientRect();
  expect(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)).toBe(actionBtn);

  // First Escape closes only the popover; the native dialog stays open and focus returns to trigger.
  await userEvent.keyboard('{Escape}');
  await expect.poll(openDialog).toBeNull();
  expect(nativeDialog.open).toBe(true);
  await expect.poll(() => document.activeElement).toBe(trigger);

  // Second Escape closes the native dialog.
  await userEvent.keyboard('{Escape}');
  await expect.poll(() => nativeDialog.open).toBe(false);
});

it('closes cleanly and releases inert and scroll lock when the trigger or popover unmounts while open', async () => {
  const spacer = document.createElement('div');
  spacer.style.height = '2400px';
  document.body.append(spacer);
  try {
    function RemoveTriggerDemo() {
      const [showTrigger, setShowTrigger] = useState(true);
      const [showPopover, setShowPopover] = useState(true);
      return (
        <>
          {showPopover ? (
            <Popover
              defaultOpen
              title="Removable anchor"
              trigger={(props, ref) =>
                showTrigger ? <Button {...props} ref={ref}>Anchor</Button> : <span />
              }
            >
              <Button onClick={() => setShowTrigger(false)}>Drop trigger</Button>
              <Button onClick={() => setShowPopover(false)}>Unmount all</Button>
            </Popover>
          ) : null}
          <Button data-survivor>Survivor</Button>
        </>
      );
    }

    await render(<RemoveTriggerDemo />);
    await expect.poll(openDialog).not.toBeNull();
    const survivor = host.querySelector<HTMLButtonElement>('[data-survivor]')!;
    await expect.poll(() => survivor.closest('[inert]')).not.toBeNull();

    // Removing the trigger closes the popover and clears inert + scroll lock.
    const dropBtn = [...openDialog()!.querySelectorAll('button')].find((b) => b.textContent === 'Drop trigger')!;
    await userEvent.click(dropBtn);
    await expect.poll(openDialog).toBeNull();
    await expect.poll(() => survivor.closest('[inert]')).toBeNull();
    expect(getComputedStyle(document.documentElement).overflow).not.toBe('hidden');

    // Unmounting the whole Popover while open also cleans up inert + scroll lock.
    root.render(
      <Canopy brand={BRANDS.tickoff!} theme="light" style={{ padding: 32 }}>
        <RemoveTriggerDemo key="unmount" />
      </Canopy>,
    );
    await expect.poll(openDialog).not.toBeNull();
    const unmountBtn = [...openDialog()!.querySelectorAll('button')].find((b) => b.textContent === 'Unmount all')!;
    await userEvent.click(unmountBtn);
    await expect.poll(openDialog).toBeNull();
    await expect.poll(() => host.querySelector('[inert]')).toBeNull();
    expect(getComputedStyle(document.documentElement).overflow).not.toBe('hidden');
  } finally {
    spacer.remove();
  }
});

it('supports nonmodal PopoverSurface for combobox listboxes: keeps input focus, matches trigger width, closes on scroll and outside press', async () => {
  const outsideClick = vi.fn();
  const picked = vi.fn();

  function ComboboxDemo() {
    const inputRef = useRef<HTMLInputElement>(null);
    const state = useOverlayTriggerState({});
    return (
      <div data-scroll style={{ overflow: 'auto', height: 140, padding: 16 }}>
        <input
          ref={inputRef}
          aria-label="Fruit"
          role="combobox"
          aria-expanded={state.isOpen}
          style={{ width: 220 }}
          onFocus={() => state.open()}
          onClick={() => state.open()}
          onKeyDown={(e) => {
            if (e.key === 'Escape') state.close();
          }}
        />
        <PopoverSurface
          triggerRef={inputRef}
          state={state}
          modal={false}
          matchTriggerWidth
          role="listbox"
          aria-label="Fruits"
        >
          <div role="option" aria-selected="false" onMouseDown={(e) => e.preventDefault()} onClick={() => { picked('Apple'); state.close(); }}>
            Apple
          </div>
          <div role="option" aria-selected="false" onMouseDown={(e) => e.preventDefault()} onClick={() => { picked('Pear'); state.close(); }}>
            Pear
          </div>
        </PopoverSurface>
        <div style={{ height: 320 }} />
      </div>
    );
  }

  // Let any preceding viewport resize settle for React Aria's 500ms scroll guard.
  await pause(550);
  await render(
    <>
      <ComboboxDemo />
      <Button onClick={outsideClick}>Outside control</Button>
    </>,
  );

  const input = host.querySelector('input')!;
  const outsideBtn = host.querySelector('button')!;
  await userEvent.click(input);
  await expect.poll(() => document.querySelector<HTMLElement>('[role="listbox"]')).not.toBeNull();

  const listbox = document.querySelector<HTMLElement>('[role="listbox"]')!;
  // Focus stays on the input, not inside the listbox.
  expect(document.activeElement).toBe(input);
  // Width matches trigger width.
  expect(listbox.getBoundingClientRect().width).toBeGreaterThanOrEqual(input.getBoundingClientRect().width - 1);
  // Outside page is NOT inert.
  expect(outsideBtn.closest('[inert]')).toBeNull();

  // Clicking the input again does not close the listbox.
  await userEvent.click(input);
  expect(document.querySelector('[role="listbox"]')).not.toBeNull();

  // Clicking an option selects it and closes.
  await userEvent.click(listbox.querySelector('[role="option"]')!);
  expect(picked).toHaveBeenCalledWith('Apple');
  await expect.poll(() => document.querySelector('[role="listbox"]')).toBeNull();

  // Reopen, then click outside: listbox closes AND outside button still fires (nonmodal).
  await userEvent.click(input);
  await expect.poll(() => document.querySelector('[role="listbox"]')).not.toBeNull();
  await userEvent.click(outsideBtn);
  expect(outsideClick).toHaveBeenCalledOnce();
  await expect.poll(() => document.querySelector('[role="listbox"]')).toBeNull();

  // Reopen, then scroll ancestor container: nonmodal listbox closes on scroll.
  await userEvent.click(input);
  await expect.poll(() => document.querySelector('[role="listbox"]')).not.toBeNull();
  host.querySelector('[data-scroll]')!.scrollTop = 80;
  await expect.poll(() => document.querySelector('[role="listbox"]')).toBeNull();
});

it('supports modal PopoverSurface for date calendars that manage their own initial focus', async () => {
  function CalendarGrid({ onClose }: { onClose: () => void }) {
    const selectedDayRef = useRef<HTMLButtonElement>(null);
    useEffect(() => {
      selectedDayRef.current?.focus();
    }, []);
    return (
      <div role="grid" aria-label="May 2026" style={{ padding: 12, display: 'flex', gap: 8 }}>
        <Button onClick={onClose}>14</Button>
        <Button ref={selectedDayRef} variant="primary" onClick={onClose}>15</Button>
        <Button onClick={onClose}>16</Button>
      </div>
    );
  }

  function DatePickerDemo() {
    const triggerRef = useRef<HTMLButtonElement>(null);
    const state = useOverlayTriggerState({});
    return (
      <>
        <Button ref={triggerRef} onClick={() => state.toggle()}>Pick date</Button>
        <PopoverSurface
          triggerRef={triggerRef}
          state={state}
          modal
          role="dialog"
          aria-label="Choose date"
        >
          <CalendarGrid onClose={state.close} />
        </PopoverSurface>
      </>
    );
  }

  await render(<DatePickerDemo />);
  const trigger = host.querySelector('button')!;
  await userEvent.click(trigger);
  await expect.poll(openDialog).not.toBeNull();

  const panel = openDialog()!;
  const day15 = [...panel.querySelectorAll('button')].find((b) => b.textContent === '15')!;
  // Calendar's chosen date keeps initial focus (PopoverSurface does not steal it).
  await expect.poll(() => document.activeElement).toBe(day15);

  // Tab stays contained inside the calendar surface.
  await userEvent.tab();
  expect(panel.contains(document.activeElement)).toBe(true);
  await userEvent.tab();
  expect(panel.contains(document.activeElement)).toBe(true);

  // Escape closes the calendar and restores focus to the date trigger.
  await userEvent.keyboard('{Escape}');
  await expect.poll(openDialog).toBeNull();
  await expect.poll(() => document.activeElement).toBe(trigger);
});

it('syncs live theme, brand, density, and custom tokens into an open portal and uses --cn-layer-float', async () => {
  await render(
    <Popover
      defaultOpen
      title="Live tokens"
      trigger={(props, ref) => <Button {...props} ref={ref}>Open</Button>}
    >
      <Button>Inside action</Button>
    </Popover>,
  );
  await expect.poll(openDialog).not.toBeNull();
  const panel = openDialog()!;
  const provider = host.querySelector<HTMLElement>('.cn-root')!;

  expect(getComputedStyle(panel).zIndex).toBe('30');

  provider.dataset.theme = 'dark';
  provider.dataset.density = 'compact';
  provider.style.setProperty('--cn-accent', '#7A2E8E');
  provider.style.setProperty('--cn-example-override', '1');

  await expect.poll(() => getComputedStyle(panel).color).toBe('rgb(238, 236, 231)');
  await expect.poll(() => getComputedStyle(panel).getPropertyValue('--cn-accent').trim()).toBe('#7A2E8E');
  await expect.poll(() => getComputedStyle(panel).getPropertyValue('--cn-density-control-h').trim()).toBe('32px');
  await expect.poll(() => getComputedStyle(panel).getPropertyValue('--cn-example-override').trim()).toBe('1');

  provider.style.removeProperty('--cn-example-override');
  await expect.poll(() => getComputedStyle(panel).getPropertyValue('--cn-example-override')).toBe('');
});

for (const theme of ['light', 'dark'] as const) {
  for (const [brandKey, brand] of Object.entries(BRANDS)) {
    it(`keeps open popover visible, themed, phone-usable and axe clean: ${brandKey} ${theme}`, async () => {
      for (const width of [1200, 390]) {
        await page.viewport(width, 800);
        root.render(
          <Canopy key={width} brand={brand} theme={theme} style={{ padding: 16 }}>
            <main>
              <h1>Popover</h1>
              <div data-scroll style={{ overflow: 'auto', height: 100, padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <Popover
                    key={width}
                    defaultOpen
                    placement="right"
                    title="Filter options"
                    trigger={(props, ref) => (
                      <Button {...props} ref={ref} style={{ minHeight: 44, minWidth: 44 }}>
                        Filters
                      </Button>
                    )}
                  >
                    <p className="cn-small cn-soft">Adjust what appears in this view.</p>
                    <TextField label="Search" placeholder="Filter by title" />
                    <Button variant="primary">Apply filters</Button>
                  </Popover>
                </div>
                <div style={{ height: 300 }} />
              </div>
            </main>
          </Canopy>,
        );
        await expect.poll(openDialog).not.toBeNull();
        await pause(80);

        const panel = openDialog()!;
        const box = panel.getBoundingClientRect();
        expect(box.left).toBeGreaterThanOrEqual(0);
        expect(box.right).toBeLessThanOrEqual(width);
        expect(box.top).toBeGreaterThanOrEqual(0);
        expect(box.bottom).toBeLessThanOrEqual(800);
        expect(panel.closest('[data-scroll]')).toBeNull();
        expect(getComputedStyle(panel).getPropertyValue('--cn-accent').trim()).toBe(brand.accent);
        expect(getComputedStyle(panel).color).toBe(theme === 'dark' ? 'rgb(238, 236, 231)' : 'rgb(25, 24, 22)');
        expect(getComputedStyle(panel).zIndex).toBe('30');

        const result = await axe.run(document.body, { rules: { region: { enabled: false } } });
        expect(result.violations).toEqual([]);

        if (width === 390) {
          expect(host.querySelector('button')!.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
          // Close button inside popover has >= 44px touch hit area via ::after on phone width.
          const closeBtn = panel.querySelector<HTMLButtonElement>('.cn-icon-btn')!;
          expect(parseFloat(getComputedStyle(closeBtn, '::after').height)).toBeGreaterThanOrEqual(44);
          expect(parseFloat(getComputedStyle(closeBtn, '::after').width)).toBeGreaterThanOrEqual(44);
        }
      }
    });
  }
}
