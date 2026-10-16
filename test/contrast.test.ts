import { describe, expect, it } from 'vitest';
import tokens from '../tokens.json' with { type: 'json' };
import { contrast } from '../src/color.js';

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
