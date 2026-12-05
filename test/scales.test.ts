import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Audit 9 to 11: every component rule in canopy.css takes its type, spacing, corners, elevation,
// layers, motion and colors from the named scales in tokens.css. The few raw values left are the
// documented exceptions listed here and in the README.
const css = readFileSync(new URL('../styles/canopy.css', import.meta.url), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '');

type Decl = { selector: string; prop: string; value: string };

/** Every declaration in a leaf rule, with its selector. @keyframes and custom properties are skipped. */
function declarations(): Decl[] {
  const out: Decl[] = [];
  const noKeyframes = css.replace(/@keyframes[^{]*\{(?:[^{}]*\{[^}]*\})*\s*\}/g, '');
  const rule = /([^{};]+)\{([^{}]*)\}/g;
  for (const m of noKeyframes.matchAll(rule)) {
    const selector = m[1]!.trim().replace(/\s+/g, ' ');
    if (selector.startsWith('@property')) continue;
    for (const part of m[2]!.split(/;(?![^(]*\))/)) {
      const i = part.indexOf(':');
      if (i < 0) continue;
      const prop = part.slice(0, i).trim();
      const value = part.slice(i + 1).trim();
      if (!prop || prop.startsWith('--')) continue;
      out.push({ selector, prop, value });
    }
  }
  return out;
}

