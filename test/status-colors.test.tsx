import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Badge, Notice, Toast, iconNames, type StatusTone } from '../src/index.js';

const canopyCss = readFileSync(new URL('../styles/canopy.css', import.meta.url), 'utf8');
const STATUS_TONES: readonly StatusTone[] = ['success', 'warning', 'info', 'danger'];

function svgMarkup(html: string): string | null {
  return html.match(/<svg[\s\S]*?<\/svg>/)?.[0] ?? null;
}

describe('Audit 13: status colors on Notice, Badge, Toast, and SyncAvatar', () => {
  it('exposes a distinct icon for each of the four status tones', () => {
    expect(iconNames).toContain('check');
    expect(iconNames).toContain('warning');
    expect(iconNames).toContain('info');
    expect(iconNames).toContain('danger');
  });

  it('gives Notice all status tones with distinct default icons and proper live roles', () => {
    const icons = new Set<string>();
    for (const tone of STATUS_TONES) {
      const html = renderToStaticMarkup(<Notice tone={tone}>{`Message for ${tone}`}</Notice>);
      expect(html).toContain(`data-tone="${tone}"`);
      expect(html).toContain(tone === 'danger' ? 'role="alert"' : 'role="status"');
      const icon = svgMarkup(html);
      expect(icon, `Notice tone=${tone} should render a default icon`).not.toBeNull();
      icons.add(icon!);
    }
    expect(icons.size, 'every status tone should have a distinct icon silhouette').toBe(4);

    // Neutral and accent keep no default icon unless passed; icon={false} hides the default icon.
    expect(svgMarkup(renderToStaticMarkup(<Notice>Saved.</Notice>))).toBeNull();
    expect(svgMarkup(renderToStaticMarkup(<Notice tone="accent">Tip</Notice>))).toBeNull();
    expect(svgMarkup(renderToStaticMarkup(<Notice tone="warning" icon={false}>Warning: low disk</Notice>))).toBeNull();
  });

  it('gives Badge status tones with distinct default icons while preserving the accent default', () => {
    const plain = renderToStaticMarkup(<Badge>12 open</Badge>);
    expect(plain).toContain('class="cn-badge"');
    expect(svgMarkup(plain)).toBeNull();

    const neutral = renderToStaticMarkup(<Badge tone="neutral">Draft</Badge>);
    expect(neutral).toContain('data-tone="neutral"');
    expect(svgMarkup(neutral)).toBeNull();

    const icons = new Set<string>();
    for (const tone of STATUS_TONES) {
      const html = renderToStaticMarkup(<Badge tone={tone}>{`State ${tone}`}</Badge>);
      expect(html).toContain(`data-tone="${tone}"`);
      const icon = svgMarkup(html);
      expect(icon, `Badge tone=${tone} should render a default icon`).not.toBeNull();
      icons.add(icon!);
    }
    expect(icons.size, 'every Badge status tone should have a distinct icon silhouette').toBe(4);

    const noIcon = renderToStaticMarkup(<Badge tone="success" icon={false}>Verified</Badge>);
    expect(noIcon).toContain('data-tone="success"');
    expect(svgMarkup(noIcon)).toBeNull();
  });

  it('gives Toast status tones with distinct default icons and alert role for danger', () => {
    const plain = renderToStaticMarkup(<Toast>Moved 3 items</Toast>);
    expect(plain).toContain('role="status"');
    expect(svgMarkup(plain)).toBeNull();

    const icons = new Set<string>();
    for (const tone of STATUS_TONES) {
      const html = renderToStaticMarkup(<Toast tone={tone}>{`Toast ${tone}`}</Toast>);
      expect(html).toContain(`data-tone="${tone}"`);
      expect(html).toContain(tone === 'danger' ? 'role="alert"' : 'role="status"');
      const icon = svgMarkup(html);
      expect(icon, `Toast tone=${tone} should render a default icon`).not.toBeNull();
      icons.add(icon!);
    }
    expect(icons.size, 'every Toast status tone should have a distinct icon silhouette').toBe(4);

    const noIcon = renderToStaticMarkup(<Toast tone="info" icon={false}>Info message</Toast>);
    expect(noIcon).toContain('data-tone="info"');
    expect(svgMarkup(noIcon)).toBeNull();
  });

  it('uses --cn-warning instead of --cn-tag-amber for the syncing avatar ring', () => {
    const match = canopyCss.match(/\.cn-avatar-ring\[data-sync="syncing"\]\s*\{([^}]*)\}/);
    expect(match).not.toBeNull();
    expect(match![1]).toContain('var(--cn-warning)');
    expect(match![1]).not.toContain('--cn-tag-amber');
  });
});
