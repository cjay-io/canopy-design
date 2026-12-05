// @vitest-environment happy-dom
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BottomSheet, Disclosure, NavItem, NavList, SidePanel, Sidebar, StickyActionBar, Tabs } from '../src/index.js';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const render = (node: React.ReactNode) => act(() => root.render(node));
const click = (el: Element | null) => act(() => (el as HTMLElement).click());
const escape = (from: Element = document.body) =>
  act(() => {
    from.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  });

describe('Disclosure', () => {
  it('opens and closes on its own when uncontrolled', () => {
    render(<Disclosure title="Facts">inside</Disclosure>);
    const toggle = host.querySelector('button')!;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(host.textContent).toContain('inside');
    click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(host.textContent).not.toContain('inside');
  });

  it('keeps one row open at a time as an accordion', () => {
    function Accordion() {
      const [open, setOpen] = useState<string | null>('a');
      return (
        <>
          {['a', 'b'].map((k) => (
            <Disclosure key={k} title={k} open={open === k} onOpenChange={(o) => setOpen(o ? k : null)}>
              body {k}
            </Disclosure>
          ))}
        </>
      );
    }
    render(<Accordion />);
    const [a, b] = host.querySelectorAll('.cn-disclosure-toggle');
    expect(a!.getAttribute('aria-expanded')).toBe('true');
    click(b!);
    expect(a!.getAttribute('aria-expanded')).toBe('false');
    expect(b!.getAttribute('aria-expanded')).toBe('true');
    expect(host.textContent).toContain('body b');
    expect(host.textContent).not.toContain('body a');
  });
});

describe('SidePanel', () => {
  function Panel({ startOpen = false }: { startOpen?: boolean }) {
    const [open, setOpen] = useState(startOpen);
    return (
      <>
        <input aria-label="Elsewhere" />
        <SidePanel open={open} onOpenChange={setOpen} title="Helper" tabLabel="Chat">
          <input aria-label="Inside" />
        </SidePanel>
      </>
    );
  }

  it('moves focus into the panel on open and back to the tab on close', () => {
    render(<Panel />);
    click(host.querySelector('.cn-sidepanel-tab'));
    const panel = host.querySelector('.cn-sidepanel')!;
    expect(document.activeElement).toBe(panel);
    click(host.querySelector('[aria-label="Close Helper"]'));
    expect(host.querySelector('.cn-sidepanel')).toBeNull();
    expect(document.activeElement).toBe(host.querySelector('.cn-sidepanel-tab'));
  });

  it('leaves focus alone when the page starts with it open', () => {
    render(<Panel startOpen />);
    expect(document.activeElement).toBe(document.body);
  });

  it('closes on Escape from inside the panel or from the page body', () => {
    render(<Panel startOpen />);
    escape();
    expect(host.querySelector('.cn-sidepanel')).toBeNull();
    click(host.querySelector('.cn-sidepanel-tab'));
    const inside = host.querySelector<HTMLInputElement>('[aria-label="Inside"]')!;
    act(() => inside.focus());
    escape(inside);
    expect(host.querySelector('.cn-sidepanel')).toBeNull();
  });

  it('ignores Escape from a field elsewhere on the page', () => {
    render(<Panel startOpen />);
    const elsewhere = host.querySelector<HTMLInputElement>('[aria-label="Elsewhere"]')!;
    act(() => elsewhere.focus());
    escape(elsewhere);
    expect(host.querySelector('.cn-sidepanel')).not.toBeNull();
  });
});

describe('BottomSheet', () => {
  function Sheet({ onClose }: { onClose: () => void }) {
    return (
      <BottomSheet open onClose={onClose} title="Add a job" footer={<button type="button">Add</button>}>
        <p>Paste the posting.</p>
      </BottomSheet>
    );
  }
  const pointer = (el: Element, type: string, y: number) =>
    act(() => {
      el.dispatchEvent(new PointerEvent(type, { clientY: y, bubbles: true, pointerId: 1 }));
    });

  it('shows its title, body and footer, and closes from Close', () => {
    let closed = 0;
    render(<Sheet onClose={() => closed++} />);
    const sheet = host.querySelector('dialog.cn-sheet')!;
    expect(sheet.querySelector('h2')!.textContent).toBe('Add a job');
    expect(sheet.querySelector('.cn-sheet-foot')!.textContent).toBe('Add');
    click(sheet.querySelector('button[aria-label="Close"]'));
    expect(closed).toBe(1);
  });

  it('closes on a tap on the veil but not inside', () => {
    let closed = 0;
    render(<Sheet onClose={() => closed++} />);
    click(host.querySelector('.cn-sheet-content p'));
    expect(closed).toBe(0);
    const dialog = host.querySelector('dialog.cn-sheet')!;
    pointer(dialog, 'pointerdown', 0);
    click(dialog);
    expect(closed).toBe(1);
  });

  it('ignores a click on the veil when the press began inside the sheet', () => {
    let closed = 0;
    render(<Sheet onClose={() => closed++} />);
    pointer(host.querySelector('.cn-sheet-content p')!, 'pointerdown', 0);
    click(host.querySelector('dialog.cn-sheet'));
    expect(closed).toBe(0);
  });

  it('closes when dragged down by its handle, and springs back from a short drag', () => {
    let closed = 0;
    render(<Sheet onClose={() => closed++} />);
    const grab = host.querySelector('.cn-sheet-grab')!;
    pointer(grab, 'pointerdown', 100);
    pointer(grab, 'pointermove', 130);
    pointer(grab, 'pointerup', 130);
    expect(closed).toBe(0);
    pointer(grab, 'pointerdown', 100);
    pointer(grab, 'pointermove', 260);
    pointer(grab, 'pointerup', 260);
    expect(closed).toBe(1);
  });
  it('does not start a drag from the Close button, so its click still lands', () => {
    let closed = 0;
    render(<Sheet onClose={() => closed++} />);
    const close = host.querySelector('.cn-sheet-head button[aria-label="Close"]')!;
    pointer(close, 'pointerdown', 100);
    pointer(close, 'pointermove', 260);
    pointer(close, 'pointerup', 260);
    expect(closed).toBe(0);
    expect((host.querySelector('.cn-sheet-body') as HTMLElement).style.transform).toBe('');
  });
});

