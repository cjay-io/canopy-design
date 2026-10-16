// Accent math used outside the browser (PDF themes, emails, tests). The CSS derives
// the same tints with color-mix(), so apps only ever set --cn-accent.

export type Hex = `#${string}`;

const HEX = /^#[0-9a-fA-F]{6}$/;

export function isHex(value: string): value is Hex {
  return HEX.test(value);
}

function channels(hex: string): [number, number, number] {
  if (!isHex(hex)) throw new Error(`Expected a #RRGGBB color, got ${hex}`);
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

/** Mixes `a` toward `b` by `t` (0 keeps `a`, 1 gives `b`). */
export function mix(a: string, b: string, t: number): Hex {
  const A = channels(a);
  const B = channels(b);
  return `#${A.map((v, i) => Math.round(v + (B[i]! - v) * t).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

function luminance(hex: string): number {
  const lin = channels(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lin[0]! + 0.7152 * lin[1]! + 0.0722 * lin[2]!;
}

/** WCAG contrast ratio between two colors, from 1 to 21. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

export const NAV = '#15191C';

export interface AccentSet {
  accent: Hex;
  soft: Hex;
  ink: Hex;
  onDark: Hex;
  active: Hex;
  avatar: Hex;
}

/** Every light-theme tint Canopy derives from one accent. */
export function deriveAccent(accent: string): AccentSet {
  return {
    accent: mix(accent, accent, 0),
    soft: mix(accent, '#FFFFFF', 0.86),
    ink: mix(accent, '#000000', 0.25),
    onDark: mix(accent, '#FFFFFF', 0.5),
    active: mix(accent, NAV, 0.62),
    avatar: mix(accent, NAV, 0.25),
  };
}

export interface AccentCheck {
  ok: boolean;
  problems: string[];
}

/**
 * Checks that an accent keeps Canopy readable: white text on the accent and on the
 * active nav item, and accent ink on its soft tint, all at 4.5:1 or better.
 */
export function checkAccent(accent: string): AccentCheck {
  const s = deriveAccent(accent);
  const pairs: Array<[string, string, string]> = [
    ['white text on the accent', '#FFFFFF', s.accent],
    ['white text on the active nav item', '#FFFFFF', s.active],
    ['accent ink on the soft tint', s.ink, s.soft],
  ];
  const problems = pairs
    .filter(([, fg, bg]) => contrast(fg, bg) < 4.5)
    .map(([what, fg, bg]) => `${what} is ${contrast(fg, bg).toFixed(2)}:1, under 4.5:1`);
  return { ok: problems.length === 0, problems };
}
