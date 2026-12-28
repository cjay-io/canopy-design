// @vitest-environment happy-dom
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Editor } from '@tiptap/react';
import { AttachedFiles, RichText, RichTextField, formatBytes, safeImageUrl, type ImageResolver, type InlineImage } from '../src/index.js';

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

const render = async (node: React.ReactNode) => {
  await act(async () => root.render(node));
  // TipTap makes its editor after the first paint.
  await act(async () => new Promise((r) => setTimeout(r, 0)));
};
const settle = () => act(async () => new Promise((r) => setTimeout(r, 0)));

function Controlled({
  initial = '',
  onFiles,
  onFilesError,
  seen,
}: {
  initial?: string;
  onFiles?: (f: File[]) => InlineImage[] | void | Promise<InlineImage[] | void>;
  onFilesError?: (e: unknown) => void;
  seen: (md: string) => void;
}) {
  const [v, setV] = useState(initial);
  return (
    <>
      <RichTextField
        label="Message"
        value={v}
        onChange={(md) => {
          setV(md);
          seen(md);
        }}
        onFiles={onFiles}
        onFilesError={onFilesError}
        placeholder="Tell us what happened"
      />
      <button type="button" data-testid="clear" onClick={() => setV('')}>
        clear
      </button>
    </>
  );
}

