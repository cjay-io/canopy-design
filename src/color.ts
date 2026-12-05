// Accent math used outside the browser (PDF themes, emails, tests). The CSS derives
// the same tints with color-mix(in oklch, ...), so apps only ever set --cn-accent.

export type Hex = `#${string}`;
export type Theme = 'light' | 'dark';

const HEX = /^#[0-9a-fA-F]{6}$/;
const ACHROMATIC_EPS = 1e-6;
const NEAR_NEUTRAL_CHROMA = 0.02;

export function isHex(value: string): value is Hex {
  return HEX.test(value);
}

function channels(hex: string): [number, number, number] {
  if (!isHex(hex)) throw new Error(`Expected a #RRGGBB color, got ${hex}`);
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function linearToSrgb(c: number): number {
  const clamped = Math.max(0, Math.min(1, c));
  return clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * clamped ** (1 / 2.4) - 0.055;
}

// CSS Color 4 matrices: linear sRGB -> XYZ D65 -> LMS -> Oklab -> OKLCH.
function hexToOklch(hex: string): [number, number, number] {
  const [r, g, b] = channels(hex).map((v) => srgbToLinear(v / 255)) as [number, number, number];
  const x = 0.41239079926595934 * r + 0.357584339383878 * g + 0.1804807884018343 * b;
  const y = 0.21263900587151027 * r + 0.715168678767756 * g + 0.07219231536073371 * b;
  const z = 0.01933081871559182 * r + 0.11919477979462598 * g + 0.9505321522496607 * b;

  const l = 0.819022437996703 * x + 0.3619062600528904 * y - 0.1288737815209879 * z;
  const m = 0.0329836539323885 * x + 0.9292868615863434 * y + 0.0361446663506424 * z;
  const s = 0.0481771893596242 * x + 0.2642395317527308 * y + 0.6335478284694309 * z;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  const L = 0.210454268309314 * l_ + 0.7936177747023054 * m_ - 0.0040720430116193 * s_;
  const a = 1.9779985324311684 * l_ - 2.4285922420485799 * m_ + 0.450593709617411 * s_;
  const b_ = 0.0259040424655478 * l_ + 0.7827717124575296 * m_ - 0.8086757549230774 * s_;

  const C = Math.hypot(a, b_);
  const H = C < ACHROMATIC_EPS ? Number.NaN : ((Math.atan2(b_, a) * 180) / Math.PI + 360) % 360;
  return [L, C, H];
}

function oklchToHex([L, C, H]: [number, number, number]): Hex {
  const rad = ((Number.isNaN(H) ? 0 : H) * Math.PI) / 180;
  const a = C * Math.cos(rad);
  const b = C * Math.sin(rad);

  const l_ = L + 0.3963377773761749 * a + 0.2158037573099136 * b;
  const m_ = L - 0.1055613458156586 * a - 0.0638541728258133 * b;
  const s_ = L - 0.0894841775298119 * a - 1.2914855480194092 * b;

  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;

  const x = 1.2268798758459243 * l - 0.5578149944602171 * m + 0.2813910456659647 * s;
  const y = -0.0405757452148008 * l + 1.112286803280317 * m - 0.0717110580655164 * s;
  const z = -0.0763729366746601 * l - 0.4214933324022432 * m + 1.5869240198367816 * s;

  const r = 3.2409699419045226 * x - 1.537383177570094 * y - 0.4986107602930034 * z;
  const g = -0.9692436362808796 * x + 1.8759675015077202 * y + 0.04155505740717559 * z;
  const b_ = 0.05563007969699366 * x - 0.20397695888897652 * y + 1.0569715142428786 * z;

  return `#${[r, g, b_]
    .map((v) => Math.round(linearToSrgb(v) * 255).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

/** Mixes `a` toward `b` by `t` in OKLCH (0 keeps `a`, 1 gives `b`), matching CSS `color-mix(in oklch, ...)`. */
export function mix(a: string, b: string, t: number): Hex {
  return mixOklch(a, b, t);
}

function mixOklch(a: string, b: string, t: number, ignoreBaseHue = false): Hex {
  channels(a);
  channels(b);
  if (t <= 0) return a.toUpperCase() as Hex;
  if (t >= 1) return b.toUpperCase() as Hex;

  const [La, Ca, rawHa] = hexToOklch(a);
  const [Lb, Cb, rawHb] = hexToOklch(b);

  // Match tokens.css (`oklch(from base l c none)`) and Chromium: mixing a chromatic color
  // with a near-neutral surface/nav keeps the chromatic color's hue instead of rotating.
  const Ha = Ca < NEAR_NEUTRAL_CHROMA && Cb >= NEAR_NEUTRAL_CHROMA ? Number.NaN : rawHa;
  const Hb = ignoreBaseHue || (Cb < NEAR_NEUTRAL_CHROMA && Ca >= NEAR_NEUTRAL_CHROMA) ? Number.NaN : rawHb;

  const L = La + (Lb - La) * t;
  const C = Ca + (Cb - Ca) * t;

  let H: number;
  if (Number.isNaN(Ha) && Number.isNaN(Hb)) {
    H = Number.NaN;
  } else if (Number.isNaN(Ha)) {
    H = Hb;
  } else if (Number.isNaN(Hb)) {
    H = Ha;
  } else {
    let diff = Hb - Ha;
    if (diff > 180) diff -= 360;
    else if (diff < -180) diff += 360;
    H = (Ha + diff * t + 360) % 360;
  }

  return oklchToHex([L, C, H]);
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
export const DARK_SURFACE: Hex = '#1A1917';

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

function mixSrgb(a: string, b: string, t: number): Hex {
  const A = channels(a);
  const B = channels(b);
  return `#${A.map((v, i) => Math.round(v + (B[i]! - v) * t).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

/** Dark-theme nav surfaces tinted 26% with the brand accent so the sidebar card stays distinct. */
export function deriveDarkNav(accent: string): DarkNavSet {
  const nav = mixSrgb(accent, NAV_DARK_BASE, 0.74);
  const navRaised = mixSrgb(accent, NAV_DARK_RAISED_BASE, 0.74);
  return {
    nav,
    navRaised,
    active: mixOklch(accent, nav, 0.62, true),
    avatar: mixOklch(accent, nav, 0.25, true),
  };
}

/** Every tint Canopy derives from one accent in OKLCH, for either light (default) or dark theme. */
export function deriveAccent(accent: string, theme: Theme = 'light'): AccentSet {
  const { active, avatar } = theme === 'dark' ? deriveDarkNav(accent) : {
    active: mixOklch(accent, NAV, 0.62, true),
    avatar: mixOklch(accent, NAV, 0.25, true),
  };
  return {
    accent: mix(accent, accent, 0),
    soft: theme === 'dark' ? mix(accent, DARK_SURFACE, 0.78) : mix(accent, '#FFFFFF', 0.86),
    ink: theme === 'dark' ? mix(accent, '#FFFFFF', 0.5) : mix(accent, '#000000', 0.25),
    onDark: mix(accent, '#FFFFFF', 0.5),
    active,
    avatar,
  };
}

export interface AccentPair {
  theme: Theme;
  label: string;
  fg: Hex;
  bg: Hex;
  ratio: number;
  ok: boolean;
}

export interface AccentCheck {
  ok: boolean;
  problems: string[];
  pairs: AccentPair[];
}

/**
 * Checks that an accent keeps Canopy readable in both light and dark themes:
 * white text on the accent and on the active nav item, accent ink on its soft
 * tint and on the surface, and on-dark accent on the sidebar and active nav
 * item, all at 4.5:1 or better.
 */
export function checkAccent(accent: string): AccentCheck {
  const light = deriveAccent(accent, 'light');
  const dark = deriveAccent(accent, 'dark');
  const darkNav = deriveDarkNav(accent);
  const specs: Array<[Theme, string, Hex, Hex]> = [
    ['light', 'white text on the accent', '#FFFFFF', light.accent],
    ['light', 'white text on the active nav item', '#FFFFFF', light.active],
    ['light', 'accent ink on the soft tint', light.ink, light.soft],
    ['light', 'accent ink on the light surface', light.ink, '#FFFFFF'],
    ['light', 'on-dark accent on the sidebar', light.onDark, NAV],
    ['light', 'on-dark accent on the active nav item', light.onDark, light.active],
    ['dark', 'white text on the dark active nav item', '#FFFFFF', dark.active],
    ['dark', 'accent ink on the soft tint in dark mode', dark.ink, dark.soft],
    ['dark', 'accent ink on the dark surface', dark.ink, DARK_SURFACE],
    ['dark', 'nav text on the dark sidebar', NAV_TEXT, darkNav.nav],
    ['dark', 'muted nav text on the dark sidebar', NAV_MUTED, darkNav.nav],
    ['dark', 'muted nav text on a hovered dark nav item', NAV_MUTED, darkNav.navRaised],
    ['dark', 'on-dark accent on the dark sidebar', dark.onDark, darkNav.nav],
    ['dark', 'on-dark accent on the active nav item in dark mode', dark.onDark, dark.active],
  ];
  const pairs: AccentPair[] = specs.map(([theme, label, fg, bg]) => {
    const ratio = contrast(fg, bg);
    return { theme, label, fg, bg, ratio, ok: ratio >= 4.5 };
  });
  const problems = pairs
    .filter((pair) => !pair.ok)
    .map((pair) => `${pair.label} is ${pair.ratio.toFixed(2)}:1, under 4.5:1`);
  return { ok: problems.length === 0, problems, pairs };
}
