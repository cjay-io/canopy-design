import { describe, expect, it } from 'vitest';
import tokens from '../tokens.json' with { type: 'json' };
import { contrast, mix } from '../src/color.js';

// Every text color a component puts on a surface must reach 4.5:1. Faint text is
// only used for done items and decorations, so it is left out.
describe.each(['light', 'dark'] as const)('%s text contrast', (scheme) => {
  const c = { ...tokens.color.light, ...tokens.color[scheme] };
  const surfaces = { ground: c.ground, surface: c.surface, surfaceSunk: c.surfaceSunk, surfaceHover: c.surfaceHover };
  it.each(['text', 'textSoft', 'textMuted'] as const)('%s reads on every surface', (fg) => {
    for (const [name, bg] of Object.entries(surfaces)) {
      expect(contrast(c[fg], bg), `${fg} on ${name}`).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('sidebar text reads on the sidebar and its hover', () => {
    for (const fg of [c.navText, c.navMuted]) {
      for (const bg of [c.nav, c.navRaised]) expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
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
