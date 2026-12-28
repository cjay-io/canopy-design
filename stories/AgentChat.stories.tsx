import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Button,
  ChatComposer,
  ChatMessage,
  ChatPanel,
  DictationButton,
  DictationStatusText,
  EmptyState,
  IconButton,
  SidePanel,
  SidePanelLayout,
  Stack,
  SuggestedPrompts,
  ToolCallCard,
  useBrand,
  useDictation,
  type DictationAdapter,
  type ToolCallStatus,
} from '../src/index.js';
import { AttachedFiles, RichText, RichTextField, type AttachedFile } from '../packages/rich-text/src/index.js';

const meta = {
  title: 'Content/Agent chat',
  component: ChatPanel,
  parameters: {
    docs: {
      description: {
        component:
          'Presentational, controlled pieces for an agent conversation: `ChatPanel`, `ChatMessage`, `ToolCallCard`, `ChatComposer`, `SuggestedPrompts` and dictation (`useDictation`, `DictationButton`, `webSpeechDictation`). The app owns the messages and the network. Assistant Markdown goes through `RichText` and the composer can draw `RichTextField`, both from `@canopy-design/rich-text`.',
      },
    },
  },
} satisfies Meta<typeof ChatPanel>;
export default meta;
type Story = StoryObj<typeof meta>;

const frame = (height = 560) => ({ height, maxWidth: 760, border: '1px solid var(--cn-border)', borderRadius: 'var(--cn-radius-lg)', overflow: 'hidden' });
const at = (h: number, m: number) => new Date(2026, 11, 19, h, m);

function useGlyph() {
  const { glyph } = useBrand();
  return typeof glyph === 'string' ? glyph : 'A';
}

const REPLY = `Here is what I found for **March**:

- Coffee shops: 14 visits, $61.40 in total
- The biggest single visit was $9.80 on the 21st
- That is about $12 more than February

Want me to set a monthly limit for coffee?`;

/* A pretend agent, so the live demo streams, calls tools and can be stopped. */

type Turn =
  | { kind: 'person'; id: number; text: string; time: Date }
  | { kind: 'assistant'; id: number; text: string; time: Date; streaming: boolean; error?: string }
  | { kind: 'tool'; id: number; name: string; summary: string; status: ToolCallStatus; result?: string }
  | { kind: 'system'; id: number; text: string };

function useFakeAgent() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [working, setWorking] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const next = useRef(1);
  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clear, []);
  const update = (id: number, change: Partial<Turn>) => setTurns((ts) => ts.map((t) => (t.id === id ? ({ ...t, ...change } as Turn) : t)));

  const stream = (text: string, start: number) => {
    const id = next.current++;
    const words = text.split(/(\s+)/);
    later(start, () => setTurns((ts) => [...ts, { kind: 'assistant', id, text: '', time: new Date(), streaming: true }]));
    words.forEach((_, i) => later(start + 40 * (i + 1), () => update(id, { text: words.slice(0, i + 1).join('') })));
    later(start + 40 * (words.length + 1), () => {
      update(id, { streaming: false });
      setWorking(false);
    });
  };

  const send = (text: string) => {
    const person = next.current++;
    setTurns((ts) => [...ts, { kind: 'person', id: person, text, time: new Date() }]);
    setWorking(true);
    const tool = next.current++;
    if (/subscription/i.test(text)) {
      later(300, () => setTurns((ts) => [...ts, { kind: 'tool', id: tool, name: 'Cancel subscription', summary: 'Streaming service, $15.99 a month', status: 'approval' }]));
      later(320, () => setWorking(false));
      return;
    }
    later(250, () => setTurns((ts) => [...ts, { kind: 'tool', id: tool, name: 'Search transactions', summary: '“coffee” in March', status: 'running' }]));
    later(1100, () => update(tool, { status: 'done', result: '14 transactions, $61.40' }));
    stream(REPLY, 1200);
  };

  const interrupt = () => {
    clear();
    setTurns((ts) => [
      ...ts.map((t) => (t.kind === 'assistant' && t.streaming ? { ...t, streaming: false } : t.kind === 'tool' && t.status === 'running' ? { ...t, status: 'failed' as const, result: 'Stopped before it finished.' } : t)),
      { kind: 'system', id: next.current++, text: 'You stopped the reply.' },
    ]);
    setWorking(false);
  };

  const decide = (id: number, approved: boolean) => {
    update(id, { status: approved ? 'done' : 'failed', result: approved ? 'Cancelled. Your last charge is on January 3.' : 'You turned this down.' } as Partial<Turn>);
    setWorking(true);
    stream(approved ? 'Done. The subscription is cancelled, and you will not be charged again after January 3.' : 'Okay, I left it as it is.', 200);
  };

  return { turns, working, send, interrupt, decide };
}

