import '../styles/canopy.css';
import axe from 'axe-core';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { useState, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import {
  Canopy,
  ChatComposer,
  ChatMessage,
  ChatPanel,
  SidePanel,
  SuggestedPrompts,
  ToolCallCard,
  EmptyState,
  type DictationAdapter,
  type DictationHandlers,
} from '../src/index.js';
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

function render(children: ReactNode, theme: 'light' | 'dark' = 'light', brand = BRANDS.tickoff!) {
  flushSync(() => {
    root.render(
      <Canopy brand={brand} theme={theme} style={{ padding: 'var(--cn-space-6)' }}>
        <main>{children}</main>
      </Canopy>,
    );
  });
}

const tick = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
const scroller = () => host.querySelector<HTMLElement>('.cn-chat-scroll')!;
const announcer = () => host.querySelector<HTMLElement>('.cn-chat > [role="status"]')!;
const atBottom = (el: HTMLElement) => el.scrollHeight - el.scrollTop - el.clientHeight <= 1;
const dictationStatus = () => host.querySelector('.cn-chat-dictation [role="status"]')?.textContent ?? '';
const para = (n: number) => Array.from({ length: n }, (_, i) => `Line ${i + 1} of a long reply that keeps going.`).join(' ');

function Streamed({ words, streaming }: { words: number; streaming: boolean }) {
  return (
    <div style={{ height: 300 }}>
      <ChatPanel label="Conversation" working={streaming}>
        <ChatMessage from="person" author="You">
          Tell me everything.
        </ChatMessage>
        <ChatMessage from="assistant" author="Assistant" streaming={streaming}>
          {para(words)}
        </ChatMessage>
      </ChatPanel>
    </div>
  );
}

describe('scroll stays pinned while streaming unless scrolled up', () => {
  it('follows new words at the bottom, stays put once scrolled up, and Jump to latest comes back', async () => {
    render(<Streamed words={5} streaming />);
    await tick();
    for (let n = 40; n <= 240; n += 40) {
      render(<Streamed words={n} streaming />);
      await tick();
      expect(atBottom(scroller()), `pinned at ${n}`).toBe(true);
    }
    expect(scroller().scrollHeight).toBeGreaterThan(scroller().clientHeight * 2);
    expect(host.querySelector('.cn-chat-jump')).toBeNull();

    // The person scrolls up to read.
    scroller().scrollTop = 0;
    scroller().dispatchEvent(new Event('scroll'));
    await tick();
    render(<Streamed words={300} streaming />);
    await tick();
    expect(scroller().scrollTop).toBe(0);
    await expect.element(page.getByRole('button', { name: 'Jump to latest' })).toBeVisible();

    await page.getByRole('button', { name: 'Jump to latest' }).click();
    await tick();
    expect(atBottom(scroller())).toBe(true);
    expect(document.activeElement).toBe(scroller());
    render(<Streamed words={360} streaming />);
    await tick();
    expect(atBottom(scroller())).toBe(true);
    expect(host.querySelector('.cn-chat-jump')).toBeNull();
  });
});

describe('Stop and Escape call onInterrupt', () => {
  function Working({ onInterrupt, working = true }: { onInterrupt: () => void; working?: boolean }) {
    const [text, setText] = useState('');
    const [open, setOpen] = useState(true);
    return (
      <SidePanel open={open} onOpenChange={setOpen} title="Assistant">
        <ChatPanel
          label="Conversation"
          working={working}
          onInterrupt={onInterrupt}
          composer={<ChatComposer value={text} onChange={setText} onSend={() => setText('')} working={working} onInterrupt={onInterrupt} />}
        >
          <ChatMessage from="assistant" author="Assistant" streaming={working}>
            Working on it
          </ChatMessage>
        </ChatPanel>
      </SidePanel>
    );
  }

  it('Stop works from the keyboard and focus goes back to the field', async () => {
    const onInterrupt = vi.fn();
    render(<Working onInterrupt={onInterrupt} />);
    const stop = page.getByRole('button', { name: 'Stop' });
    (stop.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    expect(onInterrupt).toHaveBeenCalledTimes(1);
    await expect.element(page.getByRole('textbox', { name: 'Message' })).toHaveFocus();
  });

  it('Escape interrupts while focus is in the panel, without closing a SidePanel around it', async () => {
    const onInterrupt = vi.fn();
    render(<Working onInterrupt={onInterrupt} />);
    await page.getByRole('textbox', { name: 'Message' }).click();
    await userEvent.keyboard('next question');
    await userEvent.keyboard('{Escape}');
    expect(onInterrupt).toHaveBeenCalledTimes(1);
    expect(host.querySelector('.cn-sidepanel')).not.toBeNull();
    // Typing while it works is allowed: the words are still there.
    await expect.element(page.getByRole('textbox', { name: 'Message' })).toHaveValue('next question');
  });

  it('Escape leaves the SidePanel its own job once the agent is idle', async () => {
    const onInterrupt = vi.fn();
    render(<Working onInterrupt={onInterrupt} working={false} />);
    await page.getByRole('textbox', { name: 'Message' }).click();
    await userEvent.keyboard('{Escape}');
    expect(onInterrupt).not.toHaveBeenCalled();
    expect(host.querySelector('.cn-sidepanel')).toBeNull();
  });

  it('Enter sends, Shift+Enter breaks the line, and the field keeps focus', async () => {
    const sent: string[] = [];
    function Box() {
      const [text, setText] = useState('');
      return <ChatComposer value={text} onChange={setText} onSend={() => { sent.push(text); setText(''); }} />;
    }
    render(<Box />);
    await page.getByRole('textbox', { name: 'Message' }).click();
    await userEvent.keyboard('one{Shift>}{Enter}{/Shift}two{Enter}');
    expect(sent).toEqual(['one\ntwo']);
    await expect.element(page.getByRole('textbox', { name: 'Message' })).toHaveValue('');
    await expect.element(page.getByRole('textbox', { name: 'Message' })).toHaveFocus();
  });
});

describe('dictation adapter, unsupported and denied', () => {
  function controllable() {
    const calls: { handlers?: DictationHandlers; stopped: number } = { stopped: 0 };
    const adapter: DictationAdapter = {
      isSupported: () => true,
      start: (handlers) => {
        calls.handlers = handlers;
        handlers.onStart?.();
        return { stop: () => { calls.stopped++; handlers.onEnd(); } };
      },
    };
    return { adapter, calls };
  }

  function Box({ dictation }: { dictation: boolean | DictationAdapter }) {
    const [text, setText] = useState('Find');
    return <ChatComposer value={text} onChange={setText} onSend={() => setText('')} dictation={dictation} />;
  }

  it('uses a custom adapter: pressed while listening, interim words shown, final words put in the message', async () => {
    const { adapter, calls } = controllable();
    render(<Box dictation={adapter} />);
    const mic = page.getByRole('button', { name: 'Dictate' });
    await expect.element(mic).toHaveAttribute('aria-pressed', 'false');
    await mic.click();
    await expect.element(mic).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(dictationStatus).toContain('Listening…');
    flushSync(() => calls.handlers!.onInterim('my coffee'));
    await expect.element(page.getByText('my coffee')).toBeVisible();
    flushSync(() => calls.handlers!.onFinal('my coffee spending'));
    await expect.element(page.getByRole('textbox', { name: 'Message' })).toHaveValue('Find my coffee spending');
    await mic.click();
    expect(calls.stopped).toBe(1);
    await expect.element(mic).toHaveAttribute('aria-pressed', 'false');
  });

  it('uses the Web Speech API where the browser has it', async () => {
    const made: { onresult?: (e: unknown) => void; onstart?: () => void; started: boolean }[] = [];
    class FakeRecognition {
      continuous = false;
      interimResults = false;
      lang = '';
      onstart: (() => void) | null = null;
      onresult: ((e: unknown) => void) | null = null;
      onerror = null;
      onend: (() => void) | null = null;
      started = false;
      constructor() {
        made.push(this as never);
      }
      start() {
        this.started = true;
        this.onstart?.();
      }
      stop() {
        this.onend?.();
      }
    }
    const w = window as unknown as { SpeechRecognition?: unknown };
    w.SpeechRecognition = FakeRecognition;
    try {
      render(<Box dictation />);
      await page.getByRole('button', { name: 'Dictate' }).click();
      await expect.element(page.getByRole('button', { name: 'Dictate' })).toHaveAttribute('aria-pressed', 'true');
      expect(made).toHaveLength(1);
      expect((made[0] as unknown as FakeRecognition).interimResults).toBe(true);
      const result = (text: string, isFinal: boolean) => Object.assign([{ transcript: text }], { isFinal });
      flushSync(() => made[0]!.onresult!({ resultIndex: 0, results: [result('ten dollars', true)] }));
      await expect.element(page.getByRole('textbox', { name: 'Message' })).toHaveValue('Find ten dollars');
    } finally {
      delete w.SpeechRecognition;
    }
  });

  it('says so when the browser has no speech recognition', async () => {
    const w = window as unknown as Record<string, unknown>;
    const saved = { SpeechRecognition: w.SpeechRecognition, webkitSpeechRecognition: w.webkitSpeechRecognition };
    w.SpeechRecognition = undefined;
    w.webkitSpeechRecognition = undefined;
    onTestFinished(() => { Object.assign(w, saved); });
    render(<Box dictation />);
    await page.getByRole('button', { name: 'Dictate' }).click();
    await expect.poll(dictationStatus).toContain('Dictation is not available in this browser');
    await expect.element(page.getByRole('button', { name: 'Dictate' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('says what to do when the microphone is blocked', async () => {
    const denied: DictationAdapter = {
      isSupported: () => true,
      start: () => Promise.reject(Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' })),
    };
    render(<Box dictation={denied} />);
    await page.getByRole('button', { name: 'Dictate' }).click();
    await expect.poll(dictationStatus).toContain('The microphone is blocked');
    // A web speech not-allowed error reads the same.
    const { adapter, calls } = controllable();
    render(<Box dictation={adapter} />);
    await page.getByRole('button', { name: 'Dictate' }).click();
    flushSync(() => calls.handlers!.onError('denied'));
    await expect.poll(dictationStatus).toContain('The microphone is blocked');
  });
});

describe('announcer hears complete messages only; axe passes on chat states', () => {
  function Reply({ text, streaming, history = false }: { text: string; streaming: boolean; history?: boolean }) {
    return (
      <div style={{ height: 300 }}>
        <ChatPanel label="Conversation">
          {history ? <ChatMessage from="assistant" author="Assistant">Earlier answer</ChatMessage> : null}
          <ChatMessage from="person" author="You">Question</ChatMessage>
          {text ? (
            <ChatMessage from="assistant" author="Assistant" streaming={streaming}>
              {text}
            </ChatMessage>
          ) : null}
        </ChatPanel>
      </div>
    );
  }

  it('reads nothing of history or streamed words, then the whole reply once it is complete', async () => {
    render(<Reply text="" streaming={false} history />);
    await tick();
    expect(announcer().textContent).toBe('');
    render(<Reply text="The" streaming history />);
    render(<Reply text="The answer" streaming history />);
    render(<Reply text="The answer is 42." streaming history />);
    await tick();
    expect(announcer().textContent).toBe('');
    expect(scroller().getAttribute('aria-live')).toBeNull();
    expect(scroller().getAttribute('role')).toBe('region');
    render(<Reply text="The answer is 42." streaming={false} history />);
    await tick();
    expect(announcer().textContent).toBe('Assistant: The answer is 42.');
  });

  it('announces a reply that arrives complete after the panel is drawn, but not the person’s own message', async () => {
    render(<Reply text="" streaming={false} />);
    await tick();
    render(<Reply text="All done." streaming={false} />);
    await tick();
    expect(announcer().textContent).toBe('Assistant: All done.');
  });

  for (const theme of ['light', 'dark'] as const) {
    it(`passes axe on the panel, messages, tool cards, prompts and composer states (${theme})`, async () => {
      render(
        <div style={{ display: 'grid', gap: 24 }}>
          <div style={{ height: 520 }}>
            <ChatPanel
              label="Conversation"
              header={<h2 style={{ margin: 0 }}>Assistant</h2>}
              working
              onInterrupt={() => {}}
              composer={<ChatComposer value="More" onChange={() => {}} onSend={() => {}} working onInterrupt={() => {}} dictation tools={<button type="button" aria-label="Attach files" className="cn-icon-btn" />} />}
            >
              <ChatMessage from="system" author="Notice" time={new Date()}>New conversation</ChatMessage>
              <ChatMessage from="person" author="You" initials="Y" time={new Date()} copyText="Hello">Hello</ChatMessage>
              <ToolCallCard name="Search" summary="“coffee”" status="running" />
              <ToolCallCard name="Search" summary="“coffee”" status="done" defaultOpen>14 results</ToolCallCard>
              <ToolCallCard name="Read statement" status="failed">Timed out</ToolCallCard>
              <ToolCallCard name="Set a limit" summary="$50" status="approval" onApprove={() => {}} onReject={() => {}} />
              <ChatMessage from="assistant" author="Assistant" time={new Date()} copyText="Hi" error="It stopped part way." onRetry={() => {}}>Hi there</ChatMessage>
              <ChatMessage from="assistant" author="Assistant" streaming>Still writing</ChatMessage>
            </ChatPanel>
          </div>
          <div style={{ height: 320 }}>
            <ChatPanel label="Empty conversation" empty={<><EmptyState icon="sparkle" title="What can I help with?" /><SuggestedPrompts prompts={['One', 'Two']} onPick={() => {}} /></>} composer={<ChatComposer label="Empty message" value="" onChange={() => {}} onSend={() => {}} disabled />} />
          </div>
        </div>,
        theme,
      );
      await tick();
      const results = await axe.run(host);
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    });
  }
});