describe('RichTextField', () => {
  it('draws Markdown as formatted text, named by its label', async () => {
    await render(<Controlled initial={'## Steps\n\n- **one**\n- *two*'} seen={() => {}} />);
    const box = host.querySelector('[role="textbox"]')!;
    const label = host.querySelector('.cn-label')!;
    expect(box.getAttribute('aria-labelledby')).toBe(label.id);
    expect(box.querySelector('h2')?.textContent).toBe('Steps');
    expect(box.querySelector('li strong')?.textContent).toBe('one');
    expect(box.querySelector('li em')?.textContent).toBe('two');
  });

  it('labels every button on the formatting bar', async () => {
    await render(<Controlled seen={() => {}} onFiles={() => {}} />);
    const buttons = [...host.querySelectorAll('[role="toolbar"] button')];
    expect(buttons.length).toBeGreaterThan(10);
    for (const b of buttons) expect(b.getAttribute('aria-label')).toBeTruthy();
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toContain('Attach files');
  });

  it('has no Attach button when the app takes no files', async () => {
    await render(<Controlled seen={() => {}} />);
    expect(host.querySelector('[aria-label="Attach files"]')).toBeNull();
  });

  it('writes Markdown when the bar formats text', async () => {
    const seen = vi.fn();
    await render(<Controlled initial="hello" seen={seen} />);
    const editor = host.querySelector('[role="textbox"]') as HTMLElement;
    editor.focus();
    await act(async () => (host.querySelector('[aria-label="Bulleted list"]') as HTMLButtonElement).click());
    expect(seen).toHaveBeenLastCalledWith('- hello');
  });

  it('shows the placeholder only while empty, and resets when the app clears the value', async () => {
    await render(<Controlled initial="words" seen={() => {}} />);
    expect(host.querySelector('.cn-rt-placeholder')).toBeNull();
    await act(async () => (host.querySelector('[data-testid="clear"]') as HTMLButtonElement).click());
    await settle();
    expect(host.querySelector('[role="textbox"]')?.textContent).toBe('');
    expect(host.querySelector('.cn-rt-placeholder')?.textContent).toBe('Tell us what happened');
  });

  it('hands pasted files to onFiles and puts returned pictures inline', async () => {
    const seen = vi.fn();
    const onFiles = vi.fn((files: File[]) => files.map((f, i) => ({ src: `upload:${i}`, alt: f.name })));
    await render(<Controlled seen={seen} onFiles={onFiles} />);
    const editor = host.querySelector('[role="textbox"]') as HTMLElement;
    const file = new File(['png'], 'shot.png', { type: 'image/png' });
    const data = { getData: () => '', items: [{ kind: 'file', getAsFile: () => file }], files: [file] } as unknown as DataTransfer;
    const paste = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent;
    Object.defineProperty(paste, 'clipboardData', { value: data });
    await act(async () => void editor.dispatchEvent(paste));
    await settle();
    expect(onFiles).toHaveBeenCalledWith([file]);
    expect(seen).toHaveBeenLastCalledWith('![shot.png](upload:0)');
  });

  it('hands dropped files to onFiles and puts pictures inline', async () => {
    const seen = vi.fn();
    const onFiles = vi.fn((files: File[]) => files.map((f, i) => ({ src: `upload:${i}`, alt: f.name })));
    await render(<Controlled initial="before" seen={seen} onFiles={onFiles} />);
    const editor = host.querySelector('[role="textbox"]') as HTMLElement;
    // happy-dom has no layout, so say where the drop landed: after "before".
    const view = (editor as HTMLElement & { editor: { view: { posAtCoords: () => { pos: number; inside: number } } } }).editor.view;
    view.posAtCoords = () => ({ pos: 7, inside: -1 });
    const file = new File(['png'], 'drop.png', { type: 'image/png' });
    const drop = new Event('drop', { bubbles: true, cancelable: true }) as DragEvent;
    Object.defineProperty(drop, 'dataTransfer', { value: { items: [{ kind: 'file', getAsFile: () => file }], files: [file], getData: () => '' } });
    await act(async () => void editor.dispatchEvent(drop));
    await settle();
    expect(onFiles).toHaveBeenCalledWith([file]);
    expect(drop.defaultPrevented).toBe(true);
    expect(seen).toHaveBeenLastCalledWith('before![drop.png](upload:0)');
  });

  it('hands files picked with Attach to onFiles', async () => {
    const onFiles = vi.fn(() => {});
    await render(<Controlled seen={() => {}} onFiles={onFiles} />);
    const input = host.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['log'], 'app.log', { type: 'text/plain' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    await act(async () => void input.dispatchEvent(new Event('change', { bubbles: true })));
    expect(onFiles).toHaveBeenCalledWith([file]);
  });

  it('tells onFilesError when onFiles rejects, and puts nothing in the text', async () => {
    const seen = vi.fn();
    const failure = new Error('too big');
    const onFilesError = vi.fn();
    await render(<Controlled seen={seen} onFiles={() => Promise.reject(failure)} onFilesError={onFilesError} />);
    const input = host.querySelector('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [new File(['x'], 'x.png', { type: 'image/png' })], configurable: true });
    await act(async () => void input.dispatchEvent(new Event('change', { bubbles: true })));
    await settle();
    expect(onFilesError).toHaveBeenCalledWith(failure);
    expect(seen.mock.calls.flat().join('')).not.toContain('![');
  });
});

function Message({ initial = '', seen, ...props }: { initial?: string; seen: (md: string) => void } & Partial<React.ComponentProps<typeof RichTextField>>) {
  const [v, setV] = useState(initial);
  return (
    <RichTextField
      label="Your message"
      value={v}
      onChange={(md) => {
        setV(md);
        seen(md);
      }}
      {...props}
    />
  );
}

const box = () => host.querySelector('[role="textbox"]') as HTMLElement;
const key = async (k: string, opts: KeyboardEventInit = {}) => {
  const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...opts });
  await act(async () => void box().dispatchEvent(e));
  return e;
};
const pasteText = async (text: string) => {
  const data = { getData: (t: string) => (t === 'text/plain' ? text : ''), items: [], files: [] } as unknown as DataTransfer;
  const paste = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent;
  Object.defineProperty(paste, 'clipboardData', { value: data });
  await act(async () => void box().dispatchEvent(paste));
  return paste;
};
/** Puts the cursor at the end of the text. */
const toEnd = async () => {
  const view = (box() as HTMLElement & { editor: Editor }).editor;
  await act(async () => void view.commands.focus('end'));
};

function Sending({ seen }: { seen: (md: string) => void }) {
  const [v, setV] = useState('hello there');
  const [busy, setBusy] = useState(false);
  return (
    <>
      <RichTextField
        label="Message"
        value={v}
        disabled={busy}
        onChange={(md) => {
          setV(md);
          seen(md);
        }}
      />
      <button type="button" data-testid="send" onClick={() => setBusy(true)}>
        send
      </button>
      <button
        type="button"
        data-testid="sent"
        onClick={() => {
          // The send worked: clear the box and enable it again in one render.
          setV('');
          setBusy(false);
        }}
      >
        sent
      </button>
    </>
  );
}