function Transcript({ turns, initials, onDecide }: { turns: Turn[]; initials: string; onDecide?: (id: number, approved: boolean) => void }) {
  return (
    <>
      {turns.map((t): ReactNode => {
        switch (t.kind) {
          case 'person':
            return (
              <ChatMessage key={t.id} from="person" author="You" initials="Y" time={t.time} copyText={t.text}>
                {t.text}
              </ChatMessage>
            );
          case 'assistant':
            return (
              <ChatMessage key={t.id} from="assistant" author="Assistant" initials={initials} time={t.time} streaming={t.streaming} copyText={t.text} error={t.error}>
                <RichText value={t.text} />
              </ChatMessage>
            );
          case 'tool':
            return (
              <ToolCallCard
                key={t.id}
                name={t.name}
                summary={t.summary}
                status={t.status}
                onApprove={onDecide && (() => onDecide(t.id, true))}
                onReject={onDecide && (() => onDecide(t.id, false))}
              >
                {t.result}
              </ToolCallCard>
            );
          case 'system':
            return (
              <ChatMessage key={t.id} from="system" author="Notice">
                {t.text}
              </ChatMessage>
            );
        }
      })}
    </>
  );
}

const PROMPTS = ['How much did I spend on coffee in March?', 'Tidy up my subscriptions', 'What is coming up this week?'];

function LiveChat({ layout = 'full', richField = true }: { layout?: 'full' | 'docked'; richField?: boolean }) {
  const initials = useGlyph();
  const agent = useFakeAgent();
  const [text, setText] = useState('');
  const send = (value = text) => {
    if (!value.trim()) return;
    agent.send(value.trim());
    setText('');
  };
  return (
    <ChatPanel
      label="Conversation with the assistant"
      layout={layout}
      working={agent.working}
      onInterrupt={agent.interrupt}
      header={
        <>
          <h2 style={{ margin: 0, flex: 1, fontSize: 'var(--cn-text-lg)' }}>Assistant</h2>
          <IconButton icon="refresh" label="New chat" />
        </>
      }
      empty={
        <>
          <EmptyState icon="sparkle" title="Ask about your money">
            Answers come from your own accounts. Nothing changes until you approve it.
          </EmptyState>
          <SuggestedPrompts prompts={PROMPTS} onPick={send} />
        </>
      }
      composer={
        <ChatComposer
          value={text}
          onChange={setText}
          onSend={() => send()}
          working={agent.working}
          onInterrupt={agent.interrupt}
          dictation
          renderField={richField ? (f) => <RichTextField {...f} tools="basic" rows={1} maxRows={8} /> : undefined}
        />
      }
    >
      {agent.turns.length ? <Transcript turns={agent.turns} initials={initials} onDecide={agent.decide} /> : null}
    </ChatPanel>
  );
}

export const Live: Story = {
  name: 'Live demo',
  args: { label: 'Conversation with the assistant' },
  parameters: { docs: { description: { story: 'Pick a prompt or type one. The reply streams in, Stop (or Escape anywhere in the panel) interrupts it, and "Tidy up my subscriptions" asks for approval. Scroll up while it streams and the transcript stays put.' } } },
  render: () => (
    <div style={frame(620)}>
      <LiveChat />
    </div>
  ),
};

export const Empty: Story = {
  name: 'Empty with suggested prompts',
  args: { label: 'Conversation with the assistant' },
  render: function Render() {
    const [text, setText] = useState('');
    return (
      <div style={frame(460)}>
        <ChatPanel
          label="Conversation with the assistant"
          empty={
            <>
              <EmptyState icon="sparkle" title="What can I help with?">
                Ask a question, or start from one of these.
              </EmptyState>
              <SuggestedPrompts prompts={PROMPTS} onPick={setText} />
            </>
          }
          composer={<ChatComposer value={text} onChange={setText} onSend={() => setText('')} />}
        />
      </div>
    );
  },
};

const LONG = Array.from({ length: 6 }, (_, i) => `Paragraph ${i + 1}: the assistant keeps writing, and the transcript follows the newest words unless you scroll up to read something earlier.`).join('\n\n');

