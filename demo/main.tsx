import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/canopy.css';
import {
  AccountMenu,
  AppShell,
  Badge,
  Button,
  Canopy,
  Check,
  Chip,
  Chips,
  Dialog,
  Divider,
  IconButton,
  Kbd,
  List,
  Mark,
  NavGroup,
  NavSearch,
  NavItem,
  Notice,
  PageHeader,
  Panel,
  ProgressRing,
  Row,
  Segmented,
  Select,
  Sidebar,
  SignInScreen,
  SplitScreen,
  Tag,
  TextAreaField,
  TextField,
  Tile,
  Tiles,
  Toast,
  checkAccent,
  type AppBrand,
} from '../src/index.js';

const BRANDS: AppBrand[] = [
  { name: 'resumate', accent: '#1F64B5', glyph: 'R' },
  { name: 'tickoff', accent: '#1A7F53' },
  { name: '[Notes app]', accent: '#5B3BE0', glyph: 'N' },
  { name: '[Budget app]', accent: '#C2531A', glyph: 'B' },
];

function Demo() {
  const params = new URLSearchParams(location.search);
  const [brand, setBrand] = useState<AppBrand>(BRANDS[Number(params.get('brand') ?? 0)] ?? BRANDS[0]!);
  const [theme, setTheme] = useState<'light' | 'dark' | undefined>((params.get('theme') as 'light' | 'dark') ?? undefined);
  const [filter, setFilter] = useState('All');
  const [open, setOpen] = useState(false);
  const [layout, setLayout] = useState<'list' | 'board' | 'calendar'>('list');
  const screen = params.get('screen') ?? 'app';

  if (screen === 'remembered' || screen === 'welcome') {
    return (
      <Canopy brand={brand} theme={theme}>
        <SignInScreen
          tagline="Placeholder tagline."
          remembered={screen === 'remembered' ? { name: 'Sam Lee', masked: 's••••@example.com' } : null}
          notice={screen === 'remembered' ? 'You signed out on this device.' : undefined}
          ways="Passkey, email link or a social account."
          footer="Sign-up is by invite only."
          onSignIn={() => {}}
          onForget={() => {}}
        />
      </Canopy>
    );
  }
  const check = checkAccent(brand.accent);

  if (screen === 'signin') {
    return (
      <Canopy brand={brand} theme={theme}>
        <SplitScreen
          hero={
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Mark size="lg" />
                <span className="cn-display" style={{ fontSize: 26, color: '#FFFFFF' }}>{brand.name}</span>
              </div>
              <h1 className="cn-display" style={{ fontSize: 56, lineHeight: 1 }}>
                One resume.<br />
                <span style={{ color: 'var(--cn-accent-on-dark)' }}>Every job.</span>
              </h1>
              <p style={{ color: '#AEB7BB', maxWidth: 400, fontSize: 16 }}>Placeholder hero copy for the demo.</p>
            </>
          }
        >
          <div>
            <h2 className="cn-display cn-h1">Welcome back</h2>
            <p className="cn-muted" style={{ margin: '6px 0 0' }}>Pick up where you left off.</p>
          </div>
          <Button variant="primary">Continue with Google</Button>
          <Divider>or use another way</Divider>
          <Button block icon="mail">Email me a sign-in link</Button>
          <Button block icon="key">Use a passkey</Button>
        </SplitScreen>
      </Canopy>
    );
  }

  return (
    <Canopy brand={brand} theme={theme}>
      <AppShell
        nav={
          <Sidebar
            brandHref="?"
            brandActions={<IconButton icon="bell" label="Notifications" />}
            top={
              <>
                <NavSearch href="#" />
                <IconButton icon="plus" label="Add" variant="primary" />
              </>
            }
            footer={
              <AccountMenu
                name="Sam Lee"
                detail="Synced just now"
                sync="synced"
                items={[
                  { id: 'settings', label: 'Settings', hint: ',', onSelect: () => {} },
                  { id: 'theme', label: 'Switch theme', onSelect: () => setTheme(theme === 'dark' ? 'light' : 'dark') },
                  { id: 'out', label: 'Sign out', divider: true, onSelect: () => {} },
                ]}
              />
            }
          >
            <NavGroup>
              <NavItem href="#" glyph="M" current count="12">Master resume</NavItem>
              <NavItem href="#" glyph="J" count="3">Jobs</NavItem>
              <NavItem href="#" glyph="E">Exports</NavItem>
            </NavGroup>
            <NavGroup label="Brand" action={<IconButton icon="plus" label="Add brand" />}>
              {BRANDS.map((b, i) => (
                <NavItem key={b.name} href={`?brand=${i}`} hue={b.accent} glyph={b.glyph ?? '✓'} onClick={(e) => { e.preventDefault(); setBrand(b); }}>
                  {b.name}
                </NavItem>
              ))}
            </NavGroup>
          </Sidebar>
        }
        aside={
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Tag color="#2B6CB0">Experience</Tag>
              <IconButton icon="close" label="Close details" />
            </div>
            <h2 className="cn-display cn-h2">Senior Product Engineer</h2>
            <p className="cn-soft" style={{ margin: 0 }}>[Company] · 2021 to now</p>
            <Tiles>
              <Tile accent label="Bullets" value="8" />
              <Tile label="Skills" value="11" />
            </Tiles>
            <TextAreaField label="Notes for the tailor" hint="Only you see this." defaultValue="Lead with the platform rewrite." />
            <Button variant="primary" icon="sparkle" onClick={() => setOpen(true)}>Open a dialog</Button>
          </>
        }
      >
        <PageHeader
          title="Master resume"
          badge={<Badge>Updated today</Badge>}
          actions={
            <>
              <ProgressRing value={4} max={6} label="4 of 6 sections filled" />
              <span style={{ fontSize: 13, lineHeight: 1.25 }}><strong>4 of 6</strong><br /><span className="cn-muted">sections</span></span>
              <IconButton icon="sliders" label="View options" />
              <Button variant="dark" size="sm" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>Theme: {theme ?? 'auto'}</Button>
            </>
          }
        />
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <Segmented label="Layout" value={layout} onChange={setLayout} options={[{ value: 'list', label: 'List' }, { value: 'board', label: 'Board' }, { value: 'calendar', label: 'Calendar' }]} />
          <Select aria-label="Sort by" defaultValue="manual">
            <option value="manual">Manual order</option>
            <option value="date">Date</option>
          </Select>
          <span className="cn-muted" style={{ fontSize: 13 }}>Search with <Kbd>⌘</Kbd> <Kbd>K</Kbd></span>
        </div>
        <Chips label="Filter sections">
          {['All', 'Experience', 'Skills', 'Education'].map((f) => (
            <Chip key={f} pressed={filter === f} onPressedChange={() => setFilter(f)}>{f}</Chip>
          ))}
        </Chips>
        {!check.ok ? <Notice tone="danger">{check.problems.join('. ')}</Notice> : null}
        <Notice tone="accent" icon="sparkle">Three bullets look like duplicates. Review them before tailoring.</Notice>
        <List label="Bullets">
          <Row lead={<Check label="Include: Rebuilt billing" defaultChecked />} title="Rebuilt billing on a usage ledger" meta={<><span>2023</span><span>Impact</span></>} trail={<Tag color="#2B6CB0">Experience</Tag>} done />
          <Row lead={<Check label="Include: Led a team" ring="#C2410C" />} title="Led a team of five through a platform rewrite" meta="2022" actions={<><IconButton icon="edit" label="Edit" /><IconButton icon="more" label="More actions" /></>} trail={<Tag color="#6B4FD8">Leadership</Tag>} />
          <Row lead={<Check label="Include: TypeScript" />} title="TypeScript, React, Cloudflare Workers" meta="Skills" trail={<Tag color="#2F8F83">Skills</Tag>} />
        </List>
        <Panel sunk>
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            <TextField label="Job title" hint="As it appears on the offer" />
            <TextField label="Company" error="Add a company name" />
          </div>
        </Panel>
        <Toast action={<><Button size="sm">Undo</Button><IconButton icon="close" label="Dismiss" /></>}>Bullet removed</Toast>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Button variant="primary" icon="plus">Add bullet</Button>
          <Button icon="upload">Upload resume</Button>
          <Button variant="quiet">Cancel</Button>
          <Button variant="danger">Delete</Button>
          <Button disabled>Disabled</Button>
        </div>
      </AppShell>
      <Dialog open={open} onClose={() => setOpen(false)} title="Tailor to a job" footer={<><Button variant="quiet" onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary">Tailor</Button></>}>
        <TextAreaField label="Job description" placeholder="Paste the posting" />
      </Dialog>
    </Canopy>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Demo />
  </StrictMode>,
);
