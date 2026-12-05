import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState } from 'react';
import { Avatar, Badge, Button, Canopy, Check, Grid, HoldButton, Icon, Inline, List, Mark, Meter, NavGroup, NavItem, Notice, Panel, Row, SearchField, Segmented, Select, SelectField, Stack, Table, Tag, TextField, TopBar, TopBarItem, checkAccent, deriveAccent, deriveDarkNav, iconNames, isHex, useBrand, type AccentPair, type ControlSize } from '../src/index.js';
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
    const light = deriveAccent(accent, 'light');
    const dark = deriveAccent(accent, 'dark');
    const { nav, navRaised } = deriveDarkNav(accent);
    const check = checkAccent(accent);
    return (
      <div style={{ display: 'grid', gap: 20 }}>
        <p className="cn-soft" style={{ margin: 0 }}>
          Every tint is mixed in OKLCH from {name}'s one accent. Switch the brand in the toolbar to see another.
          {' '}{check.ok ? 'This accent passes every light and dark contrast check.' : check.problems.join('. ') + '.'}
        </p>
        <section style={{ display: 'grid', gap: 10 }}>
          <h2 className="cn-h3" style={{ margin: 0 }}>Light tints (OKLCH)</h2>
          <div style={grid}>
            {Object.entries(light).map(([k, v]) => <Swatch key={k} name={k} value={v} />)}
          </div>
        </section>
        <section style={{ display: 'grid', gap: 10 }}>
          <h2 className="cn-h3" style={{ margin: 0 }}>Dark tints (OKLCH)</h2>
          <div style={grid}>
            {Object.entries({ ...dark, nav, navRaised }).map(([k, v]) => <Swatch key={k} name={k} value={v} />)}
          </div>
        </section>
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
          {scheme === 'dark' ? (
            <p className="cn-small cn-muted" style={{ margin: 0 }}>
              All neutrals share the warm stone hue. In dark mode, <code>nav</code> and <code>navRaised</code> shown here are the warm bases before 26% of <code>--cn-accent</code> is mixed in.
            </p>
          ) : null}
          <div style={grid}>
            {Object.entries(tokens.color[scheme]).map(([k, v]) => <Swatch key={k} name={k} value={v} />)}
          </div>
        </section>
      ))}
      <section style={{ display: 'grid', gap: 10 }}>
        <h2 className="cn-display cn-h2">Status tints</h2>
        <p className="cn-small cn-muted" style={{ margin: 0 }}>
          Success, warning, info and danger each derive a soft fill and ink the way accent does. Status never relies on color alone.
        </p>
        <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
          {(['success', 'warning', 'info', 'danger'] as const).map((tone) => (
            <div key={tone} style={{ display: 'grid', gap: 8, padding: 'var(--cn-space-4)', borderRadius: 'var(--cn-radius-md)', background: 'var(--cn-surface)', border: '1px solid var(--cn-border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <Badge tone={tone}>{tone[0]!.toUpperCase() + tone.slice(1)}</Badge>
                <span style={{ width: 20, height: 20, borderRadius: 'var(--cn-radius-xs)', background: `var(--cn-${tone})` }} aria-hidden="true" />
              </div>
              <div className="cn-small" style={{ display: 'grid', gap: 2 }}>
                <code className="cn-muted">--cn-{tone}</code>
                <code className="cn-muted">--cn-{tone}-soft</code>
                <code className="cn-muted">--cn-{tone}-ink</code>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section style={{ display: 'grid', gap: 10 }}>
        <h2 className="cn-display cn-h2">Fixed colors</h2>
        <div style={grid}>
          {Object.entries(tokens.color.fixed).map(([k, v]) => <Swatch key={k} name={k} value={v} />)}
        </div>
      </section>
      <section style={{ display: 'grid', gap: 10 }}>
        <h2 className="cn-display cn-h2">Tag colors</h2>
        <div style={grid}>
          {Object.entries(tokens.color.tag).map(([k, v]) => <Swatch key={k} name={k} value={v} />)}
        </div>
      </section>
    </div>
  ),
};

const textUse: Record<string, string> = {
  xs: 'Labels, counts, eyebrows',
  sm: 'Hints, small buttons, meta',
  md: 'Body text',
  lg: 'Command input, coarse-pointer fields',
  xl: 'App name, empty-state title',
  '2xl': 'Section titles, cn-h2',
  '3xl': 'Stat values, cn-h1',
  '4xl': 'Largest display',
  hero: 'Sign-in tagline only: 36px, growing to 58px on wide windows',
};

/** The eight named type steps. Every font size in canopy.css is one of them; hero is the one responsive exception. */
export const Type: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 12 }}>
      {Object.entries(tokens.text).map(([k, v]) => (
        <div key={k} style={{ display: 'grid', gridTemplateColumns: '220px 1fr', alignItems: 'baseline', gap: 12 }}>
          <span className="cn-small">
            <strong>{k}</strong> <code className="cn-muted">--cn-text-{k} · {v}</code>
          </span>
          <span className={k === 'md' || k === 'sm' || k === 'xs' || k === 'lg' ? undefined : 'cn-display'} style={{ fontSize: `var(--cn-text-${k})`, lineHeight: 1.15 }}>
            {textUse[k]}
          </span>
        </div>
      ))}
      <hr style={{ border: 0, borderTop: '1px solid var(--cn-border)', width: '100%' }} />
      <h1 className="cn-display cn-h1">Display, cn-h1 (3xl)</h1>
      <h2 className="cn-display cn-h2">Display, cn-h2 (2xl)</h2>
      <h3 className="cn-h3">Section heading, cn-h3 (sm)</h3>
      <p style={{ margin: 0 }}>Body text in Figtree (md).</p>
      <p className="cn-soft" style={{ margin: 0 }}>Soft text for secondary lines.</p>
      <p className="cn-muted" style={{ margin: 0 }}>Muted text for metadata.</p>
      <span className="cn-eyebrow">Eyebrow, xs sentence case</span>
      <p className="cn-small" style={{ margin: 0 }}>Small text (sm), for notes beside fields.</p>
      <p className="cn-small cn-muted" style={{ margin: 0 }}>Small muted text for hints.</p>
    </div>
  ),
};