export const Streaming: Story = {
  name: 'Streaming, with Stop',
  args: { label: 'Conversation with the assistant' },
  parameters: { docs: { description: { story: 'A reply arriving word by word. The caret shows it is still coming, the composer shows Stop, and a screen reader hears the reply once it is complete.' } } },
  render: function Render() {
    const initials = useGlyph();
    const [shown, setShown] = useState(40);
    const [stopped, setStopped] = useState(false);
    const [text, setText] = useState('');
    const streaming = !stopped && shown < LONG.length;
    useEffect(() => {
      if (!streaming) return;
      const t = setTimeout(() => setShown((n) => n + 6), 60);
      return () => clearTimeout(t);
    }, [streaming, shown]);
    return (
      <div style={frame(420)}>
        <ChatPanel
          label="Conversation with the assistant"
          working={streaming}
          onInterrupt={() => setStopped(true)}
          composer={<ChatComposer value={text} onChange={setText} onSend={() => setText('')} working={streaming} onInterrupt={() => setStopped(true)} placeholder="Type your next message while it answers" />}
        >
          <ChatMessage from="person" author="You" initials="Y" time={at(9, 41)}>
            Write me a long summary.
          </ChatMessage>
          <ChatMessage from="assistant" author="Assistant" initials={initials} time={at(9, 41)} streaming={streaming} copyText={LONG}>
            <div style={{ whiteSpace: 'pre-wrap', display: 'inline' }}>{LONG.slice(0, shown)}</div>
          </ChatMessage>
          {stopped ? (
            <ChatMessage from="system" author="Notice">
              You stopped the reply.
            </ChatMessage>
          ) : null}
        </ChatPanel>
      </div>
    );
  },
};

export const Messages: Story = {
  name: 'Messages',
  args: { label: 'Conversation with the assistant' },
  render: function Render() {
    const initials = useGlyph();
    return (
      <div style={frame(520)}>
        <ChatPanel label="Conversation with the assistant">
          <ChatMessage from="system" author="Notice" time={at(9, 30)} locale="de-DE">
            New conversation
          </ChatMessage>
          <ChatMessage from="person" author="You" initials="Y" time={at(9, 31)} copyText="How much did I spend on coffee in March?">
            How much did I spend on coffee in March?
          </ChatMessage>
          <ChatMessage from="assistant" author="Assistant" initials={initials} time={at(9, 31)} copyText={REPLY}>
            <RichText value={REPLY} />
          </ChatMessage>
          <ChatMessage from="person" author="You" initials="Y" time={at(9, 32)}>
            {'Yes, $50.\nAnd remind me when I get close.'}
          </ChatMessage>
        </ChatPanel>
      </div>
    );
  },
};

export const ToolCalls: Story = {
  name: 'Tool calls',
  args: { label: 'Conversation with the assistant' },
  render: function Render() {
    const [decision, setDecision] = useState<'approval' | 'done' | 'failed'>('approval');
    return (
      <Stack gap={4} style={{ maxWidth: 560 }}>
        <ToolCallCard name="Search transactions" summary="“coffee” in March" status="running" />
        <ToolCallCard name="Search transactions" summary="“coffee” in March" status="done" defaultOpen>
          <pre>{'{ "query": "coffee", "month": "2026-03" }\n→ 14 transactions, $61.40'}</pre>
        </ToolCallCard>
        <ToolCallCard name="Read statement" summary="Checking, February" status="failed">
          The bank did not answer in time.
        </ToolCallCard>
        <ToolCallCard
          name="Set a monthly limit"
          summary="Coffee, $50 a month"
          status={decision}
          onApprove={() => setDecision('done')}
          onReject={() => setDecision('failed')}
        >
          {decision === 'done' ? 'Limit set.' : decision === 'failed' ? 'You turned this down.' : 'Creates a new limit. You can change it any time.'}
        </ToolCallCard>
      </Stack>
    );
  },
};

export const ErrorRetry: Story = {
  name: 'Error and retry',
  args: { label: 'Conversation with the assistant' },
  render: function Render() {
    const initials = useGlyph();
    const [failed, setFailed] = useState(true);
    const [text, setText] = useState('');
    return (
      <div style={frame(360)}>
        <ChatPanel label="Conversation with the assistant" composer={<ChatComposer value={text} onChange={setText} onSend={() => setText('')} />}>
          <ChatMessage from="person" author="You" initials="Y" time={at(10, 2)}>
            What is coming up this week?
          </ChatMessage>
          <ChatMessage
            from="assistant"
            author="Assistant"
            initials={initials}
            time={at(10, 2)}
            error={failed ? 'The reply stopped part way. Check your connection and try again.' : undefined}
            onRetry={() => setFailed(false)}
          >
            {failed ? 'You have three bills due:' : 'You have three bills due: rent on Monday, the phone on Wednesday and insurance on Friday.'}
          </ChatMessage>
        </ChatPanel>
      </div>
    );
  },
};

