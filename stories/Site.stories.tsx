import type { Meta, StoryObj } from '@storybook/react-vite';
import { Canopy, useBrand, Grid, Panel, Stack } from '../src/index.js';
import { ButtonLink, Feature, FeatureGrid, Hero, PlanCard, Screenshot, SiteFooter, SiteHeader, SitePage, SiteSection, SiteShowcase } from '../packages/blocks/src/index.js';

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
        <ButtonLink href="#" variant="quiet">Sign in</ButtonLink>
        <ButtonLink href="#" variant="primary">Start free</ButtonLink>
      </>
    }
  />
);

const footer = (
  <SiteFooter
    note="A short line about what the product is for."
    groups={[
      { title: 'Product', links: [{ href: '#features', label: 'Features' }, { href: '#pricing', label: 'Pricing' }] },
      { title: 'Account', links: [{ href: '#', label: 'Sign in' }, { href: '#', label: 'Start free' }] },
    ]}
  />
);

const features = (
  <FeatureGrid>
    <Feature icon="file" title="Keep it in one place">Everything you have lives in one list, so nothing gets lost.</Feature>
    <Feature icon="sparkle" title="Get help when you want it" tag="Pro">Suggestions show up as changes you accept or turn down.</Feature>
    <Feature icon="download" title="Take it with you">Download a clean copy whenever you need one.</Feature>
  </FeatureGrid>
);

const plans = (
  <Grid min={260} gap={6}>
    <PlanCard name="Trial" price="Free" description="Try every feature before you pay." features={['Everything in Pro', 'No card needed']} action={<ButtonLink href="#">Start free</ButtonLink>} />
    <PlanCard name="Base" price="$10" period="a month" alt="or $80 a year" description="The core of it." features={['One thing', 'Another thing']} action={<ButtonLink href="#">Pick Base</ButtonLink>} />
    <PlanCard name="Pro" price="$30" period="a month" alt="or $250 a year" description="All of it." features={['Everything in Base', 'The helpers']} action={<ButtonLink href="#" variant="primary">Pick Pro</ButtonLink>} featured badge="Most picked" />
  </Grid>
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
      eyebrow="New: a short announcement"
      title="Say what it does in a few words."
      lead="One or two plain sentences on who it is for and what changes for them."
      actions={
        <>
          <ButtonLink href="#" variant="primary" size="lg">Start free</ButtonLink>
          <ButtonLink href="#" size="lg">See how it works</ButtonLink>
        </>
      }
      note="No card needed."
    />
  ),
};

export const HeroWithVisual: Story = {
  name: 'Hero with a picture',
  render: () => (
    <Hero
      title="Say what it does in a few words."
      lead="The picture sits beside the words on a wide screen and under them on a phone."
      actions={<ButtonLink href="#" variant="primary" size="lg">Start free</ButtonLink>}
      visual={
        <Panel>
          <Stack gap={3}>
            <strong>A picture of the product</strong>
            <span className="cn-muted">Real components, or a Screenshot of the product (see below).</span>
          </Stack>
        </Panel>
      }
    />
  ),
};

export const Features: Story = {
  render: () => (
    <SiteSection id="features" eyebrow="What it does" title="Features in a grid" lead="Each card has an icon, a title and a line or two. A tag marks the plan that has it.">
      {features}
    </SiteSection>
  ),
};

export const Plans: Story = {
  name: 'Plan cards',
  render: () => (
    <SiteSection id="pricing" tone="sunk" align="center" title="Pricing" lead="The featured plan gets the accent edge and a badge.">
      {plans}
    </SiteSection>
  ),
};

export const ButtonLinks: Story = {
  name: 'Button links',
  render: () => (
    <Stack gap={4} align="start">
      <ButtonLink href="#" variant="primary" size="lg" icon="send">Large primary</ButtonLink>
      <ButtonLink href="#" variant="primary">Primary</ButtonLink>
      <ButtonLink href="#">Secondary</ButtonLink>
      <ButtonLink href="#" variant="quiet" size="sm">Quiet, small</ButtonLink>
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
        lead="One or two plain sentences on who it is for and what changes for them."
        actions={<ButtonLink href="#" variant="primary" size="lg">Start free</ButtonLink>}
        note="No card needed."
      />
      <SiteSection id="features" eyebrow="What it does" title="Features">{features}</SiteSection>
      <SiteSection id="pricing" tone="sunk" align="center" title="Pricing">{plans}</SiteSection>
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
      lead="A real screenshot of the product beside the words."
      actions={<ButtonLink href="#" variant="primary" size="lg">Start free</ButtonLink>}
      visual={<Screenshot src={lightShot} darkSrc={darkShot} width={1280} height={800} alt="The app's main screen." loading="eager" />}
    />
  ),
};

/** Words beside a picture, alternating sides down the page. On a phone the words always come first. */
export const Showcase: Story = {
  render: () => (
    <SiteSection eyebrow="How it works" title="A story told in steps" lead="Each step is a SiteShowcase: an eyebrow, a heading, a line or two, a few points and a picture.">
      <SiteShowcase
        eyebrow="Step 1"
        title="Start with the thing people came for."
        points={['One short point', 'Another short point']}
        visual={<Screenshot src={lightShot} darkSrc={darkShot} width={1280} height={800} alt="The app's main screen." />}
      >
        <p>One or two sentences on what happens here and why it matters.</p>
      </SiteShowcase>
      <SiteShowcase
        reverse
        eyebrow="Step 2"
        title="Then show what comes next."
        visual={<Screenshot src={lightShot} darkSrc={darkShot} width={1280} height={800} alt="The app's main screen." caption="Captions are optional." />}
      >
        <p>The picture moves to the left, so the eye zigzags down the page.</p>
      </SiteShowcase>
    </SiteSection>
  ),
};
