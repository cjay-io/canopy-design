import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Canopy } from '../src/index.js';
import {
  ButtonLink,
  Feature,
  FeatureGrid,
  FeatureList,
  Hero,
  PlanCard,
  Screenshot,
  SiteFooter,
  SiteHeader,
  SitePage,
  SiteSection,
  SiteShell,
  SiteShowcase,
} from '../packages/blocks/src/index.js';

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

  it('frames a screenshot with its alt text, size, a dark copy for dark systems and a caption', () => {
    const html = render(<Screenshot src="/inbox.png" darkSrc="/inbox-dark.png" width={1280} height={800} alt="The inbox" caption="Nine tickets open" />);
    expect(html).toContain('<figure class="cn-shot"><picture><source srcSet="/inbox-dark.png" media="(prefers-color-scheme: dark)"/>');
    expect(html).toContain('alt="The inbox"');
    expect(html).toContain('width="1280" height="800" loading="lazy"');
    expect(html).toContain('<figcaption class="cn-shot-caption">Nine tickets open</figcaption>');
    const plain = render(<Screenshot src="/a.png" alt="A" loading="eager" />);
    expect(plain).not.toContain('<picture>');
    expect(plain).toContain('loading="eager"');
    expect(plain).not.toContain('figcaption');
  });

  it('puts words beside a picture, with an h3, points and an optional reverse', () => {
    const html = render(
      <SiteShowcase eyebrow="Step 1" title="Do the thing" points={['Fast']} visual={<span>pic</span>} reverse>
        <p>Words.</p>
      </SiteShowcase>,
    );
    expect(html).toContain('<div class="cn-showcase" data-reverse="true">');
    expect(html).toContain('<h3 class="cn-display cn-showcase-title">Do the thing</h3>');
    expect(html).toContain('<p class="cn-site-eyebrow">Step 1</p>');
    expect(html).toContain('<ul class="cn-showcase-points"><li>');
    expect(html).toContain('<div class="cn-showcase-visual"><span>pic</span></div>');
    expect(render(<SiteShowcase title="T" visual={null} />)).not.toContain('data-reverse');
  });

  it('renders SiteShell with the dark sidebar card, brand mark, work panel, and tilted deck without interactive focus traps', () => {
    const html = render(
      <SiteShell
        label="Workspace preview"
        nav={[
          { label: 'Inbox', glyph: 'I', count: '4', current: true },
          { label: 'Archive', glyph: 'A' },
        ]}
        title="Inbox"
        count="4"
        countLabel="4 open items"
      >
        <p>Sample row</p>
      </SiteShell>,
    );
    expect(html).toContain('<figure class="cn-site-shell"');
    expect(html).toContain('aria-label="Workspace preview"');
    expect(html).toContain('cn-site-shell-nav');
    expect(html).toContain('cn-site-shell-panel');
    expect(html).toContain('resumate');
    expect(html).toContain('data-current="true"');
    expect(html).toContain('cn-count-tile');
    expect(html).toContain('4 open items');
    expect(html).not.toContain('<nav');
    expect(html).not.toContain('<button');
  });

  it('exports FeatureList as the row-oriented alias for FeatureGrid and supports tilted colored feature tiles', () => {
    expect(FeatureList).toBe(FeatureGrid);
    const html = render(
      <FeatureList>
        <Feature icon="file" color="var(--cn-tag-blue)" title="One place">Every item stays together.</Feature>
      </FeatureList>,
    );
    expect(html).toContain('<ul class="cn-features"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('--cn-lead:var(--cn-tag-blue)');
  });

  it('keeps blocks.css free of literal colors outside tokens and defines explicit focus-visible styles', () => {
    const css = readFileSync(new URL('../packages/blocks/styles/blocks.css', import.meta.url), 'utf8');
    const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(stripped).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(stripped).not.toMatch(/\brgba?\s*\(/i);
    expect(stripped).toContain(':focus-visible');
  });
});
