import type { Meta, StoryObj } from '@storybook/react-vite';
import { AttributionLink, Button, Canopy, Card, Divider, Inline, Panel, Stack, attributionLinkHtml } from '../src/index.js';

const meta = {
  title: 'Content/Attribution link',
  component: AttributionLink,
  args: {
    href: 'https://example.com/?ref=widget',
    label: 'Powered by Northwind',
    external: true,
  },
  argTypes: {
    href: { control: 'text' },
    label: { control: 'text' },
    external: { control: 'boolean' },
  },
} satisfies Meta<typeof AttributionLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const SAMPLE_ACCENTS = [
  { name: 'Moss green', accent: '#1A7F53', label: 'Powered by Northwind' },
  { name: 'Deep plum', accent: '#7A2E8E', label: 'Powered by Fieldstone' },
  { name: 'Cobalt blue', accent: '#1F64B5', label: 'Built with Blue Harbor' },
  { name: 'Warm rust', accent: '#C2531A', label: 'Powered by Meadow' },
] as const;

export const ThemesAndCustomAccents: Story = {
  name: 'Themes and custom accents',
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
      {(['light', 'dark'] as const).map((theme) => (
        <Canopy
          key={theme}
          theme={theme}
          brand={{ name: 'northwind', accent: '#7A2E8E', glyph: 'N', tilt: false }}
          style={{ padding: 16, borderRadius: 'var(--cn-radius-shell)' }}
        >
          <Stack gap={4}>
            <span className="cn-eyebrow">{theme === 'light' ? 'Light theme' : 'Dark theme'}</span>
            {SAMPLE_ACCENTS.map((item) => (
              <Canopy
                key={item.accent}
                theme={theme}
                brand={{ name: item.name, accent: item.accent }}
                style={{ background: 'transparent' }}
              >
                <Card style={{ padding: '12px 14px' }}>
                  <Stack gap={3}>
                    <Inline justify="between">
                      <span className="cn-small cn-soft">{item.name} ({item.accent})</span>
                      <Button size="sm" variant="primary">Ask</Button>
                    </Inline>
                    <Divider />
                    <Inline justify="center">
                      <AttributionLink href="https://example.com/?ref=help-center" label={item.label} external />
                    </Inline>
                  </Stack>
                </Card>
              </Canopy>
            ))}
          </Stack>
        </Canopy>
      ))}
    </div>
  ),
};

export const PhoneWidth: Story = {
  name: 'Phone width (light and dark)',
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }}>
      {(['light', 'dark'] as const).map((theme) => (
        <Canopy
          key={theme}
          theme={theme}
          brand={{ name: 'northwind', accent: '#7A2E8E', glyph: 'N', tilt: false }}
          style={{ width: 320, maxWidth: '100%', padding: 12, borderRadius: 'var(--cn-radius-shell)' }}
        >
          <Stack gap={4}>
            <span className="cn-eyebrow">320px · {theme}</span>
            <Panel style={{ padding: 14 }}>
              <Stack gap={3}>
                <strong className="cn-h3">Chat widget</strong>
                <p className="cn-small cn-muted" style={{ margin: 0 }}>
                  Ask a question and we will reply by email.
                </p>
                <Divider />
                <Inline justify="center">
                  <AttributionLink href="https://example.com/?ref=widget" label="Powered by Northwind" external />
                </Inline>
              </Stack>
            </Panel>
            <Panel sunk style={{ padding: 14 }}>
              <Stack gap={3}>
                <strong className="cn-h3">Help page footer (long label)</strong>
                <Inline justify="between">
                  <span className="cn-small cn-muted">© Example Co</span>
                  <AttributionLink
                    href="https://example.com/?ref=help-center"
                    label="Powered by Northwind Support Platform"
                    external
                  />
                </Inline>
              </Stack>
            </Panel>
          </Stack>
        </Canopy>
      ))}
    </div>
  ),
};

export const ServerRenderedHtml: Story = {
  name: 'Server-rendered HTML and email',
  render: () => {
    const pageHtml = attributionLinkHtml({
      href: 'https://example.com/?ref=help-center',
      label: 'Powered by Northwind',
      external: true,
    });
    const emailLightHtml = attributionLinkHtml({
      href: 'https://example.com/?ref=email',
      label: 'Powered by Northwind',
      external: true,
      inlineStyles: true,
    });
    const emailDarkHtml = attributionLinkHtml({
      href: 'https://example.com/?ref=email',
      label: 'Powered by Northwind',
      external: true,
      inlineStyles: 'dark',
    });
    return (
      <Stack gap={5} style={{ maxWidth: 640 }}>
        <Card style={{ padding: 16 }}>
          <Stack gap={3}>
            <span className="cn-eyebrow">Stylesheet-backed HTML (canopy.css)</span>
            <div dangerouslySetInnerHTML={{ __html: pageHtml }} />
            <code className="cn-small cn-muted" style={{ overflowWrap: 'anywhere' }}>{pageHtml}</code>
          </Stack>
        </Card>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
          <div style={{ background: '#FFFFFF', border: '1px solid var(--cn-border)', borderRadius: 'var(--cn-radius-panel)', padding: 16 }}>
            <Stack gap={2}>
              <span className="cn-eyebrow" style={{ color: '#60696D' }}>Email footer (light inlineStyles)</span>
              <div dangerouslySetInnerHTML={{ __html: emailLightHtml }} />
            </Stack>
          </div>
          <div style={{ background: '#171B1E', border: '1px solid #2E3539', borderRadius: 'var(--cn-radius-panel)', padding: 16 }}>
            <Stack gap={2}>
              <span className="cn-eyebrow" style={{ color: '#9AA4A8' }}>Email footer (dark inlineStyles)</span>
              <div dangerouslySetInnerHTML={{ __html: emailDarkHtml }} />
            </Stack>
          </div>
        </div>
      </Stack>
    );
  },
};
