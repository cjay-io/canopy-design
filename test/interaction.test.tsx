// @vitest-environment happy-dom
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Disclosure, SidePanel } from '../src/index.js';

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
