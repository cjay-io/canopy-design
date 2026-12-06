import { describe, expect, it } from 'vitest';
import tokens from '../tokens.json' with { type: 'json' };
import { NAV, checkAccent, contrast, deriveAccent, mix } from '../src/color.js';
import { BRANDS } from '../stories/brands.js';

describe('mix', () => {
  it('mixes in OKLCH rather than linear sRGB', () => {
    // sRGB gave #DFEDE7 and #145F3E; OKLCH keeps perceptual strength uniform across hues.
    expect(mix('#1A7F53', '#FFFFFF', 0.86)).toBe('#E1EDE5');
    expect(mix('#1A7F53', '#000000', 0.25)).toBe('#0E5436');
  });

  it('keeps the accent hue when mixing toward a near-neutral dark base', () => {
    // Mixing orange #C2531A toward cool slate nav #15191C must stay warm brown-orange, not rotate to purple.
    expect(mix('#C2531A', '#15191C', 0.62)).toBe('#562E1D');
  });

  it('rejects colors that are not #RRGGBB', () => {
    expect(() => mix('green', '#FFFFFF', 0.5)).toThrow();
  });
});

describe('contrast', () => {
  it('gives 21 for black on white', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
  });
});

describe('deriveAccent', () => {
  it('derives every tint for light (default) and dark themes', () => {
    const light = deriveAccent('#1A7F53');
    const dark = deriveAccent('#1A7F53', 'dark');
    expect(Object.keys(light).sort()).toEqual(['accent', 'active', 'avatar', 'ink', 'onDark', 'soft']);
    expect(Object.keys(dark).sort()).toEqual(['accent', 'active', 'avatar', 'ink', 'onDark', 'soft']);
    expect(dark.soft).not.toBe(light.soft);
    expect(dark.ink).not.toBe(light.ink);
    expect(dark.active).not.toBe(light.active);
    expect(dark.ink).toBe(light.onDark);
  });
});

describe('checkAccent', () => {
  const toolbarBrands = Object.entries(BRANDS).map(([key, brand]) => [key, brand.accent] as const);

  it.each(toolbarBrands)('passes every light and dark check for toolbar brand %s (%s)', (_key, accent) => {
    const result = checkAccent(accent);
    expect(result.ok, result.problems.join('; ')).toBe(true);
    expect(result.problems).toEqual([]);
    expect(result.pairs.some((p) => p.theme === 'light')).toBe(true);
    expect(result.pairs.some((p) => p.theme === 'dark')).toBe(true);
    for (const pair of result.pairs) {
      expect(pair.ok, `${pair.theme}: ${pair.label} (${pair.ratio.toFixed(2)}:1)`).toBe(true);
      expect(pair.ratio).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(['#1A7F53', '#5B3BE0', '#C2531A', '#1F64B5'])('accepts the canvas accent %s', (accent) => {
    const result = checkAccent(accent);
    expect(result.ok).toBe(true);
    expect(result.problems).toEqual([]);
  });

  it('checks dark tinted sidebar nav text, muted nav text and active item for every toolbar brand', () => {
    expect(NAV).toBe(tokens.color.light.nav);
    for (const [id, brand] of Object.entries(BRANDS)) {
      expect(checkAccent(brand.accent).ok, id).toBe(true);
    }
    const lightFail = checkAccent('#F5D547');
    expect(lightFail.ok).toBe(false);
    expect(lightFail.problems.some((p) => /dark sidebar/.test(p))).toBe(true);
    expect(lightFail.problems.some((p) => /dark active nav item/.test(p))).toBe(true);
  });

  it('flags an accent too light for white text', () => {
    const result = checkAccent('#F5D547');
    expect(result.ok).toBe(false);
    expect(result.problems[0]).toMatch(/white text on the accent/);
  });

  it('flags an accent that passes light checks but fails in dark mode', () => {
    const result = checkAccent('#1A0A2E');
    expect(result.ok).toBe(false);
    expect(result.problems.some((p) => /dark/i.test(p))).toBe(true);
    expect(result.pairs.some((p) => p.theme === 'dark' && !p.ok)).toBe(true);
  });
});