describe('StickyActionBar', () => {
  it('is a labelled region holding its buttons', () => {
    render(
      <StickyActionBar label="Send this resume">
        <button type="button">Download</button>
      </StickyActionBar>,
    );
    const bar = host.querySelector('section.cn-actionbar')!;
    expect(bar.getAttribute('aria-label')).toBe('Send this resume');
    expect(bar.textContent).toBe('Download');
  });
});

describe('Sidebar on a phone', () => {
  const menu = () => {
    render(
      <>
        <Sidebar collapsible>
          <NavList>
            <NavItem href="#/jobs">Jobs</NavItem>
          </NavList>
          <button type="button" className="cn-nav-item">
            Sign out
          </button>
        </Sidebar>
        <p id="page">Page</p>
      </>,
    );
    const nav = host.querySelector('nav')!;
    const toggle = host.querySelector('.cn-nav-toggle')!;
    click(toggle);
    expect(nav.getAttribute('data-open')).toBe('true');
    return { nav, toggle };
  };
  const pointerDown = (el: Element) => act(() => void el.dispatchEvent(new Event('pointerdown', { bubbles: true })));

  it('closes on Escape and gives focus back to the menu button', () => {
    const { nav, toggle } = menu();
    escape(host.querySelector('.cn-nav-item')!);
    expect(nav.getAttribute('data-open')).toBe('false');
    expect(document.activeElement).toBe(toggle);
  });

  it('closes on a tap outside it but not on a tap inside', () => {
    const { nav } = menu();
    pointerDown(host.querySelector('.cn-nav-body')!);
    expect(nav.getAttribute('data-open')).toBe('true');
    pointerDown(host.querySelector('#page')!);
    expect(nav.getAttribute('data-open')).toBe('false');
  });

  it('closes when an item is chosen, link or button', () => {
    const { nav, toggle } = menu();
    click(host.querySelector('button.cn-nav-item'));
    expect(nav.getAttribute('data-open')).toBe('false');
    click(toggle);
    click(host.querySelector('a.cn-nav-item'));
    expect(nav.getAttribute('data-open')).toBe('false');
  });
});

describe('Touch targets', () => {
  const css = readFileSync(join(process.cwd(), 'styles/canopy.css'), 'utf8');
  const block = css.match(/\/\* Touch targets[\s\S]*?\n\}\n/)?.[0] ?? '';

  it('has a phone and touch block that gives every compact control a 44px hit area', () => {
    expect(block).toMatch(/@media \(max-width: 720px\), \(pointer: coarse\)/);
    for (const sel of ['.cn-btn', '.cn-btn-sm', '.cn-hold', '.cn-icon-btn', '.cn-chip', '.cn-seg > button', '.cn-check input', '.cn-switch input', '.cn-tab', '.cn-nav-item']) {
      expect(block, sel).toContain(sel);
    }
    expect(block).toContain('var(--cn-touch-target)');
  });

  it('draws the buttons in a sticky action bar 44px tall there', () => {
    expect(block).toContain('.cn-actionbar .cn-btn { min-height: var(--cn-touch-target); }');
  });
});

describe('Tabs on a narrow screen', () => {
  // happy-dom has no layout: give the list and each 100px tab a place, as a 250px-wide phone would.
  function layOut() {
    const list = host.querySelector<HTMLElement>('[role=tablist]')!;
    Object.defineProperty(list, 'clientWidth', { configurable: true, value: 250 });
    Object.defineProperty(list, 'scrollWidth', { configurable: true, value: 500 });
    list.getBoundingClientRect = () => ({ left: 0, right: 250 }) as DOMRect;
    host.querySelectorAll<HTMLElement>('[role=tab]').forEach((tab, i) => {
      tab.getBoundingClientRect = () => ({ left: i * 100 - list.scrollLeft, right: i * 100 + 100 - list.scrollLeft }) as DOMRect;
      Object.defineProperty(tab, 'offsetWidth', { configurable: true, value: 100 });
    });
    return list;
  }
  const tabs = ['a', 'b', 'c', 'd', 'e'].map((v) => ({ value: v, label: v.toUpperCase(), content: v }));

  it('scrolls the chosen tab into the list, and back', () => {
    const show = (value: string) => act(() => root.render(<Tabs label="Settings" value={value} onChange={() => {}} tabs={tabs} />));
    show('a');
    const list = layOut();
    show('e');
    // Tab e spans 400 to 500: the list scrolls just far enough to show its right edge.
    expect(list.scrollLeft).toBe(250);
    show('b');
    expect(list.scrollLeft).toBe(100);
    show('c');
    // Already in sight: left alone.
    expect(list.scrollLeft).toBe(100);
  });

  it('takes any tab value, quotes and backslashes included', () => {
    const odd = [{ value: 'say "hi"', label: 'Quote', content: 'q' }, { value: 'a\\b', label: 'Slash', content: 's' }];
    expect(() => act(() => root.render(<Tabs label="Odd" value={'say "hi"'} onChange={() => {}} tabs={odd} />))).not.toThrow();
    expect(host.querySelector('[aria-selected=true]')?.textContent).toBe('Quote');
  });
});