function Corner({ name, value, note }: { name: string; value: string; note: string }) {
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <div style={{ height: 56, borderRadius: `var(--cn-radius-${name})`, background: 'var(--cn-surface-sunk)', border: '1px solid var(--cn-border)' }} />
      <div className="cn-small">
        <strong>{name}</strong>
        <br />
        <code className="cn-muted">--cn-radius-{name} · {value}</code>
        <br />
        <span className="cn-muted">{note}</span>
      </div>
    </div>
  );
}

/** Five corner steps and the pill. The role names stay as aliases. An inner corner is its container's step minus the inset. */
export const Radius: Story = {
  render: () => {
    const aliases = tokens.radiusAlias as Record<string, string>;
    const steps = Object.entries(tokens.radius).filter(([k]) => !(k in aliases));
    const aliasOf = (step: string) => Object.entries(aliases).filter(([, s]) => s === step).map(([a]) => a);
    return (
      <div style={{ display: 'grid', gap: 24 }}>
        <div style={grid}>
          {steps.map(([k, v]) => (
            <Corner key={k} name={k} value={v} note={aliasOf(k).length ? `alias: ${aliasOf(k).join(', ')}` : 'shape'} />
          ))}
        </div>
        <div style={{ display: 'grid', gap: 8, maxWidth: 360 }}>
          <span className="cn-eyebrow">Inner corner: lg panel, 4px inset, so lg minus space-1</span>
          <div style={{ padding: 'var(--cn-space-1)', borderRadius: 'var(--cn-radius-lg)', background: 'var(--cn-surface-sunk)', border: '1px solid var(--cn-border)' }}>
            <div style={{ padding: 'var(--cn-space-3) var(--cn-space-4)', borderRadius: 'calc(var(--cn-radius-lg) - var(--cn-space-1))', background: 'var(--cn-accent-soft)', color: 'var(--cn-accent-ink)' }}>
              calc(var(--cn-radius-lg) - var(--cn-space-1))
            </div>
          </div>
        </div>
      </div>
    );
  },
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
      <p className="cn-small cn-muted" style={{ margin: 0 }}>
        Larger insets add two steps, such as calc(var(--cn-space-8) + var(--cn-space-5)) for 44px. Only 1px and 2px optical nudges stay raw.
      </p>
    </div>
  ),
};

