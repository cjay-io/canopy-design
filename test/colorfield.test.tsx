// @vitest-environment happy-dom
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ColorField } from '../src/index.js';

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

/** Types into a controlled input the way a person would, so React hears it. */
const type = (input: HTMLInputElement, text: string) =>
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, text);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });

function Picker({ initial = '#4E7D1E' }: { initial?: string }) {
  const [hex, setHex] = useState(initial);
  return <ColorField label="Your own color" hint="Six hex digits" value={hex} onChange={setHex} />;
}

const swatch = () => host.querySelector('input[type="color"]') as HTMLInputElement;
const text = () => host.querySelector('input[type="text"]') as HTMLInputElement;

describe('ColorField', () => {
  it('labels both inputs and ties the hint to the hex box', () => {
    const html = renderToStaticMarkup(<ColorField label="Your own color" hint="Six hex digits" value="#4E7D1E" onChange={() => {}} />);
    const div = document.createElement('div');
    div.innerHTML = html;
    const hex = div.querySelector('input[type="text"]')!;
    const pick = div.querySelector('input[type="color"]')!;
    expect(div.querySelector(`label[for="${hex.id}"]`)?.textContent).toBe('Your own color');
    expect(pick.getAttribute('aria-label')).toBe('Your own color picker');
    expect(hex.getAttribute('aria-describedby')).toBe(div.querySelector('.cn-hint')!.id);
  });

  it('shows the same color in the swatch and the hex box', async () => {
    await act(async () => root.render(<Picker />));
    expect(text().value).toBe('#4E7D1E');
    expect(swatch().value.toLowerCase()).toBe('#4e7d1e');
  });

  it('moves the swatch when a full hex code is typed, and takes one typed without #', async () => {
    await act(async () => root.render(<Picker />));
    type(text(), '#1F64B5');
    expect(swatch().value.toLowerCase()).toBe('#1f64b5');
    type(text(), '2B6CB0');
    expect(text().value).toBe('#2B6CB0');
    expect(swatch().value.toLowerCase()).toBe('#2b6cb0');
  });

  it('keeps a half-typed code in the box without moving the swatch', async () => {
    await act(async () => root.render(<Picker />));
    type(text(), '#1F6');
    expect(text().value).toBe('#1F6');
    expect(swatch().value.toLowerCase()).toBe('#4e7d1e');
  });

  it('writes the picked color into the hex box', async () => {
    await act(async () => root.render(<Picker />));
    type(swatch(), '#c2457a');
    expect(text().value).toBe('#C2457A');
  });

  it('marks both inputs invalid and shows the error in place of the hint', () => {
    const html = renderToStaticMarkup(<ColorField label="Accent" hint="Six hex digits" error="Use six hex digits" value="#12" onChange={() => {}} />);
    expect(html).toContain('data-invalid="true"');
    expect(html).toContain('Use six hex digits');
    expect(html).not.toContain('Six hex digits<');
    expect(html).toContain('aria-invalid="true"');
  });

  it('disables both inputs', () => {
    const html = renderToStaticMarkup(<ColorField label="Accent" value="#4E7D1E" onChange={() => {}} disabled />);
    expect(html.match(/disabled=""/g)).toHaveLength(2);
  });
});