export const Composer: Story = {
  name: 'Composer states',
  args: { label: 'Conversation with the assistant' },
  render: function Render() {
    const [a, setA] = useState('');
    const [b, setB] = useState('And also check last month');
    const [c, setC] = useState('');
    const [files, setFiles] = useState<AttachedFile[]>([{ key: '1', name: 'statement-march.pdf', size: 182_400 }]);
    return (
      <Stack gap={6} style={{ maxWidth: 560 }}>
        <ChatComposer label="Message, idle" value={a} onChange={setA} onSend={() => setA('')} />
        <ChatComposer label="Message, while working" value={b} onChange={setB} onSend={() => setB('')} working onInterrupt={() => {}} />
        <ChatComposer label="Message, working, empty" value="" onChange={() => {}} onSend={() => {}} working onInterrupt={() => {}} />
        <ChatComposer
          label="Message, with files"
          value={c}
          onChange={setC}
          onSend={() => setFiles([])}
          canSend={files.length > 0 || c.trim() !== ''}
          attachments={<AttachedFiles files={files} onRemove={(key) => setFiles((fs) => fs.filter((f) => f.key !== key))} />}
          tools={<IconButton icon="paperclip" label="Attach files" />}
          renderField={(f) => <RichTextField {...f} tools="basic" rows={1} maxRows={8} />}
        />
        <ChatComposer label="Message, disabled" value="" onChange={() => {}} onSend={() => {}} disabled placeholder="Sign in to chat" />
      </Stack>
    );
  },
};

/* Dictation adapters that act out each state, since a story cannot use a real microphone. */
const pretend = (mode: 'listening' | 'denied' | 'unsupported'): DictationAdapter => ({
  isSupported: () => mode !== 'unsupported',
  start: (h) => {
    if (mode === 'denied') throw Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' });
    h.onStart?.();
    h.onInterim('how much did I spend on');
    return { stop: () => h.onEnd() };
  },
});

function DictationDemo({ mode, title }: { mode: 'listening' | 'denied' | 'unsupported'; title: string }) {
  const [text, setText] = useState('');
  const adapter = useRef(pretend(mode)).current;
  const dictation = useDictation({ adapter, onFinal: (w) => setText((t) => `${t} ${w}`.trim()) });
  const { start } = dictation;
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    start();
  }, [start]);
  return (
    <Stack gap={2}>
      <strong style={{ fontSize: 'var(--cn-text-sm)' }}>{title}</strong>
      <div className="cn-chat-composer">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ flex: 1, color: text ? undefined : 'var(--cn-text-muted)', padding: '0 8px' }}>{text || 'Message'}</span>
          <DictationButton dictation={dictation} label={`Dictate (${title.toLowerCase()})`} />
        </div>
        <DictationStatusText dictation={dictation} />
      </div>
    </Stack>
  );
}

export const Dictation: Story = {
  name: 'Dictation',
  args: { label: 'Conversation with the assistant' },
  parameters: {
    docs: {
      description: {
        story:
          'The mic is pressed while listening and the words heard so far show under the field. A blocked microphone and a browser without speech recognition each say what to do. `ChatComposer dictation` uses the Web Speech API; pass `dictation={adapter}` to use server transcription instead. The last composer here is real: try it in a browser with speech recognition.',
      },
    },
  },
  render: function Render() {
    const [text, setText] = useState('');
    return (
      <Stack gap={6} style={{ maxWidth: 560 }}>
        <DictationDemo mode="listening" title="Listening" />
        <DictationDemo mode="denied" title="Microphone blocked" />
        <DictationDemo mode="unsupported" title="Not supported" />
        <ChatComposer label="Message, with dictation" value={text} onChange={setText} onSend={() => setText('')} dictation />
      </Stack>
    );
  },
};

export const Docked: Story = {
  name: 'Docked beside a page',
  args: { label: 'Conversation with the assistant' },
  parameters: { page: true, docs: { description: { story: 'In a SidePanel, without its own header. Escape stops a reply while one is running and closes the panel otherwise.' } } },
  render: function Render() {
    const [open, setOpen] = useState(true);
    const initials = useGlyph();
    const agent = useFakeAgent();
    const [text, setText] = useState('');
    const send = (value = text) => {
      if (!value.trim()) return;
      agent.send(value.trim());
      setText('');
    };
    return (
      <div style={{ padding: 24 }}>
        <SidePanelLayout
          panel={
            <SidePanel open={open} onOpenChange={setOpen} title="Assistant" tabLabel="Chat">
              <ChatPanel
                label="Conversation with the assistant"
                working={agent.working}
                onInterrupt={agent.interrupt}
                empty={<SuggestedPrompts prompts={PROMPTS} onPick={send} />}
                composer={<ChatComposer value={text} onChange={setText} onSend={() => send()} working={agent.working} onInterrupt={agent.interrupt} dictation />}
              >
                {agent.turns.length ? <Transcript turns={agent.turns} initials={initials} onDecide={agent.decide} /> : null}
              </ChatPanel>
            </SidePanel>
          }
        >
          <h1 style={{ margin: 0 }}>March spending</h1>
          <p>The page stays usable beside the chat.</p>
          <Button onClick={() => setOpen(true)}>Open the assistant</Button>
        </SidePanelLayout>
      </div>
    );
  },
};
