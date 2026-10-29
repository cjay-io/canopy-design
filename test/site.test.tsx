import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ButtonLink, Canopy, Feature, FeatureGrid, Hero, PlanCard, SiteFooter, SiteHeader, SitePage, SiteSection } from '../src/index.js';

const brand = { name: 'resumate', accent: '#1F64B5', glyph: 'R' };
const render = (node: React.ReactNode) => renderToStaticMarkup(<Canopy brand={brand}>{node}</Canopy>);

describe('public site components', () => {
  it('renders a link that looks like a button', () => {
    const html = render(<ButtonLink href="/start" variant="primary" icon="send">Start</ButtonLink>);
    expect(html).toContain('<a class="cn-btn cn-btn-primary" href="/start">');
    expect(html).toContain('<svg');
  });

  it('heads the page with the mark, the name linking home, links and actions', () => {
    const html = render(
      <SiteHeader links={[{ href: '#features', label: 'Features' }]} actions={<ButtonLink href="/in">Sign in</ButtonLink>} />,
    );
    expect(html).toContain('<header class="cn-site-header">');
    expect(html).toContain('href="/"');
    expect(html).toContain('>R<');
    expect(html).toContain('resumate');
    expect(html).toContain('<nav class="cn-site-nav" aria-label="Main">');
    expect(html).toContain('href="#features"');
    expect(html).toContain('Sign in');
  });

  it('draws the brand label after the name only when the brand has one', () => {
    const labelled = renderToStaticMarkup(
      <Canopy brand={{ ...brand, label: 'Early access' }}>
        <SiteHeader />
      </Canopy>,
    );
    expect(labelled).toContain('resumate <span class="cn-brand-label">Early access</span>');
    expect(render(<SiteHeader />)).not.toContain('cn-brand-label');
  });

  it('puts the links behind a Menu button for phones: a details element with no script', () => {
    const html = render(<SiteHeader links={[{ href: '#pricing', label: 'Pricing' }]} actions={<ButtonLink href="/in" variant="quiet">Sign in</ButtonLink>} />);
    expect(html).toContain('<details class="cn-site-menu"><summary class="cn-site-menu-button" aria-label="Menu">');
    expect(html).toContain('<nav class="cn-site-menu-nav" aria-label="Menu">');
    expect(html.match(/href="#pricing"/g)).toHaveLength(2);
    expect(html).toContain('<div class="cn-site-menu-actions"><a class="cn-btn cn-btn-quiet" href="/in">Sign in</a></div>');
    expect(render(<SiteHeader />)).not.toContain('cn-site-menu');
  });

  it('keeps the menu when there are actions but no links, so the quiet action is still reachable on a phone', () => {
    const html = render(<SiteHeader actions={<ButtonLink href="/in" variant="quiet">Sign in</ButtonLink>} />);
    expect(html).toContain('<details class="cn-site-menu">');
    expect(html).not.toContain('cn-site-nav');
    expect(html).toContain('<div class="cn-site-menu-actions"><a class="cn-btn cn-btn-quiet" href="/in">Sign in</a></div>');
  });

  it('names the menu button with menuLabel', () => {
    expect(render(<SiteHeader links={[{ href: '#a', label: 'A' }]} menuLabel="Pages" />)).toContain('aria-label="Pages"');
  });

  it('gives the hero the one h1 on the page', () => {
    const html = render(<Hero eyebrow="New" title="Big words" lead="A line" actions={<ButtonLink href="/">Go</ButtonLink>} visual={<p>pic</p>} />);
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain('Big words');
    expect(html).toContain('cn-hero-visual');
  });

  it('labels a section by its h2 and lists features as a list', () => {
    const html = render(
      <SiteSection id="features" eyebrow="What it does" title="Features" lead="All of it">
        <FeatureGrid>
          <Feature icon="file" title="One place">Every job.</Feature>
          <Feature icon="star" title="Picks" tag="Pro">The best bits.</Feature>
        </FeatureGrid>
      </SiteSection>,
    );
    expect(html).toContain('id="features"');
    expect(html).toMatch(/<section[^>]*aria-labelledby="([^"]+)"[\s\S]*<h2[^>]*id="\1"/);
    expect(html).toContain('<ul class="cn-features"');
    expect(html.match(/<li class="cn-feature"/g)).toHaveLength(2);
    expect(html).toContain('<h3');
    expect(html).toContain('Pro');
  });

  it('shows a plan with its price, what it includes and its action', () => {
    const html = render(
      <PlanCard name="Pro" price="$30" period="a month" description="Everything" features={['A', 'B']} action={<ButtonLink href="/">Pick</ButtonLink>} featured badge="Most picked" />,
    );
    expect(html).toContain('data-featured="true"');
    expect(html).toContain('$30');
    expect(html).toContain('a month');
    expect(html.match(/<li/g)).toHaveLength(2);
    expect(html).toContain('Most picked');
  });

  it('closes the page with a footer of link groups', () => {
    const html = render(
      <SitePage header={<SiteHeader />} footer={<SiteFooter note="Made with care" groups={[{ title: 'Product', links: [{ href: '/p', label: 'Pricing' }] }]} />}>
        <p>body</p>
      </SitePage>,
    );
    expect(html).toContain('<main class="cn-site-main">');
    expect(html).toContain('<footer class="cn-site-footer">');
    expect(html).toContain('Made with care');
    expect(html).toContain('href="/p"');
  });
});
