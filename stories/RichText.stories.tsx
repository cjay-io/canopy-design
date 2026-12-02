import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button, Stack } from '../src/index.js';
import { AttachedFiles, RichText, RichTextField, type AttachedFile, type InlineImage } from '../packages/rich-text/src/index.js';

const meta = {
  title: 'Controls/Rich text',
  component: RichTextField,
  parameters: { docs: { description: { component: 'Formatted text in and Markdown out. Paste or drop a picture to put it in the text; other files go in the list under the box.' } } },
} satisfies Meta<typeof RichTextField>;

export default meta;
type Story = StoryObj<typeof meta>;

const SAMPLE = `## What happened

I tried to **export** my file and got an error:

- Opened the editor
- Chose *Export*
- Nothing downloaded

> It worked yesterday.

| Browser | Works |
| --- | --- |
| Firefox | No |
| Safari | Yes |`;

/** A form that keeps pictures inline and lists the other files, as an app would. */
function Composer({ initial = '', error, disabled }: { initial?: string; error?: string; disabled?: boolean }) {
  const [text, setText] = useState(initial);
  const [files, setFiles] = useState<AttachedFile[]>([]);
  const [refused, setRefused] = useState<string>();
  const onFiles = (picked: File[]): InlineImage[] => {
    // An app's own limit: a failure reaches onFilesError, which says so under the field.
    const big = picked.find((f) => f.size > 5 * 1024 * 1024);
    if (big) throw new Error(`${big.name} is over 5 MB.`);
    setRefused(undefined);
    const pictures = picked.filter((f) => f.type.startsWith('image/'));
    const others = picked.filter((f) => !f.type.startsWith('image/'));
    setFiles((now) => [...now, ...others.map((f, i) => ({ key: `${Date.now()}-${i}`, name: f.name, size: f.size }))]);
    return pictures.map((f) => ({ src: URL.createObjectURL(f), alt: f.name }));
  };
  return (
    <Stack gap={3}>
      <RichTextField label="What happened?" hint="Paste a screenshot straight in." placeholder="Tell us what you tried and what you saw" value={text} onChange={setText} onFiles={onFiles} onFilesError={(e) => setRefused((e as Error).message)} error={error ?? refused} disabled={disabled} />
      <AttachedFiles files={files} onRemove={(key) => setFiles((now) => now.filter((f) => f.key !== key))} />
      <details>
        <summary>Markdown the app receives</summary>
        <pre>{text}</pre>
      </details>
    </Stack>
  );
}

export const Empty: Story = {
  args: { label: 'What happened?', value: '', onChange: () => {} },
  render: () => (
    <div style={{ maxWidth: 640 }}>
      <Composer />
    </div>
  ),
};

export const Filled: Story = {
  args: { label: 'What happened?', value: SAMPLE, onChange: () => {} },
  render: () => (
    <div style={{ maxWidth: 640 }}>
      <Composer initial={SAMPLE} />
    </div>
  ),
};

export const WithError: Story = {
  args: { label: 'What happened?', value: '', onChange: () => {} },
  render: () => (
    <div style={{ maxWidth: 640 }}>
      <Composer error="Write a few words so we know what went wrong." />
    </div>
  ),
};

export const Disabled: Story = {
  args: { label: 'What happened?', value: SAMPLE, onChange: () => {}, disabled: true },
  render: () => (
    <div style={{ maxWidth: 640 }}>
      <Composer initial={SAMPLE} disabled />
    </div>
  ),
};

export const ReadOnly: Story = {
  args: { label: 'Message', value: SAMPLE, onChange: () => {} },
  render: () => (
    <div style={{ maxWidth: 640 }}>
      <RichText label="Message" value={`${SAMPLE}\n\n![A picture that resolves to nothing](attachment:missing)`} resolveImage={() => null} />
    </div>
  ),
};

export const Attached: Story = {
  args: { label: 'Files', value: '', onChange: () => {} },
  render: () => {
    const [files, setFiles] = useState<AttachedFile[]>([
      { key: 'a', name: 'export-log.txt', size: 2_380 },
      { key: 'b', name: 'quarterly-report-final-v3.pdf', size: 3_250_000 },
    ]);
    return (
      <Stack gap={3}>
        <AttachedFiles files={files} onRemove={(key) => setFiles((now) => now.filter((f) => f.key !== key))} />
        <div>
          <Button size="sm" onClick={() => setFiles([...files, { key: String(files.length), name: `note-${files.length}.txt`, size: 512 }])}>
            Add a file
          </Button>
        </div>
      </Stack>
    );
  },
};

/**
 * A chat's message box: the basic tools, two lines that grow to eight, Enter sends, and a long paste kept as a file.
 * The box is disabled while the message sends, then cleared and enabled again in one render.
 */
function ChatBox() {
  const [text, setText] = useState('');
  const [files, setFiles] = useState<AttachedFile[]>([]);
  const [sent, setSent] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const send = () => {
    if (sending || (!text.trim() && !files.length)) return;
    setSending(true);
    // Stands in for the network: the box stays disabled until the message is sent.
    setTimeout(() => {
      setSent((now) => [...now, text || `(${files.length} file${files.length === 1 ? '' : 's'})`]);
      setText('');
      setFiles([]);
      setSending(false);
    }, 600);
  };
  const onPasteText = (pasted: string) => {
    if (pasted.length < 400) return false;
    setFiles((now) => [...now, { key: String(Date.now()), name: `Pasted text, ${pasted.split('\n').length} lines`, size: new Blob([pasted]).size }]);
    return true;
  };
  return (
    <Stack gap={3}>
      {sent.map((m, i) => (
        <RichText key={i} value={m} />
      ))}
      <RichTextField
        label="Your message"
        hideLabel
        tools="basic"
        rows={2}
        maxRows={8}
        placeholder="Type, and press Enter to send. Paste something long to see it kept as a file."
        value={text}
        onChange={setText}
        disabled={sending}
        onSubmit={send}
        onPasteText={onPasteText}
        onFiles={(picked) => setFiles((now) => [...now, ...picked.map((f, i) => ({ key: `${Date.now()}-${i}`, name: f.name, size: f.size }))])}
      />
      <AttachedFiles files={files} onRemove={(key) => setFiles((now) => now.filter((f) => f.key !== key))} />
    </Stack>
  );
}

export const ChatMessage: Story = {
  args: { label: 'Your message', value: '', onChange: () => {}, tools: 'basic', rows: 2, maxRows: 8, hideLabel: true },
  render: () => (
    <div style={{ maxWidth: 380 }}>
      <ChatBox />
    </div>
  ),
};
