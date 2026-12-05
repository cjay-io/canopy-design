import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const canopyCss = readFileSync(new URL('../styles/canopy.css', import.meta.url), 'utf8');
const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
const characterStory = readFileSync(new URL('../stories/Character.stories.tsx', import.meta.url), 'utf8');

function combinedRuleBody(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matches = [...css.matchAll(new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`, 'gm'))];
  return matches.map((m) => m[1]!).join('\n');
}

describe('Audit 16: one way to say selected (tilt on tabs and steps)', () => {
  it('tilts the current step number tile with --cn-tilt and snap transition, leaving done/next steps straight', () => {
    const stepNo = combinedRuleBody(canopyCss, '.cn-step-no');
    expect(stepNo).toContain('var(--cn-duration-slow)');
    expect(stepNo).toContain('var(--cn-ease-snap)');

    const currentTile = combinedRuleBody(canopyCss, '.cn-step[data-state="current"] .cn-step-no');
    expect(currentTile).toContain('rotate(var(--cn-tilt))');

    // Done steps must not tilt — only the current step's number tile tilts.
    expect(canopyCss).not.toMatch(/\.cn-step\[data-state="done"\]\s+\.cn-step-no[^}]*rotate\(/);
  });

  it('draws tab counts as tiles and tilts the selected tab count with --cn-tilt and snap transition', () => {
    const tabCount = combinedRuleBody(canopyCss, '.cn-tab-count');
    expect(tabCount).toMatch(/display:\s*inline-(?:grid|flex|block)/);
    expect(tabCount).toContain('var(--cn-radius-xs)');
    expect(tabCount).toContain('var(--cn-duration-slow)');
    expect(tabCount).toContain('var(--cn-ease-snap)');

    const selectedCount = combinedRuleBody(canopyCss, '.cn-tab[aria-selected="true"] .cn-tab-count');
    expect(selectedCount).toContain('rotate(var(--cn-tilt))');
    expect(selectedCount).toContain('var(--cn-accent)');
    expect(selectedCount).toContain('var(--cn-on-accent)');
  });

  it('keeps selected chips as the solid ink pill with no tilt', () => {
    const pressedChip = combinedRuleBody(canopyCss, '.cn-chip[aria-pressed="true"]');
    expect(pressedChip).toContain('background: var(--cn-text)');
    expect(pressedChip).toContain('color: var(--cn-surface)');
    expect(pressedChip).not.toContain('rotate(');
    expect(pressedChip).not.toContain('--cn-tilt');
  });

  it('disables step and tab count tilt transitions under prefers-reduced-motion: reduce', () => {
    const reducedBlocks = [...canopyCss.matchAll(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?)\n\}/g)]
      .map((m) => m[1]!)
      .join('\n');
    expect(reducedBlocks).toMatch(/\.cn-step-no[^{]*\{[^}]*transition:\s*none/);
    expect(reducedBlocks).toMatch(/\.cn-tab-count[^{]*\{[^}]*transition:\s*none/);
  });

  it('documents the selection rule in README.md and shows it in the Character story', () => {
    expect(readme).toMatch(/current step/i);
    expect(readme).toMatch(/selected tab/i);
    expect(readme).toMatch(/ink pill/i);
    expect(characterStory).toContain('Steps');
    expect(characterStory).toContain('Tabs');
    expect(characterStory).toContain('Chips');
  });
});
