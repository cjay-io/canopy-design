// @vitest-environment happy-dom
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AttachedFiles, RichText, RichTextField, formatBytes, type InlineImage } from '../src/index.js';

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

function Controlled({ initial = '', onFiles, seen }: { initial?: string; onFiles?: (f: File[]) => InlineImage[] | void; seen: (md: string) => void }) {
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
});

describe('RichText', () => {
  it('draws Markdown read-only and never draws raw HTML as HTML', async () => {
    await render(<RichText label="Message" value={'Hi **there**\n\n<script>alert(1)</script><img src=x onerror=alert(1)>'} />);
    const doc = host.querySelector('[role="document"]')!;
    expect(doc.getAttribute('contenteditable')).toBe('false');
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
