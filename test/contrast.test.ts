import { describe, expect, it } from 'vitest';
import tokens from '../tokens.json' with { type: 'json' };
import { BRANDS } from '../stories/brands.js';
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

function rgbToLab(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047;
  const y = (r * 0.2126729 + g * 0.7151522 + b * 0.0721750) / 1.0;
  const z = (r * 0.0193339 + g * 0.1191920 + b * 0.9503041) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const [fx, fy, fz] = [f(x), f(y), f(z)];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function deltaE(a: string, b: string): number {
  const [l1, a1, b1] = rgbToLab(a);
  const [l2, a2, b2] = rgbToLab(b);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

// Pre-warm baseline contrast minimums from before Audit 14: warming the neutral ramp must never drop contrast.
const CONTRAST_FLOOR: Record<'light' | 'dark', Record<string, Record<string, number>>> = {
  light: {
    text: { ground: 15.21, surface: 17.66, surfaceSunk: 15.77, surfaceHover: 16.2, surfaceRaised: 17.66 },
    textSoft: { ground: 7.45, surface: 8.65, surfaceSunk: 7.73, surfaceHover: 7.93, surfaceRaised: 8.65 },
    textMuted: { ground: 4.83, surface: 5.61, surfaceSunk: 5.01, surfaceHover: 5.15, surfaceRaised: 5.61 },
    textFaint: { ground: 4.55, surface: 5.29, surfaceSunk: 4.72, surfaceHover: 4.85, surfaceRaised: 5.29 },
    navText: { nav: 13.02, navRaised: 10.99 },
    navMuted: { nav: 5.7, navRaised: 4.8 },
  },
  dark: {
    text: { ground: 16.19, surface: 14.59, surfaceSunk: 13.19, surfaceHover: 13.68, surfaceRaised: 13.52 },
    textSoft: { ground: 11.58, surface: 10.43, surfaceSunk: 9.44, surfaceHover: 9.78, surfaceRaised: 9.67 },
    textMuted: { ground: 7.55, surface: 6.8, surfaceSunk: 6.15, surfaceHover: 6.38, surfaceRaised: 6.3 },
    textFaint: { ground: 5.66, surface: 5.1, surfaceSunk: 4.61, surfaceHover: 4.78, surfaceRaised: 4.72 },
    navText: { nav: 13.74, navRaised: 11.57 },
    navMuted: { nav: 6.01, navRaised: 5.06 },
  },
};

describe('warm neutral temperature', () => {
  it("light and dark ink and nav tokens share the ground's warm hue without losing contrast", () => {
    const warmRef = tokens.color.light.ground;
    const lightNeutrals = [
      'ground', 'surfaceSunk', 'surfaceHover', 'line', 'border',
      'edge', 'ringIdle', 'trackOff',
      'text', 'textSoft', 'textMuted', 'textFaint',
      'nav', 'navRaised', 'navText', 'navMuted',
    ] as const;
    for (const key of lightNeutrals) {
      const hex = tokens.color.light[key];
      expect(hueDistance(hex, warmRef), `light.${key} (${hex}, ${hueOf(hex).toFixed(1)}°)`).toBeLessThanOrEqual(15);
    }

    const darkNeutrals = [
      'ground', 'surface', 'surfaceSunk', 'surfaceHover', 'surfaceRaised', 'line', 'border',
      'edge', 'ringIdle', 'trackOff',
      'text', 'textSoft', 'textMuted', 'textFaint',
      'nav', 'navRaised', 'navText', 'navMuted',
    ] as const;
    for (const key of darkNeutrals) {
      const hex = tokens.color.dark[key];
      expect(hueDistance(hex, warmRef), `dark.${key} (${hex}, ${hueOf(hex).toFixed(1)}°)`).toBeLessThanOrEqual(15);
    }

    for (const scheme of ['light', 'dark'] as const) {
      const c = tokens.color[scheme] as Record<string, string>;
      for (const [fg, targets] of Object.entries(CONTRAST_FLOOR[scheme])) {
        for (const [bg, min] of Object.entries(targets)) {
          expect(contrast(c[fg]!, c[bg]!), `${scheme} ${fg} on ${bg}`).toBeGreaterThanOrEqual(min);
        }
      }
    }
  });
});

describe('dark tinted sidebar contrast and separation', () => {
  const dark = tokens.color.dark;
  const brandEntries = Object.entries(BRANDS).map(([id, b]) => [id, b.accent] as const);

  it.each(brandEntries)('%s dark tinted sidebar is distinct from ground and work panel and keeps 4.5:1 nav text and active item', (id, accent) => {
    const tintedNav = mix(accent, dark.nav, 0.74);
    const tintedRaised = mix(accent, dark.navRaised, 0.74);
    const active = mix(accent, tintedNav, 0.62);
    const onDark = mix(accent, '#FFFFFF', 0.5);

    // Perceptually distinct from both dark ground and dark work panel (Delta-E >= 15).
    expect(deltaE(tintedNav, dark.ground), `${id} nav vs ground Delta-E`).toBeGreaterThanOrEqual(15);
    expect(deltaE(tintedNav, dark.surface), `${id} nav vs surface Delta-E`).toBeGreaterThanOrEqual(15);
    expect(contrast(tintedNav, dark.ground), `${id} nav vs ground contrast`).toBeGreaterThanOrEqual(1.18);

    // Every nav text pair stays >= 4.5:1 on the tinted dark sidebar.
    expect(contrast(dark.navText, tintedNav), `${id} navText on dark nav`).toBeGreaterThanOrEqual(4.5);
    expect(contrast(dark.navMuted, tintedNav), `${id} navMuted on dark nav`).toBeGreaterThanOrEqual(4.5);
    expect(contrast(dark.navText, tintedRaised), `${id} navText on dark navRaised`).toBeGreaterThanOrEqual(4.5);
    expect(contrast(dark.navMuted, tintedRaised), `${id} navMuted on dark navRaised`).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#FFFFFF', active), `${id} white on dark active`).toBeGreaterThanOrEqual(4.5);
    expect(contrast(onDark, tintedNav), `${id} onDark on dark nav`).toBeGreaterThanOrEqual(4.5);
    expect(contrast(onDark, active), `${id} onDark count on dark active`).toBeGreaterThanOrEqual(4.5);
  });
});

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