/** Every control shares one of two heights through tokens: --cn-control-h (40px) and --cn-control-h-sm (32px). */
export const ControlHeights: Story = {
  name: 'Control heights',
  render: function Render() {
    const [q, setQ] = useState('Plan');
    const [view, setView] = useState<'list' | 'board'>('list');
    const sizes: readonly { size: ControlSize; token: string; value: string; label: string }[] = [
      { size: 'md', token: '--cn-control-h', value: tokens.control.h, label: 'Default (md)' },
      { size: 'sm', token: '--cn-control-h-sm', value: tokens.control.hSm, label: 'Compact (sm)' },
    ];
    return (
      <Stack gap={7}>
        {sizes.map(({ size, token, value, label }) => (
          <Stack key={size} gap={4}>
            <span className="cn-small">
              <strong>{label}</strong> <code className="cn-muted">{token} · {value}</code>
            </span>
            <Inline align="end">
              <TextField label="Title" size={size} defaultValue="Quarterly plan" />
              <SelectField label="Status" size={size} defaultValue="open">
                <option value="open">Open</option>
                <option value="done">Done</option>
              </SelectField>
              <Button variant="primary" size={size}>Save</Button>
            </Inline>
            <Inline>
              <SearchField label={`Search (${size})`} size={size} value={q} onChange={(e) => setQ(e.target.value)} onClear={() => setQ('')} />
              <Select aria-label={`Sort (${size})`} size={size} defaultValue="due">
                <option value="due">Due date</option>
                <option value="name">Name</option>
              </Select>
              <Segmented
                label={`Layout (${size})`}
                size={size}
                value={view}
                onChange={setView}
                options={[
                  { value: 'list', label: 'List' },
                  { value: 'board', label: 'Board' },
                ]}
              />
              <Button size={size}>Export</Button>
              <HoldButton size={size} question="Delete items?" onConfirm={() => {}}>Delete</HoldButton>
            </Inline>
          </Stack>
        ))}
      </Stack>
    );
  },
};

/** Use the Density toolbar to switch the same navigation, fields, list and table between modes. */
export const Density: Story = {
  render: () => (
    <main style={{ maxWidth: '48rem', margin: 'auto' }}>
      <Stack gap={4}>
        <TopBar label="Project navigation" homeHref="#queue">
          <TopBarItem href="#queue" current>Work queue</TopBarItem>
          <TopBarItem href="#activity">Activity</TopBarItem>
        </TopBar>
        <Panel id="queue">
          <Stack gap={5}>
            <h1 className="cn-display cn-h2">Work queue</h1>
            <Inline align="end">
              <TextField label="Work item" placeholder="Write a title" />
              <Button variant="primary">Add item</Button>
            </Inline>
            <List label="Up next">
              <Row title="Review the release notes" meta="Today" />
              <Row title="Confirm the rollout checklist" meta="Tomorrow" />
              <Row title="Share the launch update" meta="This week" />
            </List>
            <Table id="activity">
              <caption>Recent activity</caption>
              <thead><tr><th scope="col">Item</th><th scope="col">Status</th></tr></thead>
              <tbody>
                <tr><td>Release notes</td><td>In review</td></tr>
                <tr><td>Rollout checklist</td><td>Draft</td></tr>
              </tbody>
            </Table>
          </Stack>
        </Panel>
      </Stack>
    </main>
  ),
};

