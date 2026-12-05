import { describe, expect, it } from 'vitest';
import tokens from '../tokens.json' with { type: 'json' };
import { contrast, mix } from '../src/color.js';

// Every text color a component puts on a surface must reach 4.5:1.
function hueOf(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return 0;
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return h * 60;
}

function hueDistance(a: string, b: string): number {
  const diff = Math.abs(hueOf(a) - hueOf(b)) % 360;
  return Math.min(diff, 360 - diff);
}

describe.each(['light', 'dark'] as const)('%s text contrast', (scheme) => {
  const c = { ...tokens.color.light, ...tokens.color[scheme] } as Record<string, string>;
  const surfaces = { ground: c.ground!, surface: c.surface!, surfaceSunk: c.surfaceSunk!, surfaceHover: c.surfaceHover!, surfaceRaised: c.surfaceRaised! };
  it.each(['text', 'textSoft', 'textMuted', 'textFaint', 'danger', 'success', 'warning', 'info'] as const)('%s reads on every surface', (fg) => {
    expect(c[fg], `missing token ${fg}`).toBeDefined();
    for (const [name, bg] of Object.entries(surfaces)) {
      expect(contrast(c[fg]!, bg), `${fg} on ${name}`).toBeGreaterThanOrEqual(4.5);
    }
  });
  it.each(['success', 'warning', 'info', 'danger'] as const)('%s and its derived ink read at 4.5:1 on its soft fill', (tone) => {
    const base = c[tone];
    expect(base, `missing token ${tone}`).toBeDefined();
    const soft = scheme === 'light' ? mix(base!, '#FFFFFF', 0.86) : mix(base!, c.surface!, 0.78);
    const ink = scheme === 'light' ? mix(base!, '#000000', 0.25) : mix(base!, '#FFFFFF', 0.5);
    expect(contrast(base!, soft), `${tone} on ${tone}-soft`).toBeGreaterThanOrEqual(4.5);
    expect(contrast(ink, soft), `${tone}-ink on ${tone}-soft`).toBeGreaterThanOrEqual(4.5);
  });
  it('danger reads on its notice tint', () => {
    expect(contrast(c.danger!, mix(c.danger!, c.surface!, 0.9))).toBeGreaterThanOrEqual(4.5);
  });
  it('danger is a red and separated by at least 15 degrees from focus; warning stays clear of focus and danger', () => {
    const h = hueOf(c.danger!);
    expect(h <= 12 || h >= 345, `danger hue ${h.toFixed(1)}° should be red`).toBe(true);
    expect(hueDistance(c.danger!, c.focus!), 'danger vs focus hue distance').toBeGreaterThanOrEqual(15);
    expect(c.warning, 'missing token warning').toBeDefined();
    expect(hueDistance(c.warning!, c.focus!), 'warning vs focus hue distance').toBeGreaterThanOrEqual(15);
    expect(hueDistance(c.warning!, c.danger!), 'warning vs danger hue distance').toBeGreaterThanOrEqual(30);
  });
  it.each(['edge', 'ringIdle', 'trackOff'] as const)('%s control graphics reach 3:1 on every surface', (tok) => {
    expect(c[tok], `missing token ${tok}`).toBeDefined();
    for (const [name, bg] of Object.entries(surfaces)) {
      expect(contrast(c[tok]!, bg), `${tok} on ${name}`).toBeGreaterThanOrEqual(3);
    }
  });
  it('trackOff keeps 3:1 against the white switch thumb', () => {
    expect(c.trackOff, 'missing token trackOff').toBeDefined();
    expect(contrast(c.trackOff!, '#FFFFFF'), 'trackOff vs white thumb').toBeGreaterThanOrEqual(3);
  });
  it('sidebar text reads on the sidebar and its hover', () => {
    for (const fg of [c.navText!, c.navMuted!]) {
      for (const bg of [c.nav!, c.navRaised!]) expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

// Tag text is the tag color mixed 60% into the text color, on the tag color at 12% over
// the surface (styles/canopy.css .cn-tag). Every palette color and the sample accents must read.
describe.each(['light', 'dark'] as const)('%s tag contrast', (scheme) => {
  const c = { ...tokens.color.light, ...tokens.color[scheme] };
  const colors = [...Object.values(tokens.color.tag), '#1A7F53', '#1F64B5', '#5B3BE0', '#C2531A'];
  it.each(colors)('%s tag text reads on its tint', (tag) => {
    expect(contrast(mix(tag, c.text, 0.4), mix(tag, c.surface, 0.88))).toBeGreaterThanOrEqual(4.5);
  });
});

// The brand label: on the site it is the accent mixed 60% into the text color, on the page
// ground or a surface; on the sidebar it is --cn-accent-on-dark (half white) on the sidebar color.
describe.each(['light', 'dark'] as const)('%s brand label contrast', (scheme) => {
  const c = { ...tokens.color.light, ...tokens.color[scheme] };
  it.each(['#4E7D1E', '#1A7F53', '#1F64B5', '#5B3BE0', '#C2531A', '#7A2E8E'])('%s label reads in the site header and the sidebar', (accent) => {
    for (const bg of [c.ground, c.surface]) expect(contrast(mix(accent, c.text, 0.4), bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(mix(accent, '#FFFFFF', 0.5), c.nav)).toBeGreaterThanOrEqual(4.5);
  });
});
