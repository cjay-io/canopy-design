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

  const derivedNav = new Set(['nav', 'navRaised']);

  it.each(Object.entries(tokens.color.light).filter(([n]) => !derivedNav.has(n)))('light %s', (name, value) => {
    expect(root).toContain(`--cn-${kebab(name)}: ${value};`);
  });

  it('derives --cn-nav and --cn-nav-raised from scheme inputs so dark mode tints them with --cn-accent', () => {
    expect(root).toContain(`--cn-nav-base: ${tokens.color.light.nav};`);
    expect(root).toContain(`--cn-nav-raised-base: ${tokens.color.light.navRaised};`);
    expect(root).toContain('--cn-nav-mix: 0%;');

    expect(dark).toContain(`--cn-nav-base: ${tokens.color.dark.nav};`);
    expect(dark).toContain(`--cn-nav-raised-base: ${tokens.color.dark.navRaised};`);
    expect(dark).toContain('--cn-nav-mix: 26%;');
    expect(media).toContain(`--cn-nav-base: ${tokens.color.dark.nav};`);
    expect(media).toContain(`--cn-nav-raised-base: ${tokens.color.dark.navRaised};`);
    expect(media).toContain('--cn-nav-mix: 26%;');

    const derived = block(':root, .cn-root {');
    expect(derived).toContain('--cn-nav: color-mix(in srgb, var(--cn-accent) var(--cn-nav-mix), var(--cn-nav-base));');
    expect(derived).toContain('--cn-nav-raised: color-mix(in srgb, var(--cn-accent) var(--cn-nav-mix), var(--cn-nav-raised-base));');
  });

  it.each(Object.entries(tokens.color.dark).filter(([n]) => !n.startsWith('navText') && n !== 'navMuted' && !derivedNav.has(n)))('dark %s', (name, value) => {
    expect(dark).toContain(`--cn-${kebab(name)}: ${value};`);
    expect(media).toContain(`--cn-${kebab(name)}: ${value};`);
  });

  const aliases = (tokens as { radiusAlias?: Record<string, string> }).radiusAlias ?? {};
  it.each(Object.entries(tokens.radius).filter(([n]) => !(n in aliases)))('radius step %s', (name, value) => {
    expect(root).toContain(`--cn-radius-${name}: ${value};`);
  });

  it('has five radius steps plus the pill shape', () => {
    expect(Object.keys(tokens.radius).filter((n) => !(n in aliases))).toEqual(['xs', 'sm', 'md', 'lg', 'xl', 'pill']);
  });

  it.each(['shell', 'panel', 'control', 'nav', 'check'])('radius %s stays published as an alias of a step', (name) => {
    const step = aliases[name];
    expect(step, `radiusAlias.${name}`).toBeDefined();
    expect(root).toContain(`--cn-radius-${name}: var(--cn-radius-${step});`);
    expect((tokens.radius as Record<string, string>)[name]).toBe((tokens.radius as Record<string, string>)[step!]);
  });

  it.each(Object.entries((tokens as { text?: Record<string, string> }).text ?? {}))('text %s', (name, value) => {
    expect(root).toContain(`--cn-text-${name}: ${value};`);
  });

  it('has the eight text steps the audit names', () => {
    const text = (tokens as { text?: Record<string, string> }).text ?? {};
    expect(['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl'].map((k) => text[k])).toEqual(['12px', '13px', '14px', '16px', '18px', '23px', '28px', '36px']);
  });

  it.each(Object.entries(tokens.space))('space %s', (name, value) => {
    expect(root).toContain(`--cn-space-${name}: ${value};`);
  });

  it('defines the two control height tokens (40px and compact 32px)', () => {
    const control = (tokens as { control?: Record<string, string> }).control;
    expect(control).toEqual({ h: '40px', hSm: '32px' });
    expect(root).toContain('--cn-control-h: 40px;');
    expect(root).toContain('--cn-control-h-sm: 32px;');
  });

  it('defines the coarse-pointer target size', () => {
    expect(tokens.touchTarget).toBe('44px');
    expect(root).toContain(`--cn-touch-target: ${tokens.touchTarget};`);
  });

  it.each(Object.entries(tokens.density))('matches the %s density tokens', (mode, values) => {
    const density = block(`[data-density="${mode}"]`);
    for (const [name, value] of Object.entries(values)) {
      expect(density).toContain(`--cn-density-${kebab(name)}: ${value};`);
    }
  });

  it.each(Object.entries((tokens as { layer?: Record<string, number> }).layer ?? {}))('layer %s', (name, value) => {
    expect(root).toContain(`--cn-layer-${name}: ${value};`);
  });

  it('has named layers in the order they stack', () => {
    const layer = (tokens as { layer?: Record<string, number> }).layer ?? {};
    expect(Object.keys(layer)).toEqual(['sticky', 'float', 'bar', 'overlay', 'toast']);
    const values = Object.values(layer);
    expect([...values].sort((a, b) => a - b)).toEqual(values);
  });

  const shadow = (tokens as { shadow?: { light: Record<string, string>; dark: Record<string, string> } }).shadow;
  it('has three elevation shadows in each theme', () => {
    expect(Object.keys(shadow?.light ?? {})).toEqual(['sm', 'md', 'lg']);
    expect(Object.keys(shadow?.dark ?? {})).toEqual(['sm', 'md', 'lg']);
  });

  it.each(Object.entries(shadow?.light ?? {}))('light shadow %s', (name, value) => {
    expect(root).toContain(`--cn-shadow-${name}: ${value};`);
  });

  it.each(Object.entries(shadow?.dark ?? {}))('dark shadow %s', (name, value) => {
    expect(dark).toContain(`--cn-shadow-${name}: ${value};`);
    expect(media).toContain(`--cn-shadow-${name}: ${value};`);
  });

  it.each(Object.entries((tokens.color as { fixed?: Record<string, string> }).fixed ?? {}))('fixed color %s', (name, value) => {
    expect(root).toContain(`--cn-${kebab(name)}: ${value};`);
  });

  it('dark raised surfaces are lighter than the surface under them', () => {
    const lum = (hex: string) => parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) + parseInt(hex.slice(5, 7), 16);
    const d = tokens.color.dark as Record<string, string>;
    expect(d.surfaceRaised, 'color.dark.surfaceRaised').toBeDefined();
    expect(lum(d.surfaceRaised!)).toBeGreaterThan(lum(d.surface!));
  });

  it('default accent', () => {
    expect(root).toContain(`--cn-accent: ${tokens.accent.default};`);
  });

  it('derives every accent tint in OKLCH', () => {
    const derived = block(':root, .cn-root {');
    for (const token of ['--cn-accent-soft', '--cn-accent-ink', '--cn-accent-on-dark', '--cn-accent-active', '--cn-accent-avatar']) {
      expect(derived).toMatch(new RegExp(`${token}:\\s*color-mix\\(in oklch,`));
    }
    expect((tokens.accent as { space?: string }).space).toBe('oklch');
  });

  const derived = block(':root, .cn-root {');
  it.each(['success', 'warning', 'info', 'danger'] as const)('status %s exists in both themes with derived soft and ink tints', (name) => {
    expect((tokens.color.light as Record<string, string>)[name], `tokens.color.light.${name}`).toBeDefined();
    expect((tokens.color.dark as Record<string, string>)[name], `tokens.color.dark.${name}`).toBeDefined();
    expect(derived).toContain(`--cn-${name}-soft: color-mix(in srgb, var(--cn-${name}) var(--cn-soft-mix), var(--cn-soft-base));`);
    expect(derived).toContain(`--cn-${name}-ink: color-mix(in srgb, var(--cn-${name}) var(--cn-ink-mix), var(--cn-ink-base));`);
  });
});

describe('character tokens', () => {
  const all = css;
  it.each(Object.entries(tokens.motion))('motion %s', (name, value) => {
    expect(all).toContain(`--cn-${kebab(name)}: ${value};`);
  });
  it('has three UI durations beside the signature hold and undo timings', () => {
    expect(Object.keys(tokens.motion)).toEqual(expect.arrayContaining(['durationFast', 'durationBase', 'durationSlow', 'easeSnap']));
  });
  it('tilt follows the mark tilt, so a formal brand straightens everything', () => {
    expect(all).toContain('--cn-tilt: var(--cn-mark-tilt);');
  });
});