const elevationUse: Record<string, string> = {
  sm: 'A switch knob, the picked segment, a flow card',
  md: 'Menus, toasts, the tab bar',
  lg: 'Dialogs, sheets, drawers, the side panel over the page',
};

/** Three shadows, on the raised surface. In dark mode the raised surface is lighter and the shadow adds a hairline edge. */
export const Elevation: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', padding: 'var(--cn-space-6)', background: 'var(--cn-ground)', borderRadius: 'var(--cn-radius-lg)' }}>
      {(['sm', 'md', 'lg'] as const).map((k) => (
        <div key={k} style={{ display: 'grid', gap: 6, padding: 'var(--cn-space-6)', minHeight: 110, borderRadius: 'var(--cn-radius-lg)', background: 'var(--cn-surface-raised)', boxShadow: `var(--cn-shadow-${k})` }}>
          <strong>--cn-shadow-{k}</strong>
          <span className="cn-small cn-muted">{elevationUse[k]}</span>
        </div>
      ))}
    </div>
  ),
};

const layerUse: Record<string, string> = {
  sticky: 'StickyActionBar, the side panel tab',
  float: 'Menus, the phone TabBar',
  bar: 'TopBar, the open phone Sidebar menu',
  overlay: 'SidePanel when it covers the page',
  toast: 'Toasts, above everything',
};

/** Named layers, lowest first. Dialogs, sheets and drawers use the browser's top layer, above all of these. */
export const Layers: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 8, maxWidth: 560 }}>
      {Object.entries(tokens.layer).map(([k, v], i) => (
        <div key={k} className="cn-small" style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: 12, alignItems: 'center', marginLeft: i * 12, padding: 'var(--cn-space-3) var(--cn-space-5)', borderRadius: 'var(--cn-radius-md)', background: 'var(--cn-surface-raised)', boxShadow: 'var(--cn-shadow-sm)' }}>
          <span>
            <strong>{k}</strong> <code className="cn-muted">--cn-layer-{k} · {v}</code>
          </span>
          <span className="cn-muted">{layerUse[k]}</span>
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
        <p className="cn-small cn-muted" style={{ margin: 0 }}>
          Fast for hover and color changes, base for panels arriving, slow for tiles settling. The snap easing is kept for tilt.
        </p>
      </div>
    );
  },
};

