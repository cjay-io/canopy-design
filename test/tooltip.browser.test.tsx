import '../styles/canopy.css';
import axe from 'axe-core';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { Button, Canopy, Dialog, Tooltip } from '../src/index.js';
import { BRANDS } from '../stories/brands.js';

let host: HTMLDivElement;
let root: Root;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const tip = () => document.querySelector<HTMLElement>('[role="tooltip"]');
beforeEach(async () => {
  await page.viewport(1200, 800);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => { root.unmount(); host.remove(); });
async function render(children: ReactNode) {
  root.render(<Canopy brand={BRANDS.tickoff!} theme="light" style={{ padding: 32 }}>{children}</Canopy>);
  await expect.poll(() => host.querySelector('button')).not.toBeNull();
}

it('focus describes an already named control; Escape preserves focus and caller handlers', async () => {
  const click = vi.fn();
  const focus = vi.fn();
  await render(<>
    <p id="save-instructions">Choose a destination first.</p>
    <p id="save-format">Files are saved as PDF.</p>
    <Tooltip aria-describedby="save-instructions save-format" content="Keeps a copy on this device." trigger={(props, ref) => <Button {...props} ref={ref} onClick={click} onFocus={(event) => { props.onFocus?.(event); focus(); }}>Save</Button>} />
  </>);
  const button = host.querySelector('button')!;
  expect(button.getAttribute('aria-describedby')).toBe('save-instructions save-format');
  await userEvent.tab();
  await expect.poll(() => tip()?.textContent).toBe('Keeps a copy on this device.');
  expect(button.textContent).toBe('Save');
  expect(button.getAttribute('aria-label')).toBeNull();
  expect(button.getAttribute('aria-describedby')).toBe(`save-instructions save-format ${tip()!.id}`);
  expect(button.matches(':focus-visible')).toBe(true);
  expect(getComputedStyle(button).outlineStyle).toBe('solid');
  expect(focus).toHaveBeenCalledOnce();
  await userEvent.keyboard('{Escape}');
  await expect.poll(tip).toBeNull();
  expect(button.getAttribute('aria-describedby')).toBe('save-instructions save-format');
  expect(document.activeElement).toBe(button);
  await userEvent.keyboard('{Enter}');
  expect(click).toHaveBeenCalledOnce();
});

it('waits on first hover, stays during close delay and pointer travel to help, and warms the next trigger', async () => {
  await render(<><Tooltip delay={800} closeDelay={500} content="First help" trigger={(props, ref) => <Button {...props} ref={ref}>First</Button>} /><Tooltip delay={800} closeDelay={500} content="Second help" trigger={(props, ref) => <Button {...props} ref={ref}>Second</Button>} /><span data-outside>Outside</span></>);
  const [first, second] = host.querySelectorAll('button');
  // Move the pointer off the triggers first: a cursor parked at top-left by an
  // earlier test file lands on First at mount, so hovering Outside afterward
  // fires hover-end and starts React Stately's 500ms closeDelay. Pause after
  // parking so both that closeDelay and the prior test's 500ms cooldown expire.
  await userEvent.hover(host.querySelector('[data-outside]')!);
  await pause(600);
  await userEvent.hover(first!);
  expect(tip()).toBeNull();
  await expect.poll(() => tip()?.textContent).toBe('First help');
  await userEvent.hover(host.querySelector('[data-outside]')!);
  await pause(40);
  expect(tip()?.textContent).toBe('First help');
  await userEvent.hover(tip()!);
  await pause(550);
  expect(tip()?.textContent).toBe('First help');
  await userEvent.hover(second!);
  await expect.poll(() => tip()?.textContent, { timeout: 150 }).toBe('Second help');
  expect(document.querySelectorAll('[role="tooltip"]')).toHaveLength(1);
  await userEvent.hover(host.querySelector('[data-outside]')!);
  await expect.poll(tip).toBeNull();
  await userEvent.hover(second!);
  await expect.poll(() => tip()?.textContent).toBe('Second help');
  await userEvent.click(second!);
  await expect.poll(tip).toBeNull();
});

it('dismisses hovered help with Escape while another control keeps focus', async () => {
  const handleEscape = vi.fn((event: React.KeyboardEvent<HTMLInputElement>) => event.preventDefault());
  await render(<>
    <input aria-label="Search" onKeyDown={(event) => {
      if (event.key === 'Escape' && event.currentTarget.value) {
        handleEscape(event);
        event.currentTarget.value = '';
      }
    }} defaultValue="Draft" />
    <Tooltip delay={0} content="Help for details" trigger={(props, ref) => <Button {...props} ref={ref}>Details</Button>} />
  </>);
  const input = host.querySelector('input')!;
  const button = host.querySelector('button')!;
  await userEvent.tab();
  await userEvent.hover(input);
  await userEvent.hover(button);
  await expect.poll(() => tip()?.textContent).toBe('Help for details');
  expect(document.activeElement).toBe(input);
  await userEvent.keyboard('{Escape}');
  expect(handleEscape).toHaveBeenCalledOnce();
  expect(tip()).not.toBeNull();
  await userEvent.keyboard('{Escape}');
  await expect.poll(tip).toBeNull();
  expect(document.activeElement).toBe(input);
  expect(button.matches(':hover')).toBe(true);
});

it('honors controlled and default open, suppresses empty/disabled help, and supports native links', async () => {
  function Controlled() {
    const [open, setOpen] = useState(true);
    return <Tooltip open={open} onOpenChange={setOpen} content="Controlled help" trigger={(props, ref) => <Button {...props} ref={ref}>Controlled</Button>} />;
  }
  await render(<Controlled />);
  await expect.poll(() => tip()?.textContent).toBe('Controlled help');
  await userEvent.tab();
  await userEvent.keyboard('{Escape}');
  await expect.poll(tip).toBeNull();
  root.render(<Canopy brand={BRANDS.tickoff!}><Tooltip defaultOpen content="Default help" trigger={(props, ref) => <Button {...props} ref={ref}>Default</Button>} /></Canopy>);
  await expect.poll(() => tip()?.textContent).toBe('Default help');
  root.render(<Canopy brand={BRANDS.tickoff!}><Tooltip defaultOpen disabled content="Disabled help" trigger={(props, ref) => <Button {...props} ref={ref}>Disabled help</Button>} /><Tooltip defaultOpen content="  " trigger={(props, ref) => <Button {...props} ref={ref}>Empty</Button>} /><Tooltip<HTMLAnchorElement> content="Link help" trigger={(props, ref) => <a {...props} ref={ref} href="#destination">Destination</a>} /></Canopy>);
  await expect.poll(tip).toBeNull();
  const link = host.querySelector('a')!;
  link.focus();
  await expect.poll(() => tip()?.textContent).toBe('Link help');
  expect(link.getAttribute('href')).toBe('#destination');
});

it('lets an unrelated menu handle Escape while controlled help is open', async () => {
  const onOpenChange = vi.fn();
  function Menu() {
    const [open, setOpen] = useState(true);
    return open ? <div role="menu" aria-label="Actions" onKeyDown={(event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }}><button role="menuitem">Archive</button></div> : null;
  }
  await render(<>
    <Tooltip open onOpenChange={onOpenChange} content="Controlled help" trigger={(props, ref) => <Button {...props} ref={ref}>Details</Button>} />
    <Menu />
  </>);
  await expect.poll(() => tip()?.textContent).toBe('Controlled help');
  host.querySelector<HTMLButtonElement>('[role="menuitem"]')!.focus();
  await userEvent.keyboard('{Escape}');
  await expect.poll(() => host.querySelector('[role="menu"]')).toBeNull();
  expect(onOpenChange).not.toHaveBeenCalled();
});

it('updates the theme of an open portal and uses the shared float layer', async () => {
  await render(<Tooltip defaultOpen content="Live theme" trigger={(props, ref) => <Button {...props} ref={ref} style={{ minHeight: 44, minWidth: 44 }}>Details</Button>} />);
  await expect.poll(tip).not.toBeNull();
  const provider = host.querySelector<HTMLElement>('.cn-root')!;
  provider.dataset.theme = 'dark';
  provider.style.setProperty('--cn-accent', '#7A2E8E');
  provider.style.setProperty('--cn-example-override', '1');
  await expect.poll(() => getComputedStyle(tip()!).color).toBe('rgb(238, 236, 231)');
  await expect.poll(() => getComputedStyle(tip()!).getPropertyValue('--cn-accent').trim()).toBe('#7A2E8E');
  expect(getComputedStyle(tip()!).zIndex).toBe('30');
  await expect.poll(() => getComputedStyle(tip()!).getPropertyValue('--cn-example-override').trim()).toBe('1');
  provider.style.removeProperty('--cn-example-override');
  await expect.poll(() => getComputedStyle(tip()!).getPropertyValue('--cn-example-override')).toBe('');
});

it('does not swallow Escape for disabled or empty help requested open', async () => {
  await render(<><Tooltip defaultOpen disabled content="Hidden" trigger={(props, ref) => <Button {...props} ref={ref}>Disabled help</Button>} /><Tooltip open content="" trigger={(props, ref) => <Button {...props} ref={ref}>Empty help</Button>} /></>);
  await userEvent.tab();
  const escape = vi.fn();
  window.addEventListener('keydown', escape);
  try {
    await userEvent.keyboard('{Escape}');
    expect(escape).toHaveBeenCalledOnce();
    expect(tip()).toBeNull();
  } finally {
    window.removeEventListener('keydown', escape);
  }
});

it('keeps help visible and hoverable inside a native modal dialog', async () => {
  await render(<Dialog title="Example dialog" onClose={() => {}}><Tooltip content="Help inside the modal." trigger={(props, ref) => <Button {...props} ref={ref}>Details</Button>} /></Dialog>);
  await expect.poll(() => host.querySelector('dialog')!.open).toBe(true);
  await pause(260);
  await userEvent.tab();
  await expect.poll(() => tip()?.getBoundingClientRect().width).toBeGreaterThan(0);
  const popup = tip()!;
  const box = popup.getBoundingClientRect();
  expect(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)).toBe(popup);
  await userEvent.hover(popup);
  await pause(550);
  expect(tip()).toBe(popup);
  await userEvent.keyboard('{Escape}');
  await expect.poll(tip).toBeNull();
  expect(host.querySelector('dialog')!.open).toBe(true);
  await userEvent.keyboard('{Escape}');
  await expect.poll(() => host.querySelector('dialog')!.open).toBe(false);
});

