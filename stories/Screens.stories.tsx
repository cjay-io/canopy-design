import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import {
  AppShell, Avatar, Badge, Button, Check, Chip, Chips, Divider, IconButton, List, Mark, NavGroup, NavItem,
  Notice, PageHeader, ProgressRing, ProviderButton, Row, Sidebar, SignInScreen, SplitScreen, Tag, TextAreaField, TextField, Tile, Tiles, useBrand,
} from '../src/index.js';

const meta = { title: 'Screens', parameters: { page: true } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function Nav() {
  return (
    <Sidebar
      brandActions={<IconButton icon="bell" label="Notifications" />}
      footer={<NavItem href="#" glyph={<Avatar initials="CJ" style={{ width: 20, height: 20, borderRadius: 6, fontSize: 9 }} />}>CJay</NavItem>}
    >
      <NavGroup>
        <NavItem href="#" icon="search">Search</NavItem>
        <NavItem href="#" glyph="T" current count="12">Today</NavItem>
        <NavItem href="#" glyph="U" count="3">Upcoming</NavItem>
        <NavItem href="#" glyph="A">Archive</NavItem>
      </NavGroup>
      <NavGroup label="Lists">
        <NavItem href="#" hue="#2B6CB0" glyph="W">Work</NavItem>
        <NavItem href="#" hue="#C2457A" glyph="H">Home</NavItem>
        <NavItem href="#" hue="#2F8F83" glyph="E">Errands</NavItem>
      </NavGroup>
    </Sidebar>
  );
}

export const AppScreen: Story = {
  name: 'App shell',
  render: function Render() {
    const [filter, setFilter] = useState('All');
    return (
      <AppShell
        nav={<Nav />}
        aside={
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Tag color="#C2457A">Home</Tag>
              <IconButton icon="close" label="Close details" />
            </div>
            <h2 className="cn-display cn-h2">Book the dentist</h2>
            <p className="cn-soft" style={{ margin: 0 }}>Due today</p>
            <Tiles>
              <Tile accent label="Steps" value="2" />
              <Tile label="Notes" value="1" />
            </Tiles>
            <TextAreaField label="Notes" hint="Only you see this." defaultValue="Ask about a cleaning too." />
          </>
        }
      >
        <PageHeader
          title="Today"
          badge={<Badge>3 left</Badge>}
          actions={<><ProgressRing value={1} max={4} label="1 of 4 done" /><IconButton icon="sliders" label="View options" /><Button variant="primary" size="sm" icon="plus">Add</Button></>}
        />
        <Chips label="Filter tasks">
          {['All', 'Work', 'Home', 'Errands'].map((f) => <Chip key={f} pressed={filter === f} onPressedChange={() => setFilter(f)}>{f}</Chip>)}
        </Chips>
        <Notice tone="accent" icon="sparkle">Two tasks are overdue. Move them to today or reschedule.</Notice>
        <List label="Tasks">
          <Row lead={<Check label="Complete: Send the invoice" defaultChecked />} title="Send the invoice" meta="Work" trail={<Tag color="#2B6CB0">Work</Tag>} done />
          <Row lead={<Check label="Complete: Book the dentist" ring="#C2410C" />} title="Book the dentist" meta="Today" actions={<><IconButton icon="edit" label="Edit" /><IconButton icon="more" label="More actions" /></>} trail={<Tag color="#C2457A">Home</Tag>} />
          <Row lead={<Check label="Complete: Renew passport" />} title="Renew passport" meta="Errands" trail={<Tag color="#2F8F83">Errands</Tag>} />
        </List>
      </AppShell>
    );
  },
};

/** A short page on a phone: the collapsed sidebar sits on top, the work panel follows it straight away, and header actions wrap instead of running off the edge. */
export const AppScreenPhone: Story = {
  name: 'App shell, short page on a phone',
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  render: () => (
    <AppShell
      nav={
        <Sidebar collapsible>
          <NavGroup>
            <NavItem href="#" glyph="T" current>Today</NavItem>
            <NavItem href="#" glyph="U">Upcoming</NavItem>
          </NavGroup>
        </Sidebar>
      }
    >
      <PageHeader
        title="Today"
        actions={<><Button variant="quiet" icon="search">Search</Button><Button icon="sliders">View</Button><Button variant="primary" icon="plus">Add a task</Button></>}
      />
      <Notice tone="accent" icon="sparkle">Nothing due today.</Notice>
    </AppShell>
  ),
};

function Hero() {
  const { name } = useBrand();
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Mark size="lg" />
        <span className="cn-display" style={{ fontSize: 26, color: '#FFFFFF' }}>{name}</span>
      </div>
      <h1 className="cn-display" style={{ fontSize: 56, lineHeight: 1 }}>
        Placeholder<br />
        <span style={{ color: 'var(--cn-accent-on-dark)' }}>hero line.</span>
      </h1>
      <p style={{ color: '#AEB7BB', maxWidth: 400, fontSize: 16 }}>Placeholder hero copy. Each app writes its own.</p>
    </>
  );
}

export const SignIn: Story = {
  name: 'Sign in',
  render: () => (
    <SplitScreen hero={<Hero />}>
      <div>
        <h2 className="cn-display cn-h1">Welcome back</h2>
        <p className="cn-muted" style={{ margin: '6px 0 0' }}>Pick up where you left off.</p>
      </div>
      <div className="cn-signin">
        <TextField label="Email" type="email" autoComplete="email" placeholder="Your email address" />
        <Button variant="primary">Continue</Button>
        <Divider>or</Divider>
        <ProviderButton provider="google" />
        <ProviderButton provider="linkedin" />
      </div>
    </SplitScreen>
  ),
};

export const SignInBounced: Story = {
  name: 'Sign in, provider did not finish',
  render: () => (
    <SplitScreen hero={<Hero />}>
      <div>
        <h2 className="cn-display cn-h1">Sign in</h2>
      </div>
      <div className="cn-signin">
        <Notice tone="accent">LinkedIn didn't finish signing you in. Confirm your email to carry on.</Notice>
        <TextField label="Email" type="email" placeholder="Your email address" error="Enter an email address." />
        <Button variant="primary">Continue</Button>
        <Divider>or</Divider>
        <ProviderButton provider="google" />
        <ProviderButton provider="linkedin" />
      </div>
    </SplitScreen>
  ),
};

export const SignInRemembered: Story = {
  name: 'Sign-in screen',
  render: () => (
    <SignInScreen
      tagline="Everything in one calm place."
      remembered={{ name: 'Sam Rivera', masked: 's•••@example.com' }}
      ways="Email code or a passkey"
      onSignIn={() => {}}
      onForget={() => {}}
    />
  ),
};
