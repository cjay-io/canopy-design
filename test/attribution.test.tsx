import { readFileSync } from 'node:fs';
import { createRef } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import tokens from '../tokens.json' with { type: 'json' };
import { AttributionLink, Canopy, attributionLinkHtml, contrast } from '../src/index.js';

const brand = { name: 'northwind', accent: '#7A2E8E', glyph: 'N', tilt: false };
const css = readFileSync(new URL('../styles/canopy.css', import.meta.url), 'utf8');

describe('AttributionLink', () => {
  it('renders a real anchor with caller-supplied label and URL inside Canopy', () => {
    const html = renderToStaticMarkup(
      <Canopy brand={brand}>
        <AttributionLink href="https://example.com/?utm_source=widget" label="Powered by Northwind" />
      </Canopy>,
    );
    expect(html).toContain('<a class="cn-attribution" href="https://example.com/?utm_source=widget">Powered by Northwind</a>');
  });

  it('accepts children as an alternative to label and works standalone in SSR', () => {
    const html = renderToString(
      <AttributionLink href="/about?ref=help-center">Built with Fieldstone</AttributionLink>,
    );
    expect(html).toContain('class="cn-attribution"');
    expect(html).toContain('href="/about?ref=help-center"');
    expect(html).toContain('Built with Fieldstone');
  });

  it('adds target="_blank" and safe rel tokens when external is set, without dropping caller rel tokens', () => {
    const basic = renderToStaticMarkup(
      <AttributionLink href="https://example.com" label="Powered by Northwind" external />,
    );
    expect(basic).toContain('target="_blank"');
    expect(basic).toContain('rel="noopener noreferrer"');

    const custom = renderToStaticMarkup(
      <AttributionLink href="https://example.com" label="Powered by Northwind" target="_blank" rel="sponsored noopener" />,
    );
    expect(custom).toContain('target="_blank"');
    expect(custom).toContain('rel="sponsored noopener noreferrer"');
  });

  it('omits target and rel by default for same-tab links', () => {
    const html = renderToStaticMarkup(
      <AttributionLink href="https://example.com" label="Powered by Northwind" />,
    );
    expect(html).not.toContain('target=');
    expect(html).not.toContain('rel=');
  });

  it('rejects unsafe URLs and blank labels', () => {
    for (const href of ['', '   ', 'javascript:alert(1)', 'JAVASCRIPT:void(0)', 'data:text/html,hi', 'vbscript:msgbox(1)', '//evil.example/x', '/\\example.net/x']) {
      expect(renderToStaticMarkup(<AttributionLink href={href} label="Powered by Northwind" />), href).toBe('');
    }
    expect(renderToStaticMarkup(<AttributionLink href="https://example.com" label="   " />)).toBe('');
    expect(renderToStaticMarkup(<AttributionLink href="https://example.com" />)).toBe('');
  });

  it('forwards ref, className, and extra anchor attributes', () => {
    const ref = createRef<HTMLAnchorElement>();
    const html = renderToStaticMarkup(
      <AttributionLink ref={ref} href="https://example.com" label="Powered by Northwind" className="extra" aria-label="Powered by Northwind (opens site)" data-surface="widget" />,
    );
    expect(html).toContain('class="cn-attribution extra"');
    expect(html).toContain('aria-label="Powered by Northwind (opens site)"');
    expect(html).toContain('data-surface="widget"');
  });
});

describe('attributionLinkHtml', () => {
  it('renders matching escaped HTML for server templates without React', () => {
    const html = attributionLinkHtml({
      href: 'https://example.com/?a=1&b="2"',
      label: 'Powered by <Northwind> & Co',
      external: true,
      className: 'footer-note',
      ariaLabel: 'Open "Northwind"',
    });
    expect(html).toBe(
      '<a class="cn-attribution footer-note" href="https://example.com/?a=1&amp;b=&quot;2&quot;" target="_blank" rel="noopener noreferrer" aria-label="Open &quot;Northwind&quot;">Powered by &lt;Northwind&gt; &amp; Co</a>',
    );
  });

  it('supports inline Canopy styles for HTML emails in light and dark themes with >= 4.5:1 contrast', () => {
    const light = attributionLinkHtml({
      href: 'https://example.com/?ref=email',
      label: 'Powered by Northwind',
      inlineStyles: true,
    });
    expect(light).toContain(`color:${tokens.color.light.textMuted}`);
    expect(light).toContain('font-size:12.5px');
    expect(light).toContain('Figtree');
    expect(contrast(tokens.color.light.textMuted, tokens.color.light.surface)).toBeGreaterThanOrEqual(4.5);

    const dark = attributionLinkHtml({
      href: 'https://example.com/?ref=email',
      label: 'Powered by Northwind',
      inlineStyles: 'dark',
    });
    expect(dark).toContain(`color:${tokens.color.dark.textMuted}`);
    expect(contrast(tokens.color.dark.textMuted, tokens.color.dark.surface)).toBeGreaterThanOrEqual(4.5);
  });

  it('returns an empty string for unsafe URLs or blank labels', () => {
    expect(attributionLinkHtml({ href: 'javascript:alert(1)', label: 'Powered by Northwind' })).toBe('');
    expect(attributionLinkHtml({ href: 'https://example.com/\n', label: 'Powered by Northwind' })).toBe('');
    expect(attributionLinkHtml({ href: '//evil.example/x', label: 'Powered by Northwind' })).toBe('');
    expect(attributionLinkHtml({ href: '/\\example.net/x', label: 'Powered by Northwind' })).toBe('');
    expect(attributionLinkHtml({ href: 'https://example.com', label: '   ' })).toBe('');
  });

  it('merges rel tokens safely when target="_blank" is passed directly and preserves relative URLs', () => {
    const blank = attributionLinkHtml({
      href: 'https://example.com',
      label: 'Powered by Northwind',
      target: '_blank',
      rel: 'nofollow',
    });
    expect(blank).toContain('target="_blank"');
    expect(blank).toContain('rel="nofollow noopener noreferrer"');

    const relative = attributionLinkHtml({ href: '/pricing?ref=widget', label: 'Powered by Northwind' });
    expect(relative).toBe('<a class="cn-attribution" href="/pricing?ref=widget">Powered by Northwind</a>');
  });
});

describe('attribution CSS tokens and accessibility rules', () => {
  it('uses Canopy typography, color tokens, focus ring, and dark-nav override without hard-coded colors', () => {
    const start = css.indexOf('/* Attribution link');
    expect(start).toBeGreaterThan(-1);
    const end = css.indexOf('\n\n', start);
    const block = end === -1 ? css.slice(start) : css.slice(start, end);
    expect(block).toContain('.cn-attribution');
    expect(block).toContain('var(--cn-font-body)');
    expect(block).toContain('var(--cn-text-sm)');
    expect(block).toContain('var(--cn-text-muted)');
    expect(block).toContain('var(--cn-text)');
    expect(block).toContain('var(--cn-accent)');
    expect(block).toContain('var(--cn-focus)');
    expect(block).toContain('.cn-nav .cn-attribution');
    expect(block).not.toMatch(/#[0-9a-fA-F]{3,8}/);
  });
});
