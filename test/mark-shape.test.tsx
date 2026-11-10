import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Canopy, MARK_HEXAGON_PATH, Mark } from '../src/index.js';

const square = { name: 'tickoff', accent: '#1A7F53' };
const hexagon = { name: 'agent thumbs', accent: '#1F5BD6', shape: 'hexagon' as const };
const css = readFileSync(join(process.cwd(), 'styles/canopy.css'), 'utf8');

describe('mark shape (CANDES-30)', () => {
  it('draws a rounded square when the brand names no shape', () => {
    const html = renderToStaticMarkup(<Canopy brand={square}><Mark /></Canopy>);
    expect(html).toContain('cn-mark');
    expect(html).not.toContain('data-shape');
  });

  it('draws a hexagon at every size when the brand asks for one', () => {
    for (const size of ['sm', 'md', 'lg'] as const) {
      const html = renderToStaticMarkup(<Canopy brand={hexagon}><Mark size={size} /></Canopy>);
      expect(html).toContain(`cn-mark-${size}`);
      expect(html).toContain('data-shape="hexagon"');
    }
  });

  it('masks hexagon marks with the exported outline, so app icons can use the same one', () => {
    expect(MARK_HEXAGON_PATH).toMatch(/^M[\d. QLZ]+Z$/);
    const rule = css.match(/\.cn-mark\[data-shape="hexagon"\]\s*\{[^}]*\}/)?.[0] ?? '';
    expect(rule).toContain('mask');
    // Both copies: -webkit-mask and mask.
    expect(rule.split(`d='${MARK_HEXAGON_PATH}'`).length - 1).toBe(2);
    expect(rule.match(/d='[^']*'/g)).toHaveLength(2);
  });
});