it('lets Escape close the top modal without dismissing help in the lower modal', async () => {
  await render(<>
    <dialog><button autoFocus>Lower action</button><Tooltip defaultOpen content="Lower help" trigger={(props, ref) => <Button {...props} ref={ref}>Details</Button>} /></dialog>
    <dialog><button autoFocus>Upper action</button></dialog>
  </>);
  const [lower, upper] = host.querySelectorAll('dialog');
  lower!.showModal();
  await expect.poll(() => tip()?.textContent).toBe('Lower help');
  upper!.showModal();
  await userEvent.keyboard('{Escape}');
  await expect.poll(() => upper!.open).toBe(false);
  expect(lower!.open).toBe(true);
  expect(tip()?.textContent).toBe('Lower help');
  await userEvent.keyboard('{Escape}');
  await expect.poll(tip).toBeNull();
  expect(lower!.open).toBe(true);
});

it('mounts default-open help inside a modal on a scrolled page, themed and placed by the viewport', async () => {
  const spacer = document.createElement('div');
  spacer.style.height = '3000px';
  document.body.append(spacer);
  try {
    window.scrollTo(0, 1200);
    // Let this scroll settle before mounting. Opening the modal then scrolls the
    // page again as it takes focus, which must not close help inside it.
    await pause(100);
    await render(<Dialog title="Example dialog" onClose={() => {}}><div style={{ '--cn-accent': '#7A2E8E' } as CSSProperties}><Tooltip defaultOpen placement="bottom" content="Help inside the modal." trigger={(props, ref) => <Button {...props} ref={ref}>Details</Button>} /></div></Dialog>);
    const dialog = host.querySelector('dialog')!;
    await expect.poll(() => dialog.open).toBe(true);
    await expect.poll(() => tip()?.getBoundingClientRect().width).toBeGreaterThan(0);
    const popup = tip()!;
    expect(dialog.contains(popup)).toBe(true);
    expect(getComputedStyle(popup).getPropertyValue('--cn-accent').trim()).toBe('#7A2E8E');
    await pause(300);
    const details = [...dialog.querySelectorAll('button')].find((button) => button.textContent === 'Details')!;
    const anchor = details.getBoundingClientRect();
    await expect.poll(() => Math.abs(tip()!.getBoundingClientRect().top - anchor.bottom)).toBeLessThan(24);
    expect(document.elementFromPoint(tip()!.getBoundingClientRect().left + 4, tip()!.getBoundingClientRect().top + 4)).toBe(tip());
  } finally {
    spacer.remove();
    window.scrollTo(0, 0);
  }
});

