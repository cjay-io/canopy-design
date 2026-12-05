import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const canopyCss = readFileSync(new URL('../styles/canopy.css', import.meta.url), 'utf8');
const richTextCss = readFileSync(new URL('../packages/rich-text/styles/rich-text.css', import.meta.url), 'utf8');

function ruleBody(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = css.match(new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`, 'm'));
  expect(match, `missing CSS rule for ${selector}`).not.toBeNull();
  return match![1]!;
}

describe('Audit 1: control edges use --cn-edge while dividers and cards keep --cn-border', () => {
  it('uses --cn-edge on field, select, check, radio, color swatch and rich-text borders', () => {
    expect(ruleBody(canopyCss, '.cn-input')).toContain('var(--cn-edge)');
    expect(ruleBody(canopyCss, '.cn-select')).toContain('var(--cn-edge)');
    expect(ruleBody(canopyCss, '.cn-color-swatch')).toContain('var(--cn-edge)');
    expect(ruleBody(canopyCss, '.cn-check input')).toContain('var(--cn-edge)');
    expect(ruleBody(canopyCss, '.cn-radio input')).toContain('var(--cn-edge)');
    expect(ruleBody(richTextCss, '.cn-rt')).toContain('var(--cn-edge)');
  });

  it('keeps --cn-border for cards and dividers', () => {
    expect(ruleBody(canopyCss, '.cn-card')).toContain('var(--cn-border)');
    expect(ruleBody(canopyCss, '.cn-divider::before, .cn-divider::after')).toContain('var(--cn-border)');
  });
});

describe('Audit 2: warm --cn-focus outline on text fields, selects, color swatch and rich-text', () => {
  it('removes accent border swap and pale halo on .cn-input and .cn-color-swatch', () => {
    expect(canopyCss).not.toMatch(/\.cn-input:focus\s*\{[^}]*--cn-accent/);
    expect(canopyCss).not.toMatch(/\.cn-color-swatch:focus-visible\s*\{[^}]*--cn-accent/);
  });

  it('uses the warm --cn-focus outline on .cn-rt:focus-within', () => {
    const body = ruleBody(richTextCss, '.cn-rt:focus-within');
    expect(body).toContain('var(--cn-focus)');
    expect(body).not.toContain('var(--cn-accent)');
  });
});

describe('Audit 4: sentence-case 12px labels with no uppercase in canopy.css', () => {
  it('has no text-transform: uppercase in styles/canopy.css', () => {
    expect(canopyCss).not.toMatch(/text-transform\s*:\s*uppercase/i);
  });

  it.each([
    '.cn-eyebrow',
    '.cn-tile-label',
    '.cn-cmdk-head',
    '.cn-stat-label',
    '.cn-table thead th',
    '.cn-flow-band-label',
  ])('%s is 12px', (selector) => {
    expect(ruleBody(canopyCss, selector)).toMatch(/font-size\s*:\s*var\(--cn-text-xs\)/);
  });
});

describe('Audit 5: :active press states, sunk read-only/disabled fields, and not-allowed checks/radios', () => {
  it('defines :active states for buttons and key controls', () => {
    expect(canopyCss).toMatch(/\.cn-btn:active/);
    expect(canopyCss).toMatch(/\.cn-btn-primary:active/);
    expect(canopyCss).toMatch(/\.cn-btn-dark:active/);
    expect(canopyCss).toMatch(/\.cn-btn-quiet:active/);
    expect(canopyCss).toMatch(/\.cn-btn-danger:active/);
    expect(canopyCss).toMatch(/\.cn-icon-btn:active/);
    expect(canopyCss).toMatch(/\.cn-chip:active/);
  });

  it('gives read-only and disabled fields a sunk fill', () => {
    expect(canopyCss).toMatch(/\.cn-input:read-only[^{]*\{[^}]*var\(--cn-surface-sunk\)/);
    expect(canopyCss).toMatch(/\.cn-input:disabled[^{]*\{[^}]*(?:var\(--cn-surface-sunk\)|cursor:\s*not-allowed)/);
    expect(canopyCss).toMatch(/\.cn-select:disabled[^{]*\{[^}]*var\(--cn-surface-sunk\)/);
  });

  it('uses cursor: not-allowed on disabled checks and radios', () => {
    expect(ruleBody(canopyCss, '.cn-check input:disabled')).toContain('cursor: not-allowed');
    expect(ruleBody(canopyCss, '.cn-radio input:disabled')).toContain('cursor: not-allowed');
  });
});

describe('Audit 6: tabular numerals on Bricolage figures', () => {
  it.each(['.cn-stat-value', '.cn-tile-value', '.cn-count-tile'])('%s uses tabular-nums', (selector) => {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matches = [...canopyCss.matchAll(new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`, 'gm'))];
    const combined = matches.map((m) => m[1]!).join('\n');
    expect(combined).toContain('font-variant-numeric: tabular-nums');
  });
});

describe('Audit 7: switch and three-way switch off tracks use --cn-track-off', () => {
  it('decouples switch and tri-switch off tracks from --cn-text-faint', () => {
    expect(ruleBody(canopyCss, '.cn-switch input')).toContain('var(--cn-track-off)');
    expect(ruleBody(canopyCss, '.cn-tri-track')).toContain('var(--cn-track-off)');
    expect(ruleBody(canopyCss, '.cn-tri-track[data-at="1"]')).toContain('var(--cn-track-off)');
  });
});

describe('Audit 8: 16px field text on coarse pointers and no 100vw in overlays', () => {
  it('sets 16px field text under @media (pointer: coarse)', () => {
    const coarseBlock = canopyCss.match(/@media\s*\(pointer:\s*coarse\)\s*\{[\s\S]*?\n\}/)?.[0] ?? '';
    expect(coarseBlock).toContain('.cn-input');
    expect(coarseBlock).toContain('.cn-select');
    expect(coarseBlock).toContain('font-size: var(--cn-text-lg)');
    const rtCoarseBlock = richTextCss.match(/@media\s*\(pointer:\s*coarse\)\s*\{[\s\S]*?\n\}/)?.[0] ?? '';
    expect(rtCoarseBlock).toContain('.cn-rt-content');
    expect(rtCoarseBlock).toContain('font-size: 16px');
  });

  it('uses no 100vw in styles/canopy.css', () => {
    expect(canopyCss).not.toContain('100vw');
  });
});
