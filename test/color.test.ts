import { describe, expect, it } from 'vitest';
import tokens from '../tokens.json' with { type: 'json' };
import { BRANDS } from '../stories/brands.js';
import { NAV, checkAccent, contrast, deriveAccent, mix } from '../src/color.js';

describe('mix', () => {
  it('matches the design canvas formula', () => {
    // The canvas computed soft as mix(accent, white, 0.86) for the default green.
    expect(mix('#1A7F53', '#FFFFFF', 0.86)).toBe('#DFEDE7');
    expect(mix('#1A7F53', '#000000', 0.25)).toBe('#145F3E');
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

describe('checkAccent', () => {
  it.each(['#1A7F53', '#5B3BE0', '#C2531A', '#1F64B5'])('accepts the canvas accent %s', (accent) => {
    expect(checkAccent(accent)).toEqual({ ok: true, problems: [] });
  });

  it('checks dark tinted sidebar nav text, muted nav text and active item for every toolbar brand', () => {
    expect(NAV).toBe(tokens.color.light.nav);
    for (const [id, brand] of Object.entries(BRANDS)) {
      expect(checkAccent(brand.accent), id).toEqual({ ok: true, problems: [] });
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

  it('derives every tint', () => {
    expect(Object.keys(deriveAccent('#1A7F53')).sort()).toEqual(['accent', 'active', 'avatar', 'ink', 'onDark', 'soft']);
  });
});
