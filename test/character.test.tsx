// @vitest-environment happy-dom
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Canopy, CountTile, HoldButton, LeadTile, TriSwitch, UndoCard } from '../src/index.js';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.useFakeTimers();
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});

const render = (node: React.ReactNode) => act(() => root.render(node));
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const fire = (el: Element, type: string, init: Record<string, unknown> = {}) =>
  act(() => {
    const Ctor = type.startsWith('pointer') && 'PointerEvent' in globalThis ? PointerEvent : type.startsWith('key') ? KeyboardEvent : Event;
    el.dispatchEvent(new (Ctor as typeof Event)(type, { bubbles: true, cancelable: true, ...init } as EventInit));
  });
const brand = { name: 'Test', accent: '#1A7F53' };

describe('HoldButton', () => {
  it('confirms only after a full hold', () => {
    const onConfirm = vi.fn();
    render(<HoldButton question="Delete this project?" onConfirm={onConfirm}>Delete project</HoldButton>);
    const btn = host.querySelector('button')!;
    fire(btn, 'pointerdown', { pointerId: 1 });
    wait(600);
    fire(btn, 'pointerup', { pointerId: 1 });
    wait(2000);
    expect(onConfirm).not.toHaveBeenCalled();
    fire(btn, 'pointerdown', { pointerId: 1 });
    wait(1200);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('a click alone does nothing and the button says how to use it', () => {
    const onConfirm = vi.fn();
    render(<HoldButton question="Delete this project?" onConfirm={onConfirm}>Delete project</HoldButton>);
    const btn = host.querySelector('button')!;
    act(() => btn.click());
    wait(3000);
    expect(onConfirm).not.toHaveBeenCalled();
    const hint = document.getElementById(btn.getAttribute('aria-describedby')!);
    expect(hint?.textContent).toMatch(/hold/i);
  });

  it('can be held with Space or Enter, and letting go cancels', () => {
    const onConfirm = vi.fn();
    render(<HoldButton question="Delete this project?" onConfirm={onConfirm}>Delete project</HoldButton>);
    const btn = host.querySelector('button')!;
    fire(btn, 'keydown', { key: ' ' });
    wait(500);
    fire(btn, 'keyup', { key: ' ' });
    wait(2000);
    expect(onConfirm).not.toHaveBeenCalled();
    fire(btn, 'keydown', { key: 'Enter' });
    wait(1200);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('falls back to an "Are you sure?" dialog when asked', () => {
    const onConfirm = vi.fn();
    render(<HoldButton confirm="dialog" question="Delete this project?" onConfirm={onConfirm}>Delete project</HoldButton>);
    const btn = host.querySelector('button')!;
    act(() => btn.click());
    const dialog = host.querySelector('[role="alertdialog"]')!;
    expect(dialog.textContent).toContain('Delete this project?');
    const yes = [...dialog.querySelectorAll('button')].find((b) => b.textContent === 'Delete project')!;
    act(() => yes.click());
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('uses the dialog everywhere when the person prefers it', () => {
    const onConfirm = vi.fn();
    render(
      <Canopy brand={brand} confirmStyle="dialog">
        <HoldButton question="Delete this project?" onConfirm={onConfirm}>Delete project</HoldButton>
      </Canopy>,
    );
    act(() => host.querySelector('button')!.click());
    expect(host.querySelector('[role="alertdialog"]')).not.toBeNull();
  });
});

describe('UndoCard', () => {
  it('runs out after its time', () => {
    const onDone = vi.fn();
    const onUndo = vi.fn();
    render(<UndoCard onUndo={onUndo} onDone={onDone}>Archived 3 projects</UndoCard>);
    expect(host.textContent).toContain('Archived 3 projects');
    wait(6900);
    expect(onDone).not.toHaveBeenCalled();
    wait(200);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onUndo).not.toHaveBeenCalled();
  });

  it('Undo calls back and stops the clock', () => {
    const onDone = vi.fn();
    const onUndo = vi.fn();
    render(<UndoCard onUndo={onUndo} onDone={onDone}>Archived 3 projects</UndoCard>);
    const undo = [...host.querySelectorAll('button')].find((b) => b.textContent?.includes('Undo'))!;
    act(() => undo.click());
    wait(10000);
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('pauses while pointed at', () => {
    const onDone = vi.fn();
    render(<UndoCard onUndo={() => {}} onDone={onDone} duration={5000}>Deleted</UndoCard>);
    const card = host.querySelector('.cn-undo')!;
    wait(3000);
    fire(card, 'pointerover');
    wait(10000);
    expect(onDone).not.toHaveBeenCalled();
    fire(card, 'pointerout');
    wait(1900);
    expect(onDone).not.toHaveBeenCalled();
    wait(200);
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});

describe('TriSwitch', () => {
  const options = [
    { value: 'off', label: 'Off' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'daily', label: 'Daily' },
  ] as const;

  it('is a radio group with three stops', () => {
    render(<TriSwitch label="Email digests" value="weekly" options={options} onChange={() => {}} />);
    const group = host.querySelector('[role="radiogroup"]')!;
    expect(group.getAttribute('aria-label')).toBe('Email digests');
    const radios = [...group.querySelectorAll('[role="radio"]')];
    expect(radios.map((r) => r.getAttribute('aria-label'))).toEqual(['Off', 'Weekly', 'Daily']);
    expect(radios.map((r) => r.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false']);
  });

  it('moves with clicks and arrow keys', () => {
    function Host() {
      const [v, setV] = useState<(typeof options)[number]['value']>('off');
      return <TriSwitch label="Email digests" value={v} options={options} onChange={setV} />;
    }
    render(<Host />);
    const radios = () => [...host.querySelectorAll('[role="radio"]')] as HTMLElement[];
    act(() => radios()[2]!.click());
    expect(radios()[2]!.getAttribute('aria-checked')).toBe('true');
    fire(radios()[2]!, 'keydown', { key: 'ArrowLeft' });
    expect(radios()[1]!.getAttribute('aria-checked')).toBe('true');
    fire(radios()[1]!, 'keydown', { key: 'ArrowLeft' });
    fire(radios()[0]!, 'keydown', { key: 'ArrowLeft' });
    expect(radios()[0]!.getAttribute('aria-checked')).toBe('true');
  });
});

describe('tiles', () => {
  it('LeadTile is decorative and CountTile reads its label', () => {
    render(
      <>
        <LeadTile color="#2B6CB0">W</LeadTile>
        <CountTile label="5 projects">5</CountTile>
      </>,
    );
    expect(host.querySelector('.cn-lead-tile')!.getAttribute('aria-hidden')).toBe('true');
    expect(host.querySelector('.cn-count-tile')!.textContent).toContain('5 projects');
  });
});
