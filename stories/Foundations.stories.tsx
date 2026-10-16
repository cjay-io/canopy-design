import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar, Icon, Mark, checkAccent, deriveAccent, iconNames, useBrand } from '../src/index.js';
import tokens from '../tokens.json';

const meta = { title: 'Foundations/Overview' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function Swatch({ name, value }: { name: string; value: string }) {
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <div style={{ height: 44, borderRadius: 10, background: value, border: '1px solid var(--cn-border)' }} />
      <div style={{ fontSize: 12 }}>
        <strong>{name}</strong>
        <br />
        <code className="cn-muted">{value}</code>
      </div>
    </div>
  );
}

const grid = { display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))' } as const;

export const Accent: Story = {
  render: function Render() {
    const { name, accent } = useBrand();
    const set = deriveAccent(accent);
    const check = checkAccent(accent);
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <p className="cn-soft" style={{ margin: 0 }}>
          Every tint is worked out from {name}'s one accent. Switch the brand in the toolbar to see another.
          {' '}{check.ok ? 'This accent passes every contrast check.' : check.problems.join('. ')}
        </p>
        <div style={grid}>
          {Object.entries(set).map(([k, v]) => <Swatch key={k} name={k} value={v} />)}
        </div>
      </div>
    );
  },
};

export const Colors: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 24 }}>
      {(['light', 'dark'] as const).map((scheme) => (
        <section key={scheme} style={{ display: 'grid', gap: 10 }}>
          <h2 className="cn-display cn-h2">{scheme === 'light' ? 'Light' : 'Dark'}</h2>
          <div style={grid}>
            {Object.entries(tokens.color[scheme]).map(([k, v]) => <Swatch key={k} name={k} value={v} />)}
          </div>
        </section>
      ))}
      <section style={{ display: 'grid', gap: 10 }}>
        <h2 className="cn-display cn-h2">Tag colors</h2>
        <div style={grid}>
          {Object.entries(tokens.color.tag).map(([k, v]) => <Swatch key={k} name={k} value={v} />)}
        </div>
      </section>
    </div>
  ),
};

export const Type: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 12 }}>
      <h1 className="cn-display cn-h1">Display, 30px</h1>
      <h2 className="cn-display cn-h2">Display, 23px</h2>
      <h3 className="cn-h3">Section heading, 13px</h3>
      <p style={{ margin: 0 }}>Body text in Figtree at 14px.</p>
      <p className="cn-soft" style={{ margin: 0 }}>Soft text for secondary lines.</p>
      <p className="cn-muted" style={{ margin: 0 }}>Muted text for metadata.</p>
      <span className="cn-eyebrow">Eyebrow</span>
    </div>
  ),
};

export const Icons: Story = {
  render: () => (
    <div style={{ ...grid, gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))' }}>
      {iconNames.map((n) => (
        <div key={n} style={{ display: 'grid', justifyItems: 'center', gap: 6, padding: 12, borderRadius: 12, background: 'var(--cn-surface)' }}>
          <Icon name={n} size={22} />
          <code style={{ fontSize: 11 }}>{n}</code>
        </div>
      ))}
    </div>
  ),
};

export const MarkAndAvatar: Story = {
  name: 'Mark and avatar',
  render: () => (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      <Mark size="sm" />
      <Mark size="md" />
      <Mark size="lg" />
      <Avatar initials="CJ" />
    </div>
  ),
};