function PairList({ title, pairs }: { title: string; pairs: AccentPair[] }) {
  return (
    <section style={{ display: 'grid', gap: 8 }}>
      <h3 className="cn-h3" style={{ margin: 0 }}>{title}</h3>
      <div style={{ display: 'grid', gap: 6 }}>
        {pairs.map((pair) => (
          <div
            key={`${pair.theme}-${pair.label}`}
            className="cn-small"
            style={{
              display: 'grid',
              gridTemplateColumns: '44px 1fr auto auto',
              alignItems: 'center',
              gap: 10,
              padding: '6px 10px',
              borderRadius: 'var(--cn-radius-sm)',
              background: 'var(--cn-surface)',
              border: '1px solid var(--cn-border)',
            }}
          >
            <span
              style={{
                display: 'inline-grid',
                placeItems: 'center',
                height: 24,
                borderRadius: 6,
                background: pair.bg,
                color: pair.fg,
                fontWeight: 700,
                fontSize: 12,
                border: '1px solid var(--cn-border)',
              }}
            >
              Aa
            </span>
            <span>{pair.label}</span>
            <code className="cn-muted">{pair.ratio.toFixed(2)}:1</code>
            <strong style={{ color: pair.ok ? 'var(--cn-accent-ink)' : 'var(--cn-danger)' }}>{pair.ok ? 'Pass' : 'Fail'}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Try an accent before committing to it: light and dark OKLCH tints, contrast checks for both themes, and real components side by side. */
export const AccentTryout: Story = {
  name: 'Accent tryout',
  render: function Render() {
    const brand = useBrand();
    const [hex, setHex] = useState(brand.accent);
    useEffect(() => {
      setHex(brand.accent);
    }, [brand.accent]);
    const valid = isHex(hex);
    const check = valid ? checkAccent(hex) : null;
    const darkNav = valid ? deriveDarkNav(hex) : null;
    const sample = (theme: 'light' | 'dark') => (
      <Canopy brand={{ ...brand, accent: valid ? hex : brand.accent }} theme={theme} style={{ borderRadius: 14, padding: 16, display: 'grid', gap: 12 }}>
        <div className="cn-nav" style={{ position: 'static', height: 'auto', minWidth: 0, width: '100%' }}>
          <div className="cn-nav-brand">
            <Mark size="sm" />
            <span className="cn-nav-name">{brand.name}</span>
          </div>
          <NavGroup label={theme === 'dark' ? 'Tinted dark sidebar' : 'Warm neutral sidebar'}>
            <NavItem href="#today" icon="inbox" current count={4}>Today</NavItem>
            <NavItem href="#upcoming" icon="calendar" count={2}>Upcoming</NavItem>
          </NavGroup>
        </div>
        <Inline>
          <Mark />
          <Button variant="primary" icon="plus">Add</Button>
          <Badge>12 open</Badge>
          <Tag>Tag</Tag>
          <Check label="Done" defaultChecked />
        </Inline>
        <Notice tone="accent" icon="sparkle">The soft tint with accent ink on it.</Notice>
        <p className="cn-small" style={{ margin: 0 }}>
          Links use accent ink:{' '}
          <a href="#accent-link" onClick={(e) => e.preventDefault()}>View details</a>.
        </p>
        <Meter label="Progress" value={3} max={5} />
      </Canopy>
    );
    return (
      <Stack gap={6} style={{ maxWidth: 800 }}>
        <Inline align="end">
          <TextField label="Accent (#RRGGBB)" value={hex} onChange={(e) => setHex(e.target.value.trim())} error={valid ? undefined : 'Use six hex digits, such as #1F64B5.'} style={{ width: 180 }} />
          <input type="color" aria-label="Pick an accent" value={valid ? hex : '#000000'} onChange={(e) => setHex(e.target.value.toUpperCase())} style={{ width: 44, height: 'var(--cn-control-h)', border: 0, background: 'none' }} />
        </Inline>
        {check ? (
          <Notice tone={check.ok ? 'accent' : 'danger'}>{check.ok ? 'This accent passes every light and dark contrast check.' : check.problems.join('. ') + '.'}</Notice>
        ) : null}
        {darkNav ? (
          <Stack gap={4}>
            <section style={{ display: 'grid', gap: 10 }}>
              <h3 className="cn-h3" style={{ margin: 0 }}>Light tints (OKLCH)</h3>
              <div style={grid}>
                {Object.entries(deriveAccent(hex, 'light')).map(([k, v]) => <Swatch key={k} name={k} value={v} />)}
              </div>
            </section>
            <section style={{ display: 'grid', gap: 10 }}>
              <h3 className="cn-h3" style={{ margin: 0 }}>Dark tints (OKLCH)</h3>
              <div style={grid}>
                {Object.entries({ ...deriveAccent(hex, 'dark'), nav: darkNav.nav, navRaised: darkNav.navRaised }).map(([k, v]) => <Swatch key={k} name={k} value={v} />)}
              </div>
            </section>
          </Stack>
        ) : null}
        {check ? (
          <Grid min={340}>
            <PairList title="Light theme checks" pairs={check.pairs.filter((p) => p.theme === 'light')} />
            <PairList title="Dark theme checks" pairs={check.pairs.filter((p) => p.theme === 'dark')} />
          </Grid>
        ) : null}
        <Grid min={320}>
          {sample('light')}
          {sample('dark')}
        </Grid>
      </Stack>
    );
  },
};
