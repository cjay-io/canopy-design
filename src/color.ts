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

export const NAV: Hex = '#191816';
export const NAV_DARK_BASE: Hex = '#131210';
export const NAV_DARK_RAISED_BASE: Hex = '#22201D';
export const NAV_TEXT: Hex = '#E0DDD7';
export const NAV_MUTED: Hex = '#A5A199';

export interface AccentSet {
  accent: Hex;
  soft: Hex;
  ink: Hex;
  onDark: Hex;
  active: Hex;
  avatar: Hex;
}

export interface DarkNavSet {
  nav: Hex;
  navRaised: Hex;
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

/** Dark-theme nav surfaces tinted 26% with the brand accent so the sidebar card stays distinct. */
export function deriveDarkNav(accent: string): DarkNavSet {
  const nav = mix(accent, NAV_DARK_BASE, 0.74);
  const navRaised = mix(accent, NAV_DARK_RAISED_BASE, 0.74);
  return {
    nav,
    navRaised,
    active: mix(accent, nav, 0.62),
    avatar: mix(accent, nav, 0.25),
  };
}

export interface AccentCheck {
  ok: boolean;
  problems: string[];
}

/**
 * Checks that an accent keeps Canopy readable in light and dark themes: white text on the accent
 * and active nav items, accent ink on its soft tint, and nav text, muted nav text and on-dark
 * accent on the dark tinted sidebar, all at 4.5:1 or better.
 */
export function checkAccent(accent: string): AccentCheck {
  const s = deriveAccent(accent);
  const d = deriveDarkNav(accent);
  const pairs: Array<[string, string, string]> = [
    ['white text on the accent', '#FFFFFF', s.accent],
    ['white text on the active nav item', '#FFFFFF', s.active],
    ['accent ink on the soft tint', s.ink, s.soft],
    ['nav text on the dark sidebar', NAV_TEXT, d.nav],
    ['muted nav text on the dark sidebar', NAV_MUTED, d.nav],
    ['muted nav text on a hovered dark nav item', NAV_MUTED, d.navRaised],
    ['white text on the dark active nav item', '#FFFFFF', d.active],
    ['on-dark accent on the dark sidebar', s.onDark, d.nav],
  ];
  const problems = pairs
    .filter(([, fg, bg]) => contrast(fg, bg) < 4.5)
    .map(([what, fg, bg]) => `${what} is ${contrast(fg, bg).toFixed(2)}:1, under 4.5:1`);
  return { ok: problems.length === 0, problems };
}
