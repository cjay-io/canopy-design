import type { Meta, StoryObj } from '@storybook/react-vite';
import { Canopy, Disclosure, Grid, LeadTile, ProgressRing, Row, Stack, Tag, useBrand } from '../src/index.js';
import {
  ButtonLink,
  Feature,
  FeatureGrid,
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

const meta = { title: 'Public site' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

// Sample copy is generic on purpose: these pieces belong to every app's own site.
const header = (
  <SiteHeader
    links={[
      { href: '#features', label: 'Features' },
      { href: '#pricing', label: 'Pricing' },
      { href: '#faq', label: 'Questions' },
    ]}
    actions={
      <>
        <ButtonLink href="#signin" variant="quiet">Sign in</ButtonLink>
        <ButtonLink href="#start" variant="primary">Start free</ButtonLink>
      </>
    }
  />
);

const footer = (
  <SiteFooter
    note="A short line about what the product is for."
    groups={[
      { title: 'Product', links: [{ href: '#features', label: 'Features' }, { href: '#pricing', label: 'Pricing' }] },
      { title: 'Account', links: [{ href: '#signin', label: 'Sign in' }, { href: '#start', label: 'Start free' }] },
    ]}
  />
);

const shellPreview = (
  <SiteShell
    label="Workspace shell with dark sidebar card and current items"
    nav={[
      { label: 'Today', glyph: 'T', count: '3', current: true },
      { label: 'Upcoming', glyph: 'U', count: '5' },
      { label: 'Archive', glyph: 'A' },
    ]}
    groupLabel="Groups"
    groupNav={[
      { label: 'Active', glyph: 'W', hue: 'var(--cn-tag-blue)' },
      { label: 'Shared', glyph: 'S', hue: 'var(--cn-tag-teal)' },
    ]}
    title="Today"
    count="3"
    countLabel="3 open items"
    headerTrail={<ProgressRing value={2} max={5} label="2 of 5 complete" />}
  >
    <Row lead={<LeadTile>Q4</LeadTile>} title="Quarterly plan" meta="Today" trail={<Tag color="var(--cn-tag-blue)">Active</Tag>} aria-current="true" />
    <Row lead={<LeadTile color="var(--cn-tag-teal)">DR</LeadTile>} title="Team draft" meta="Updated" trail={<Tag color="var(--cn-tag-teal)">Shared</Tag>} />
    <Row lead={<LeadTile color="var(--cn-tag-amber)">EX</LeadTile>} title="Clean export" meta="Ready" />
    <Row lead={<LeadTile color="var(--cn-tag-violet)">RV</LeadTile>} title="Archive notes" meta="Later" />
  </SiteShell>
);

const features = (
  <FeatureGrid>
    <Feature icon="file" title="One quiet place">Every item stays in one list.</Feature>
    <Feature icon="sparkle" color="var(--cn-tag-teal)" title="Helpful suggestions" tag="Pro">Accept or turn down proposed changes.</Feature>
    <Feature icon="download" color="var(--cn-tag-blue)" title="Clean exports">Download a tidy copy anytime.</Feature>
  </FeatureGrid>
);

const plans = (
  <Grid min={260} gap={6}>
    <PlanCard name="Trial" price="Free" description="Try every feature first." features={['All Pro features', 'No card needed']} action={<ButtonLink href="#start">Start free</ButtonLink>} />
    <PlanCard name="Base" price="$10" period="a month" alt="or $80 a year" description="The steady core." features={['Unlimited items', 'Clean exports']} action={<ButtonLink href="#start">Pick Base</ButtonLink>} />
    <PlanCard name="Pro" price="$30" period="a month" alt="or $250 a year" description="The full toolkit." features={['Everything in Base', 'Built-in helpers']} action={<ButtonLink href="#start" variant="primary">Pick Pro</ButtonLink>} featured badge="Most picked" />
  </Grid>
);

const questions = (
  <Stack gap={0}>
    <Disclosure defaultOpen title="Can I start without a card?">
      <p className="cn-soft" style={{ margin: 0 }}>Yes. Start a free trial and add billing only if you decide to stay.</p>
    </Disclosure>
    <Disclosure title="What happens if I cancel?">
      <p className="cn-soft" style={{ margin: 0 }}>Your data stays readable and exportable until the end of your period.</p>
    </Disclosure>
    <Disclosure title="Can I switch plans later?">
      <p className="cn-soft" style={{ margin: 0 }}>Move between Base and Pro at any time from your account settings.</p>
    </Disclosure>
  </Stack>
);

export const Header: Story = { render: () => header };

// The brand's optional stage label, drawn after the name. The toolbar's brand is kept; only the label is added.
function WithLabel({ children }: { children: React.ReactNode }) {
  const brand = useBrand();
  return <Canopy brand={{ ...brand, label: 'Early access' }}>{children}</Canopy>;
}
export const HeaderWithBrandLabel: Story = { render: () => <WithLabel>{header}</WithLabel> };

/** On the narrowest phone (320px wide) the links sit behind a Menu button, a details element, so it needs no script. Open it to see the panel. */
export const HeaderOnAPhone: Story = {
  render: () => header,
  globals: { viewport: { value: 'mobile1', isRotated: false } },
};

export const HeroWords: Story = {
  name: 'Hero',
  render: () => (
    <Hero
      title="Say what it does in a few words."
      lead="One plain sentence on who it is for and what changes."
      actions={
        <>
          <ButtonLink href="#start" variant="primary" size="lg">Start free</ButtonLink>
          <ButtonLink href="#features" size="lg">See how it works</ButtonLink>
        </>
      }
      note="No card needed."
    />
  ),
};

/** A hero with links in both the eyebrow and note slots, showing readable link contrast on the open ground in both themes. */
export const HeroWithLinks: Story = {
  name: 'Hero with links',
  render: () => (
    <Hero
      eyebrow={
        <>
          <a href="#guides">Guides</a> / Getting started
        </>
      }
      title="Say what it does in a few words."
      lead="One plain sentence on who it is for and what changes."
      actions={
        <>
          <ButtonLink href="#start" variant="primary" size="lg">Start free</ButtonLink>
          <ButtonLink href="#features" size="lg">See how it works</ButtonLink>
        </>
      }
      note={
        <>
          Written by <a href="#author">Alex Rivera</a> · Updated weekly.
        </>
      }
    />
  ),
};

export const HeroWithVisual: Story = {
  name: 'Hero with the shell',
  render: () => (
    <Hero
      title="Say what it does in a few words."
      lead="Canopy's dark sidebar card, white work panel and tilted deck sit beside the words."
      actions={<ButtonLink href="#start" variant="primary" size="lg">Start free</ButtonLink>}
      note="No card needed."
      visual={shellPreview}
    />
  ),
};

export const Features: Story = {
  render: () => (
    <SiteSection id="features" title="Built for calm daily work" lead="Each row leads with a tilted Canopy tile, a clear title and one sentence.">
      {features}
    </SiteSection>
  ),
};

export const Plans: Story = {
  name: 'Plan cards',
  render: () => (
    <SiteSection id="pricing" tone="sunk" align="center" title="Pricing" lead="The featured plan gets the accent edge, badge and tilted deck.">
      {plans}
    </SiteSection>
  ),
};

export const ButtonLinks: Story = {
  name: 'Button links',
  render: () => (
    <Stack gap={4} align="start">
      <ButtonLink href="#start" variant="primary" size="lg" icon="send">Large primary</ButtonLink>
      <ButtonLink href="#start" variant="primary">Primary</ButtonLink>
      <ButtonLink href="#start">Secondary</ButtonLink>
      <ButtonLink href="#start" variant="quiet" size="sm">Quiet, small</ButtonLink>
    </Stack>
  ),
};

export const Footer: Story = { render: () => footer };

export const FullPage: Story = {
  name: 'A full page',
  parameters: { page: true },
  render: () => (
    <SitePage header={header} footer={footer}>
      <Hero
        title="Say what it does in a few words."
        lead="One plain sentence on who it is for and what changes."
        actions={<ButtonLink href="#start" variant="primary" size="lg">Start free</ButtonLink>}
        note="No card needed."
        visual={shellPreview}
      />
      <SiteSection id="features" title="Built for calm daily work">{features}</SiteSection>
      <SiteSection id="pricing" tone="sunk" align="center" title="Pricing">{plans}</SiteSection>
      <SiteSection id="faq" title="Questions">{questions}</SiteSection>
    </SitePage>
  ),
};

// A stand-in for a real screenshot: an app frame of plain blocks, in a light and a dark copy.
const frame = (ground: string, side: string, panel: string, line: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800"><rect width="1280" height="800" fill="${ground}"/><rect x="12" y="12" width="260" height="776" rx="18" fill="${side}"/><rect x="284" y="12" width="984" height="776" rx="18" fill="${panel}"/>${[0, 1, 2, 3, 4, 5, 6]
      .map((i) => `<rect x="320" y="${120 + i * 84}" width="${600 - (i % 3) * 90}" height="18" rx="9" fill="${line}"/><rect x="320" y="${148 + i * 84}" width="260" height="12" rx="6" fill="${line}" opacity=".5"/>`)
      .join('')}<rect x="320" y="44" width="300" height="36" rx="10" fill="${line}"/></svg>`,
  )}`;
const lightShot = frame('#EFEEEA', '#15191C', '#FFFFFF', '#E3E1DC');
const darkShot = frame('#0B0D0E', '#101315', '#181C1F', '#2A3034');

/** A framed screenshot. With darkSrc, a visitor whose system is dark sees the dark copy. */
export const ScreenshotFrame: Story = {
  name: 'Screenshot',
  render: () => (
    <div style={{ maxWidth: 720 }}>
      <Screenshot src={lightShot} darkSrc={darkShot} width={1280} height={800} alt="The app's main screen, with a list of items." caption="A caption says what to notice." />
    </div>
  ),
};

export const HeroWithScreenshot: Story = {
  name: 'Hero with a screenshot',
  render: () => (
    <Hero
      title="Say what it does in a few words."
      lead="A real screenshot of the product sits on Canopy's tilted deck beside the words."
      actions={<ButtonLink href="#start" variant="primary" size="lg">Start free</ButtonLink>}
      visual={<Screenshot src={lightShot} darkSrc={darkShot} width={1280} height={800} alt="The app's main screen." loading="eager" />}
    />
  ),
};

/** Words beside a picture, alternating sides down the page. On a phone the words always come first. */
export const Showcase: Story = {
  render: () => (
    <SiteSection title="Walk through the workspace" lead="Each SiteShowcase pairs concise copy and check points with a product screenshot.">
      <SiteShowcase
        title="Start with what needs attention first."
        points={['One short point', 'Another short point']}
        visual={<Screenshot src={lightShot} darkSrc={darkShot} width={1280} height={800} alt="The app's main screen." />}
      >
        <p>One or two sentences on what happens here and why it matters.</p>
      </SiteShowcase>
      <SiteShowcase
        reverse
        title="Follow through without losing context."
        visual={<Screenshot src={lightShot} darkSrc={darkShot} width={1280} height={800} alt="The app's main screen." caption="Captions are optional." />}
      >
        <p>The picture moves to the left on wide screens, while words always come first on a phone.</p>
      </SiteShowcase>
    </SiteSection>
  ),
};