describe('RichTextField while sending', () => {
  it('never reports the value when disabled is toggled', async () => {
    const seen = vi.fn();
    await render(<Sending seen={seen} />);
    await act(async () => (host.querySelector('[data-testid="send"]') as HTMLButtonElement).click());
    await settle();
    expect(seen).not.toHaveBeenCalled();
  });

  it('stays empty when the app clears the value and enables the field in one render', async () => {
    const seen = vi.fn();
    await render(<Sending seen={seen} />);
    await act(async () => (host.querySelector('[data-testid="send"]') as HTMLButtonElement).click());
    await settle();
    await act(async () => (host.querySelector('[data-testid="sent"]') as HTMLButtonElement).click());
    await settle();
    await settle();
    expect(host.querySelector('[role="textbox"]')?.textContent).toBe('');
    expect(seen).not.toHaveBeenCalledWith('hello there');
  });
});

describe('RichTextField for a chat', () => {
  it('keeps only the basic tools with tools="basic"', async () => {
    await render(<Message seen={() => {}} tools="basic" onFiles={() => {}} />);
    const labels = [...host.querySelectorAll('[role="toolbar"] button')].map((b) => b.getAttribute('aria-label'));
    expect(labels).toEqual(['Bold', 'Italic', 'Inline code', 'Bulleted list', 'Numbered list', 'Attach files']);
  });

  it('sets its height in lines with rows and maxRows', async () => {
    await render(<Message seen={() => {}} rows={2} maxRows={8} />);
    expect(box().getAttribute('style')).toContain('min-height: calc(2 * 1.55em + 20px)');
    const body = host.querySelector('.cn-rt-body') as HTMLElement;
    expect(body.style.maxHeight).toBe('calc(8 * 1.55em + 20px)');
    expect(body.style.overflowY).toBe('auto');
  });

  it('sends on Enter and adds nothing, and Shift+Enter breaks the line instead', async () => {
    const seen = vi.fn();
    const onSubmit = vi.fn();
    await render(<Message initial="hello" seen={seen} onSubmit={onSubmit} />);
    await toEnd();
    const enter = await key('Enter');
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(enter.defaultPrevented).toBe(true);
    expect(seen.mock.calls.every(([md]) => md === 'hello')).toBe(true);
    expect(box().querySelectorAll('p')).toHaveLength(1);
    await key('Enter', { shiftKey: true });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(box().querySelector('br')).not.toBeNull();
  });

  it('makes a new list item on Enter inside a list, and sends on Mod+Enter there', async () => {
    const seen = vi.fn();
    const onSubmit = vi.fn();
    await render(<Message initial="- one" seen={seen} onSubmit={onSubmit} />);
    await toEnd();
    await key('Enter');
    expect(onSubmit).not.toHaveBeenCalled();
    expect(box().querySelectorAll('li')).toHaveLength(2);
    await key('Enter', { ctrlKey: true });
    await key('Enter', { metaKey: true });
    expect(onSubmit).toHaveBeenCalled();
  });

  it('sends on Enter once the app hands over onSubmit after the field first draws', async () => {
    const onSubmit = vi.fn();
    await render(<Message initial="hello" seen={() => {}} />);
    await render(<Message initial="hello" seen={() => {}} onSubmit={onSubmit} />);
    await toEnd();
    await key('Enter');
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(box().querySelectorAll('p')).toHaveLength(1);
  });

  it('keeps Enter as a new paragraph without onSubmit', async () => {
    await render(<Message initial="hello" seen={() => {}} />);
    await toEnd();
    await key('Enter');
    expect(box().querySelectorAll('p')).toHaveLength(2);
  });

  it('keeps pasted text out when onPasteText takes it, and lets it in when not', async () => {
    const seen = vi.fn();
    const onPasteText = vi.fn((t: string) => t.length > 10);
    await render(<Message seen={seen} onPasteText={onPasteText} />);
    const long = await pasteText('a very long paste indeed');
    expect(onPasteText).toHaveBeenCalledWith('a very long paste indeed');
    expect(long.defaultPrevented).toBe(true);
    expect(box().textContent).toBe('');
    await pasteText('short');
    expect(box().textContent).toBe('short');
  });

  it('hides the label from sight with hideLabel and stays named by it', async () => {
    await render(<Message seen={() => {}} hideLabel />);
    const label = host.querySelector(`#${CSS.escape(box().getAttribute('aria-labelledby')!)}`)!;
    expect(label.textContent).toBe('Your message');
    expect(label.className).toBe('cn-visually-hidden');
  });
});

