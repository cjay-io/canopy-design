import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import tokens from '../tokens.json' with { type: 'json' };

const css = readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8');
const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

function block(selector: string): string {
  const start = css.indexOf(selector);
  expect(start, `missing ${selector}`).toBeGreaterThan(-1);
  const open = css.indexOf('{', start);
  return css.slice(open, css.indexOf('}', open));
}

describe('tokens.css matches tokens.json', () => {
  const root = block(':root, .cn-root[data-theme="light"] {');
  const dark = block(':root[data-theme="dark"], .cn-root[data-theme="dark"]');
  const media = block(':root:not([data-theme="light"])');

  it.each(Object.entries(tokens.color.light))('light %s', (name, value) => {
    expect(root).toContain(`--cn-${kebab(name)}: ${value};`);
  });

  it.each(Object.entries(tokens.color.dark).filter(([n]) => !n.startsWith('navText') && n !== 'navMuted'))('dark %s', (name, value) => {
    expect(dark).toContain(`--cn-${kebab(name)}: ${value};`);
    expect(media).toContain(`--cn-${kebab(name)}: ${value};`);
  });

  it.each(Object.entries(tokens.radius))('radius %s', (name, value) => {
    expect(root).toContain(`--cn-radius-${name}: ${value};`);
  });

  it('default accent', () => {
    expect(root).toContain(`--cn-accent: ${tokens.accent.default};`);
  });
});

describe('character tokens', () => {
  const all = css;
  it.each(Object.entries(tokens.motion))('motion %s', (name, value) => {
    expect(all).toContain(`--cn-${kebab(name)}: ${value};`);
  });
  it('tilt follows the mark tilt, so a formal brand straightens everything', () => {
    expect(all).toContain('--cn-tilt: var(--cn-mark-tilt);');
  });
});
