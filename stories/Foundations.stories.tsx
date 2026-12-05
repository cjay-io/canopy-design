import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Avatar, Badge, Button, Canopy, Check, Grid, Icon, Inline, Mark, Meter, Notice, Stack, Tag, TextField, checkAccent, deriveAccent, iconNames, isHex, useBrand } from '../src/index.js';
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
      <span className="cn-eyebrow">Eyebrow, 12px sentence case</span>
      <p className="cn-small" style={{ margin: 0 }}>Small text, 12.5px, for notes beside fields.</p>
      <p className="cn-small cn-muted" style={{ margin: 0 }}>Small muted text for hints.</p>
    </div>
  ),
};

export const Radius: Story = {
  render: () => (
    <div style={grid}>
      {Object.entries(tokens.radius).map(([k, v]) => (
        <div key={k} style={{ display: 'grid', gap: 6 }}>
          <div style={{ height: 56, borderRadius: `var(--cn-radius-${k})`, background: 'var(--cn-surface-sunk)', border: '1px solid var(--cn-border)' }} />
          <div style={{ fontSize: 12 }}>
            <strong>{k}</strong>
            <br />
            <code className="cn-muted">--cn-radius-{k} · {v}</code>
          </div>
        </div>
      ))}
    </div>
  ),
};

export const Spacing: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 8 }}>
      {Object.entries(tokens.space).map(([k, v]) => (
        <div key={k} style={{ display: 'grid', gridTemplateColumns: '170px 1fr', alignItems: 'center', gap: 12, fontSize: 12 }}>
          <span>
            <strong>{k}</strong> <code className="cn-muted">--cn-space-{k} · {v}</code>
          </span>
          <div style={{ height: 12, width: `var(--cn-space-${k})`, background: 'var(--cn-accent)', borderRadius: 3 }} />
        </div>
      ))}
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

/** The mark in the toolbar brand's tile at each size, then both tile shapes a brand can choose (shape: 'square' or 'hexagon'). */
export const MarkAndAvatar: Story = {
  name: 'Mark and avatar',
  render: function Render() {
    const brand = useBrand();
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <Mark size="sm" />
          <Mark size="md" />
          <Mark size="lg" />
          <Avatar initials="CJ" />
        </div>
        <div style={{ display: 'flex', gap: 24, alignItems: 'center', fontSize: 12 }}>
          {(['square', 'hexagon'] as const).map((shape) => (
            <Canopy key={shape} brand={{ ...brand, shape }} style={{ display: 'flex', gap: 12, alignItems: 'center', background: 'transparent' }}>
              <Mark size="sm" />
              <Mark size="md" />
              <Mark size="lg" />
              <code className="cn-muted">shape: '{shape}'</code>
            </Canopy>
          ))}
        </div>
      </div>
    );
  },
};

/** Tilt and motion: what is chosen, done or yours tilts like the mark (--cn-tilt follows --cn-mark-tilt, so a brand with tilt off straightens it all). */
export const TiltAndMotion: Story = {
  name: 'Tilt and motion',
  render: () => {
    const kebab = (k: string) => k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    return (
      <div style={{ display: 'grid', gap: 16, maxWidth: 560 }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', fontSize: 12 }}>
          <Mark size="md" />
          <span style={{ width: 28, height: 28, borderRadius: 9, background: 'var(--cn-accent)', transform: 'rotate(var(--cn-tilt))' }} />
          <span>
            <strong>tilt</strong> <code className="cn-muted">--cn-tilt · {tokens.markTilt} (follows the mark)</code>
          </span>
        </div>
        {Object.entries(tokens.motion).map(([k, v]) => (
          <div key={k} style={{ fontSize: 12 }}>
            <strong>{k}</strong> <code className="cn-muted">--cn-{kebab(k)} · {v}</code>
          </div>
        ))}
      </div>
    );
  },
};

/** Try an accent before committing to it: every tint, the contrast checks, and real components in both themes. */
export const AccentTryout: Story = {
  name: 'Accent tryout',
  render: function Render() {
    const brand = useBrand();
    const [hex, setHex] = useState(brand.accent);
    const valid = isHex(hex);
    const check = valid ? checkAccent(hex) : null;
    const sample = (theme: 'light' | 'dark') => (
      <Canopy brand={{ ...brand, accent: valid ? hex : brand.accent }} theme={theme} style={{ borderRadius: 14, padding: 16, display: 'grid', gap: 12 }}>
        <Inline>
          <Mark />
          <Button variant="primary" icon="plus">Add</Button>
          <Badge>12 open</Badge>
          <Tag>Tag</Tag>
          <Check label="Done" defaultChecked />
        </Inline>
        <Notice tone="accent" icon="sparkle">The soft tint with accent ink on it.</Notice>
        <Meter label="Progress" value={3} max={5} />
      </Canopy>
    );
    return (
      <Stack gap={6} style={{ maxWidth: 760 }}>
        <Inline align="end">
          <TextField label="Accent (#RRGGBB)" value={hex} onChange={(e) => setHex(e.target.value.trim())} error={valid ? undefined : 'Use six hex digits, such as #1F64B5.'} style={{ width: 180 }} />
          <input type="color" aria-label="Pick an accent" value={valid ? hex : '#000000'} onChange={(e) => setHex(e.target.value.toUpperCase())} style={{ width: 44, height: 42, border: 0, background: 'none' }} />
        </Inline>
        {check ? (
          <Notice tone={check.ok ? 'accent' : 'danger'}>{check.ok ? 'This accent passes every contrast check.' : check.problems.join('. ') + '.'}</Notice>
        ) : null}
        {valid ? (
          <div style={grid}>
            {Object.entries(deriveAccent(hex)).map(([k, v]) => <Swatch key={k} name={k} value={v} />)}
          </div>
        ) : null}
        <Grid min={320}>
          {sample('light')}
          {sample('dark')}
        </Grid>
      </Stack>
    );
  },
};