describe('RichText', () => {
  it('draws Markdown read-only and never draws raw HTML as HTML', async () => {
    await render(<RichText label="Message" value={'Hi **there**\n\n<script>alert(1)</script><img src=x onerror=alert(1)>'} />);
    const doc = host.querySelector('[role="document"]')!;
    expect(doc.getAttribute('contenteditable')).toBe('false');
    // Read-only by role; aria-readonly is not an allowed attribute on a document.
    expect(doc.hasAttribute('aria-readonly')).toBe(false);
    expect(doc.querySelector('strong')?.textContent).toBe('there');
    expect(doc.querySelector('script')).toBeNull();
    expect(doc.querySelector('[onerror]')).toBeNull();
  });

  it('shows a picture only through the resolver, and its words when it resolves to nothing', async () => {
    const resolve = (src: string) => (src === 'attachment:ok' ? 'https://files.example/ok.png' : null);
    await render(<RichText value={'![ok](attachment:ok) ![tracker](https://elsewhere.example/p.gif)'} resolveImage={resolve} />);
    await settle();
    const imgs = [...host.querySelectorAll('img:not(.ProseMirror-separator)')];
    expect(imgs.map((i) => i.getAttribute('src'))).toEqual(['https://files.example/ok.png']);
    expect(host.querySelector('.cn-rt-image-missing')?.textContent).toContain('tracker');
  });

  it('never loads or links a script address as a picture', async () => {
    await render(<RichText value={'![bad](javascript:alert(1)) ![ok](https://files.example/ok.png)'} />);
    await settle();
    expect([...host.querySelectorAll('img:not(.ProseMirror-separator)')].map((i) => i.getAttribute('src'))).toEqual(['https://files.example/ok.png']);
    expect([...host.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual(['https://files.example/ok.png']);
    expect(host.querySelector('.cn-rt-image-missing')?.textContent).toContain('bad');
  });

  it('draws pictures again when the app hands over a new resolver', async () => {
    const none: ImageResolver = () => null;
    const some: ImageResolver = () => 'blob:https://app.example/1';
    await render(<RichText value="![shot](attachment:1)" resolveImage={none} />);
    await settle();
    expect(host.querySelector('img:not(.ProseMirror-separator)')).toBeNull();
    await render(<RichText value="![shot](attachment:1)" resolveImage={some} />);
    await settle();
    expect(host.querySelector('img:not(.ProseMirror-separator)')?.getAttribute('src')).toBe('blob:https://app.example/1');
  });
});

describe('safeImageUrl', () => {
  it('keeps web, object, raster data and same-site addresses only', () => {
    for (const ok of ['https://a.example/p.png', 'http://a.example/p.png', 'blob:https://a.example/1', 'data:image/png;base64,AA', '/api/files/1', './p.png'])
      expect(safeImageUrl(ok)).toBe(ok);
    for (const bad of ['javascript:alert(1)', ' JavaScript:alert(1)', 'data:text/html,<b>', 'data:image/svg+xml,<svg>', '//evil.example/p.png', 'vbscript:x', '', null])
      expect(safeImageUrl(bad)).toBeNull();
  });
});

describe('AttachedFiles', () => {
  it('lists files with sizes and a named remove button', async () => {
    const onRemove = vi.fn();
    await render(<AttachedFiles files={[{ key: 'a', name: 'log.txt', size: 2048 }]} onRemove={onRemove} />);
    expect(host.textContent).toContain('log.txt');
    expect(host.textContent).toContain('2 KB');
    await act(async () => (host.querySelector('[aria-label="Remove log.txt"]') as HTMLButtonElement).click());
    expect(onRemove).toHaveBeenCalledWith('a');
  });

  it('formats sizes', () => {
    expect(formatBytes(830)).toBe('830 B');
    expect(formatBytes(3.1 * 1024 * 1024)).toBe('3.1 MB');
  });
});

describe('RichText streaming', () => {
  it('updates in place when value changes, keeping the same editor DOM', async () => {
    await render(<RichText value="Hello" />);
    const before = host.querySelector('.ProseMirror');
    expect(before?.textContent).toContain('Hello');
    await render(<RichText value="Hello **world**" />);
    const after = host.querySelector('.ProseMirror');
    expect(after).toBe(before);
    expect(after?.querySelector('strong')?.textContent).toBe('world');
  });
});
