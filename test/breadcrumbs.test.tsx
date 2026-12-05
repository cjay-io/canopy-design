import { createRef } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Breadcrumbs, Canopy, type BreadcrumbItem } from '../src/index.js';

const brand = { name: 'demo', accent: '#1A7F53', glyph: 'D' };

describe('Breadcrumbs (unit & SSR)', () => {
  it('renders nothing when items is empty', () => {
    const html = renderToStaticMarkup(
      <Canopy brand={brand}>
        <Breadcrumbs items={[]} />
      </Canopy>,
    );
    expect(html).not.toContain('<nav');
    expect(html).not.toContain('cn-breadcrumbs');
  });

  it('renders a single current page with aria-current="page", no link, and no separator', () => {
    const html = renderToStaticMarkup(
      <Canopy brand={brand}>
        <Breadcrumbs items={[{ key: 'home', label: 'Overview', href: '/overview' }]} />
      </Canopy>,
    );
    expect(html).toContain('<nav class="cn-breadcrumbs" aria-label="Breadcrumb">');
    expect(html).toContain('<ol class="cn-breadcrumbs-list">');
    expect(html).toContain('<span class="cn-breadcrumb-current" aria-current="page">Overview</span>');
    expect(html).not.toContain('<a ');
    expect(html).not.toContain('cn-breadcrumbs-sep');
    expect(html).not.toContain('tabindex');
  });

  it('renders multiple ancestors as real links, hides separators from assistive technology, and marks only the current page', () => {
    const items: BreadcrumbItem[] = [
      { key: 'home', label: 'Home', href: '/' },
      { key: 'projects', label: 'Projects', href: '/projects' },
      { key: 'alpha', label: 'Project Alpha', href: '/projects/alpha' },
    ];
    const html = renderToStaticMarkup(
      <Canopy brand={brand}>
        <Breadcrumbs label="Location" items={items} />
      </Canopy>,
    );
    expect(html).toContain('<nav class="cn-breadcrumbs" aria-label="Location">');
    expect(html).toContain('<a class="cn-breadcrumb-link" href="/">Home</a>');
    expect(html).toContain('<a class="cn-breadcrumb-link" href="/projects">Projects</a>');
    expect(html).toContain('<span class="cn-breadcrumb-current" aria-current="page">Project Alpha</span>');
    // Only the current page carries aria-current.
    expect(html.match(/aria-current=/g)).toHaveLength(1);
    // Two decorative separators, both hidden from assistive technology.
    expect(html.match(/class="cn-breadcrumbs-sep" aria-hidden="true"/g)).toHaveLength(2);
    // Current page does not render as a link even when href is present on its item.
    expect(html).not.toContain('href="/projects/alpha"');
  });

  it('guarantees only one item receives aria-current="page" when current is explicitly set', () => {
    const html = renderToStaticMarkup(
      <Breadcrumbs
        items={[
          { key: 'home', label: 'Home', href: '/', current: true },
          { key: 'section', label: 'Section', href: '/section', current: true },
          { key: 'next', label: 'Details', href: '/section/details' },
        ]}
      />,
    );
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toContain('<a class="cn-breadcrumb-link" href="/">Home</a>');
    expect(html).toContain('<span class="cn-breadcrumb-current" aria-current="page">Section</span>');
    expect(html).toContain('<a class="cn-breadcrumb-link" href="/section/details">Details</a>');
  });

  it('renders disabled, missing-href, and unsafe-href ancestors non-interactively without dead links or invalid aria-disabled', () => {
    const html = renderToStaticMarkup(
      <Breadcrumbs
        items={[
          { key: 'home', label: 'Home', href: 'https://example.com/' },
          { key: 'restricted', label: 'Restricted Workspace', href: '/restricted', disabled: true },
          { key: 'folder', label: 'Virtual Group' },
          { key: 'unsafe', label: 'Bad Link', href: 'javascript:alert(1)' },
          { key: 'blank', label: 'Blank Link', href: '   ' },
          { key: 'page', label: 'Current Document' },
        ]}
      />,
    );
    expect(html).toContain('<a class="cn-breadcrumb-link" href="https://example.com/">Home</a>');
    expect(html).toContain('<span class="cn-breadcrumb-disabled" data-disabled="true">Restricted Workspace</span>');
    expect(html).toContain('<span class="cn-breadcrumb-disabled" data-unavailable="true">Virtual Group</span>');
    expect(html).toContain('<span class="cn-breadcrumb-disabled" data-unavailable="true">Bad Link</span>');
    expect(html).toContain('<span class="cn-breadcrumb-disabled" data-unavailable="true">Blank Link</span>');
    expect(html).toContain('<span class="cn-breadcrumb-current" aria-current="page">Current Document</span>');
    expect(html).not.toContain('href="/restricted"');
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('aria-disabled');
    expect(html.match(/<a /g)).toHaveLength(1);
    expect(html.match(/aria-current=/g)).toHaveLength(1);
  });

  it('forwards ref, className, and HTML attributes to nav and stays SSR-safe with renderToString', () => {
    const ref = createRef<HTMLElement>();
    const html = renderToString(
      <Canopy brand={brand}>
        <Breadcrumbs
          ref={ref}
          id="page-trail"
          className="extra"
          data-testid="trail"
          items={[
            { key: 'root', label: 'Home', href: '#home' },
            { key: 'leaf', label: 'Billing' },
          ]}
        />
      </Canopy>,
    );
    expect(html).toContain('id="page-trail"');
    expect(html).toContain('class="cn-breadcrumbs extra"');
    expect(html).toContain('data-testid="trail"');
    expect(html).toContain('aria-current="page"');
  });
});