for (const theme of ['light', 'dark'] as const) for (const [brandKey, brand] of Object.entries(BRANDS)) {
  it(`keeps open help visible, themed and axe clean: ${brandKey} ${theme} at desktop and phone widths`, async () => {
    for (const width of [1200, 390]) {
      await page.viewport(width, 800);
      // React Aria intentionally ignores close-on-scroll for 500ms after resize.
      await pause(550);
      root.render(<Canopy key={width} brand={brand} theme={theme} style={{ padding: 16 }}><main><h1>Tooltip</h1><div data-scroll style={{ overflow: 'auto', height: 100, padding: 16 }}><div style={{ display: 'flex', justifyContent: 'flex-end' }}><Tooltip key={width} defaultOpen placement="right" content="A longer description that wraps within the viewport, even when the control is near its edge." trigger={(props, ref) => <Button {...props} ref={ref} style={{ minHeight: 44, minWidth: 44 }}>Details</Button>} /></div><div style={{ height: 300 }} /></div></main></Canopy>);
      await expect.poll(tip).not.toBeNull();
      await pause(80);
      const popup = tip()!;
      const box = popup.getBoundingClientRect();
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(width);
      expect(box.top).toBeGreaterThanOrEqual(0);
      expect(box.bottom).toBeLessThanOrEqual(800);
      expect(popup.closest('[data-scroll]')).toBeNull();
      expect(getComputedStyle(popup).getPropertyValue('--cn-accent').trim()).toBe(brand.accent);
      expect(getComputedStyle(popup).color).toBe(theme === 'dark' ? 'rgb(238, 236, 231)' : 'rgb(25, 24, 22)');
      const result = await axe.run(document.body, { rules: { region: { enabled: false } } });
      expect(result.violations).toEqual([]);
      if (width === 390) expect(host.querySelector('button')!.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
      // Scroll dismissal prevents a tooltip floating away from its anchor.
      host.querySelector('[data-scroll]')!.scrollTop = 80;
      await expect.poll(tip).toBeNull();
    }
  });
}