const decls = declarations();
const where = (d: Decl) => `${d.selector} { ${d.prop}: ${d.value} }`;
/** Drop var(...) references (balanced) so only literal text is left to check. */
function withoutVars(value: string): string {
  let out = value;
  for (;;) {
    const next = out.replace(/var\([^()]*\)/g, '§');
    if (next === out) return out;
    out = next;
  }
}
const withoutUrls = (value: string) => value.replace(/url\("[^"]*"\)/g, 'url()');
/** Split on commas that are not inside parentheses. */
function topLevel(value: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < value.length; i++) {
    const c = value[i];
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (c === ',' && depth === 0) {
      parts.push(value.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(value.slice(start).trim());
  return parts;
}

/** Split on spaces that are not inside parentheses. */
function splitSpaces(value: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const c of value) {
    if (c === '(') depth++;
    if (c === ')') depth--;
    if (/\s/.test(c) && depth === 0) {
      if (current) parts.push(current);
      current = '';
    } else current += c;
  }
  if (current) parts.push(current);
  return parts;
}

describe('type comes from the named text steps', () => {
  it('found the component rules', () => {
    expect(decls.length).toBeGreaterThan(500);
  });

  it('every font-size is a --cn-text-* step', () => {
    const bad = decls.filter((d) => d.prop === 'font-size' && !/^var\(--cn-text-[a-z0-9]+\)$/.test(d.value));
    expect(bad.map(where)).toEqual([]);
  });

  it('font shorthands name their size by step too', () => {
    const bad = decls.filter((d) => d.prop === 'font' && d.value !== 'inherit' && /\d(\.\d+)?px/.test(withoutVars(d.value)));
    expect(bad.map(where)).toEqual([]);
  });

  it('the sign-in tagline is the one responsive exception, on its own named token', () => {
    const tagline = decls.find((d) => d.selector === '.cn-signin-tagline' && d.prop === 'font-size');
    expect(tagline?.value).toBe('var(--cn-text-hero)');
  });
});

describe('colors come from tokens', () => {
  it('no hex color in a component rule (outside data URLs)', () => {
    const bad = decls.filter((d) => /#[0-9a-f]{3,8}\b/i.test(withoutUrls(d.value)));
    expect(bad.map(where)).toEqual([]);
  });

  it('no rgb() or rgba() in a component rule', () => {
    const bad = decls.filter((d) => /\brgba?\(/i.test(d.value));
    expect(bad.map(where)).toEqual([]);
  });
});

describe('spacing comes from --cn-space-*', () => {
  const spacing = /^(padding|margin)(-(top|right|bottom|left|inline|block)(-(start|end))?)?$|^(gap|row-gap|column-gap)$/;
  it('paddings, margins and gaps use only 1px and 2px optical nudges as raw lengths', () => {
    const bad = decls.filter((d) => {
      if (!spacing.test(d.prop)) return false;
      const raw = [...withoutVars(d.value).matchAll(/(\d+(?:\.\d+)?)px/g)].map((m) => Number(m[1]));
      return raw.some((n) => n !== 1 && n !== 2);
    });
    expect(bad.map(where)).toEqual([]);
  });

  it('keeps the nudges few', () => {
    const nudges = decls.filter((d) => spacing.test(d.prop) && /\b[12]px/.test(withoutVars(d.value)));
    expect(nudges.length).toBeLessThanOrEqual(30);
  });
});

describe('corners use the five radius steps', () => {
  it('every border-radius is a step, a corner worked out from one, a shape, or a 4px-or-less detail', () => {
    const bad = decls.filter((d) => {
      if (d.prop !== 'border-radius') return false;
      if (d.value === 'inherit') return false;
      const corners = splitSpaces(d.value);
      return !corners.every((c) =>
        /^var\(--cn-radius-(xs|sm|md|lg|xl|pill)\)$/.test(c) ||
        /^calc\(var\(--cn-radius-(xs|sm|md|lg|xl)\) [-+] (var\(--cn-space-\d\)|\d+(\.\d+)?px)\)$/.test(c) ||
        c === '0' || c === '50%' ||
        (/^\d+px$/.test(c) && parseInt(c, 10) <= 4),
      );
    });
    expect(bad.map(where)).toEqual([]);
  });

  it('components use the steps, not the old role names', () => {
    const bad = decls.filter((d) => /--cn-radius-(shell|panel|control|nav|check)\b/.test(d.value));
    expect(bad.map(where)).toEqual([]);
  });
});

describe('elevation, layers and motion come from tokens', () => {
  it('every shadow with blur is a --cn-shadow-* token; the rest are flat rings', () => {
    const bad = decls.filter((d) => {
      if (d.prop !== 'box-shadow' || d.value === 'none') return false;
      return !topLevel(d.value).every((s) => /^var\(--cn-shadow-(sm|md|lg)\)$/.test(s) || /^(inset )?0 0 0 \d+(\.\d+)?px /.test(s));
    });
    expect(bad.map(where)).toEqual([]);
  });

  it('page-level z-index values are --cn-layer-* tokens; only small local stacking stays raw', () => {
    const bad = decls.filter((d) => d.prop === 'z-index' && !/^var\(--cn-layer-[a-z]+\)$/.test(d.value) && !(Math.abs(Number(d.value)) <= 3));
    expect(bad.map(where)).toEqual([]);
  });

  it('transition and animation timings are --cn-duration-* tokens (looping spinners aside)', () => {
    const bad = decls.filter((d) => {
      if (!/^(transition|animation)$/.test(d.prop) || d.value === 'none') return false;
      if (d.prop === 'animation' && /\binfinite\b/.test(d.value)) return false;
      return /\b\d+(\.\d+)?m?s\b/.test(withoutVars(d.value));
    });
    expect(bad.map(where)).toEqual([]);
  });

  it('the snap easing is kept for tilt', () => {
    const snaps = decls.filter((d) => d.value.includes('--cn-ease-snap')).map((d) => d.selector);
    const tilting = ['.cn-nav-icon', '.cn-check input', '.cn-step-no', '.cn-tab-count', '.cn-lead-tile', '.cn-hold-icon', '.cn-tri-thumb'];
    expect(snaps.filter((s) => !tilting.includes(s))).toEqual([]);
  });
});

describe('raised surfaces', () => {
  const rule = (selector: string) => decls.filter((d) => d.selector === selector);
  it('the menu commits to its shadow, with no border as well', () => {
    const menu = rule('.cn-menu');
    expect(menu.find((d) => d.prop === 'box-shadow')?.value).toBe('var(--cn-shadow-md)');
    expect(menu.find((d) => d.prop === 'border')?.value).toBe('0');
  });

  it.each(['.cn-menu', '.cn-dialog', '.cn-sheet-body', '.cn-drawer-body'])('%s sits on the raised surface, which lightens in dark mode', (selector) => {
    expect(rule(selector).find((d) => d.prop === 'background')?.value).toBe('var(--cn-surface-raised)');
  });
});
