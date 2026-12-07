import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import {
  AccountMenu, BottomSheet, Button, Canopy, CommandMenu, NavCallout, Drawer, Icon, IconButton, Kbd, Menu, NavGroup, NavItem, NavList, NavSearch, AppShell, PageHeader, Sidebar, TopBar, TopBarItem, TopBarLabel, Stack, StickyActionBar, SyncAvatar, TabBar, TabBarItem, Tabs,
  TextField, Switch, useBrand,
} from '../src/index.js';

const meta = { title: 'Navigation/Menus, tabs, drawers and commands' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const noop = () => {};

export const Menus: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', minHeight: 220 }}>
      <Menu
        label="Sort"
        icon="sliders"
        items={[
          { id: 'due', label: 'Due date', onSelect: noop },
          { id: 'name', label: 'Name', onSelect: noop },
          { id: 'added', label: 'Date added', onSelect: noop },
        ]}
      />
      <Menu
        label="More actions"
        iconOnly
        items={[
          { id: 'rename', label: 'Rename', icon: <Icon name="edit" />, onSelect: noop },
          { id: 'copy', label: 'Duplicate', icon: <Icon name="copy" />, hint: '⌘D', onSelect: noop },
          { id: 'delete', label: 'Delete', icon: <Icon name="trash" />, divider: true, onSelect: noop },
        ]}
      />
    </div>
  ),
};

export const TabsExample: Story = {
  name: 'Tabs',
  render: function Render() {
    const [tab, setTab] = useState<'general' | 'account' | 'data'>('general');
    return (
      <div style={{ maxWidth: 560 }}>
        <Tabs
          label="Settings"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'general', label: 'General', count: 2, content: <Stack><Switch label="Start the week on Monday" defaultChecked /><Switch label="Compact rows" /></Stack> },
            { value: 'account', label: 'Account', content: <TextField label="Display name" defaultValue="Sam" /> },
            { value: 'data', label: 'Your data', count: 3, content: <p style={{ margin: 0 }}>Three backups from this week.</p> },
          ]}
        />
      </div>
    );
  },
};

/** More tabs than fit: the list scrolls sideways and keeps the chosen tab in sight, even when the page opens on a late one. */
export const TabsNarrow: Story = {
  name: 'Tabs, more than fit',
  render: function Render() {
    const names = ['General', 'Billing', 'Members', 'Groups', 'Templates', 'Email', 'Privacy', 'Tokens'];
    const [tab, setTab] = useState('Templates');
    return (
      <div style={{ maxWidth: 340 }}>
        <Tabs label="Settings" value={tab} onChange={setTab} tabs={names.map((n) => ({ value: n, label: n, content: <p style={{ margin: 0 }}>{n} settings.</p> }))} />
      </div>
    );
  },
};

function SideNav() {
  return (
    <Sidebar brandHref="#" top={<NavSearch href="#" />}>
      <NavGroup>
        <NavItem href="#" icon="inbox" current count={4}>Inbox</NavItem>
        <NavItem href="#" icon="calendar">Upcoming</NavItem>
      </NavGroup>
      <NavGroup label="Lists" action={<IconButton icon="plus" label="Add a list" />}>
        <NavList>
          <li><NavItem href="#" hue="#2B6CB0" glyph="W">Work</NavItem></li>
          <li><NavItem href="#" hue="#C2457A" glyph="H">Home</NavItem></li>
        </NavList>
      </NavGroup>
    </Sidebar>
  );
}

// The brand's optional stage label, drawn after the name. The toolbar's brand is kept; only the label is added.
function WithLabel({ children }: { children: React.ReactNode }) {
  const brand = useBrand();
  return <Canopy brand={{ ...brand, label: 'Early access' }}>{children}</Canopy>;
}
export const SidebarWithBrandLabel: Story = {
  render: () => (
    <div style={{ width: 260, height: 420, display: 'flex' }}>
      <WithLabel>
        <SideNav />
      </WithLabel>
    </div>
  ),
};

export const SyncStates: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'center' }}>
      <figure style={{ margin: 0, display: 'grid', justifyItems: 'center', gap: 8 }}>
        <SyncAvatar name="Ada Lovelace" size={40} />
        <figcaption style={{ fontSize: 12 }}><code>omitted</code></figcaption>
      </figure>
      {(['synced', 'syncing', 'offline', 'signin'] as const).map((sync) => (
        <figure key={sync} style={{ margin: 0, display: 'grid', justifyItems: 'center', gap: 8 }}>
          <SyncAvatar name="Ada Lovelace" sync={sync} size={40} />
          <figcaption style={{ fontSize: 12 }}><code>{sync}</code></figcaption>
        </figure>
      ))}
    </div>
  ),
};

export const AccountWithoutSync: Story = {
  name: 'Account menu without sync',
  parameters: { page: true },
  render: () => (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', minHeight: 420, padding: 10 }}>
      <Sidebar
        brandHref="#"
        label="Account with detail"
        footer={
          <AccountMenu
            name="Sam Rivera"
            detail="Owner"
            items={[
              { id: 'settings', label: 'Settings', icon: <Icon name="settings" />, onSelect: noop },
              { id: 'out', label: 'Sign out', icon: <Icon name="signOut" />, divider: true, onSelect: noop },
            ]}
          />
        }
      >
        <NavGroup>
          <NavItem href="#" icon="inbox" current>Projects</NavItem>
          <NavItem href="#" icon="user">Members</NavItem>
        </NavGroup>
      </Sidebar>
      <Sidebar
        brandHref="#"
        label="Account name only"
        footer={
          <AccountMenu
            name="Sam Rivera"
            items={[{ id: 'out', label: 'Sign out', icon: <Icon name="signOut" />, onSelect: noop }]}
          />
        }
      >
        <NavGroup>
          <NavItem href="#" icon="inbox" current>Name only</NavItem>
        </NavGroup>
      </Sidebar>
    </div>
  ),
};

export const Drawers: Story = {
  render: function Render() {
    const [side, setSide] = useState<'nav' | 'details' | null>(null);
    return (
      <div style={{ display: 'flex', gap: 8 }}>
        <Button icon="menu" onClick={() => setSide('nav')}>Open the sidebar drawer</Button>
        <Button onClick={() => setSide('details')}>Open a details drawer</Button>
        <Drawer open={side === 'nav'} onClose={() => setSide(null)} title="Navigation" hideTitle tone="dark">
          <SideNav />
        </Drawer>
        <Drawer open={side === 'details'} onClose={() => setSide(null)} title="Details" side="right">
          <TextField label="Title" defaultValue="Send the invoice" />
          <Button variant="primary" onClick={() => setSide(null)}>Done</Button>
        </Drawer>
      </div>
    );
  },
};

export const BottomSheets: Story = {
  name: 'Bottom sheets',
  parameters: { viewport: { defaultViewport: 'mobile1' } },
  render: function Render() {
    const [which, setWhich] = useState<'short' | 'long' | 'bare' | null>(null);
    const close = () => setWhich(null);
    return (
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Button onClick={() => setWhich('short')}>Open a sheet with a footer</Button>
        <Button onClick={() => setWhich('long')}>Open a long sheet</Button>
        <Button onClick={() => setWhich('bare')}>Open a sheet with a hidden title</Button>
        <BottomSheet
          open={which === 'short'}
          onClose={close}
          title="Add a task"
          footer={
            <>
              <Button onClick={close}>Cancel</Button>
              <Button variant="primary" onClick={close}>Add task</Button>
            </>
          }
        >
          <TextField label="Task" placeholder="Send the invoice" />
        </BottomSheet>
        <BottomSheet open={which === 'long'} onClose={close} title="Pick a list" footer={<Button variant="primary" onClick={close}>Move</Button>}>
          <Stack gap={2}>
            {['Inbox', 'This week', 'Errands', 'Home', 'Work', 'Reading', 'Someday', 'Gifts', 'Travel', 'Garden', 'Car', 'Taxes'].map((name) => (
              <Switch key={name} label={name} />
            ))}
          </Stack>
        </BottomSheet>
        <BottomSheet open={which === 'bare'} onClose={close} title="Share" hideTitle>
          <p style={{ margin: 0 }}>A sheet can hide its title when the content says what it is. The title still names it for screen readers.</p>
          <Button variant="primary" onClick={close}>Copy the link</Button>
        </BottomSheet>
      </div>
    );
  },
};

export const ActionBar: Story = {
  name: 'Sticky action bar',
  parameters: {
    page: true,
    viewport: { defaultViewport: 'mobile1' },
    docs: { description: { story: "A page's main actions. Below 720px and on touch screens its buttons are drawn 44px tall." } },
  },
  render: function Render() {
    const [tabs, setTabs] = useState(false);
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: tabs ? 96 : 0 }}>
        <Switch label="Show the tab bar" checked={tabs} onChange={(e) => setTabs(e.currentTarget.checked)} />
        {Array.from({ length: 14 }, (_, i) => (
          <p key={i} style={{ margin: 0 }}>Line {i + 1} of a long document. The bar stays at the bottom while this scrolls.</p>
        ))}
        <StickyActionBar label="Send this document">
          <Button icon="link">Share link</Button>
          <Button variant="primary" icon="download">Download</Button>
        </StickyActionBar>
        {tabs ? (
          <TabBar>
            <TabBarItem href="#" icon="inbox" current>Inbox</TabBarItem>
            <TabBarItem href="#" icon="calendar">Upcoming</TabBarItem>
            <TabBarItem href="#" icon="menu">More</TabBarItem>
          </TabBar>
        ) : null}
      </div>
    );
  },
};

export const Commands: Story = {
  name: 'Command menu',
  render: function Render() {
    const [open, setOpen] = useState(false);
    const [last, setLast] = useState('nothing yet');
    const pick = (what: string) => () => setLast(what);
    return (
      <Stack align="start">
        <Button onClick={() => setOpen(true)}>
          Open commands <Kbd>⌘</Kbd><Kbd>K</Kbd>
        </Button>
        <span className="cn-muted">Last picked: {last}</span>
        <CommandMenu
          open={open}
          onClose={() => setOpen(false)}
          groups={[
            {
              id: 'actions',
              label: 'Actions',
              commands: [
                { id: 'new', label: 'New item', icon: 'plus', keys: ['N'], onSelect: pick('New item') },
                { id: 'search', label: 'Search', icon: 'search', keys: ['/'], onSelect: pick('Search') },
                { id: 'settings', label: 'Open settings', icon: 'settings', keywords: 'preferences', onSelect: pick('Open settings') },
              ],
            },
            {
              id: 'places',
              label: 'Go to',
              commands: [
                { id: 'inbox', label: 'Inbox', icon: 'inbox', hint: '4 open', onSelect: pick('Inbox') },
                { id: 'work', label: 'Work', icon: 'file', hint: 'List', onSelect: pick('Work') },
              ],
            },
          ]}
        />
      </Stack>
    );
  },
};

export const SidebarPieces: Story = {
  name: 'Sidebar with search and account',
  parameters: { page: true },
  render: () => (
    <div style={{ display: 'flex', minHeight: 520, padding: 10 }}>
      <Sidebar
        brandHref="#"
        top={<><NavSearch href="#" /><IconButton icon="plus" label="Add" variant="primary" /></>}
        footer={
          <AccountMenu
            name="Sam Rivera"
            sync="synced"
            items={[
              { id: 'settings', label: 'Settings', icon: <Icon name="settings" />, onSelect: noop },
              { id: 'out', label: 'Sign out', icon: <Icon name="signOut" />, divider: true, onSelect: noop },
            ]}
          />
        }
      >
        <NavGroup>
          <NavItem href="#" icon="inbox" current count={4}>Inbox</NavItem>
          <NavItem href="#" icon="calendar" count={2}>Upcoming</NavItem>
        </NavGroup>
      </Sidebar>
    </div>
  ),
};

export const CollapsibleWithCallout: Story = {
  name: 'Sidebar that collapses on phones, with a callout',
  parameters: { page: true },
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', minHeight: 520, padding: 10 }}>
      <Sidebar
        brandHref="#"
        collapsible
        footer={
          <>
            <NavCallout title="Free trial" action={<Button variant="primary" size="sm" block>Upgrade</Button>}>
              Every feature until November 1
            </NavCallout>
            <AccountMenu
              name="Sam Rivera"
              detail="Free trial"
              sync="synced"
              items={[{ id: 'out', label: 'Sign out', icon: <Icon name="signOut" />, onSelect: noop }]}
            />
          </>
        }
      >
        <NavGroup label="Work">
          <NavItem href="#" icon="file" current>Documents</NavItem>
          <NavItem href="#" icon="comment" count="Pro">Assistant</NavItem>
        </NavGroup>
        <NavGroup label="Share">
          <NavItem href="#" icon="download">Exports</NavItem>
        </NavGroup>
      </Sidebar>
    </div>
  ),
};

export const PhoneMenu: Story = {
  name: 'Sidebar menu on a phone',
  parameters: { page: true, viewport: { defaultViewport: 'mobile1' } },
  render: () => (
    <div style={{ display: 'grid', gap: 6, padding: 6 }}>
      <Sidebar brandHref="#" collapsible>
        <NavGroup label="Work">
          <NavItem href="#" icon="file" current>Documents</NavItem>
          <NavItem href="#" icon="comment">Assistant</NavItem>
          <NavItem href="#" icon="download">Exports</NavItem>
        </NavGroup>
      </Sidebar>
      <main style={{ background: 'var(--cn-surface)', borderRadius: 'var(--cn-radius-shell)', padding: 16 }}>
        <h1 className="cn-display cn-h1" style={{ marginTop: 0 }}>Documents</h1>
        <p>Open the menu: it floats over this page instead of pushing it down. Escape, a tap here or choosing an item closes it.</p>
      </main>
    </div>
  ),
};

export const PhoneTabBar: Story = {
  name: 'Tab bar',
  parameters: { page: true, viewport: { defaultViewport: 'mobile1' } },
  render: () => (
    <div style={{ minHeight: 320 }}>
      <TabBar>
        <TabBarItem href="#" icon="inbox" current>Inbox</TabBarItem>
        <TabBarItem href="#" icon="calendar">Upcoming</TabBarItem>
        <TabBarItem href="#" icon="search">Search</TabBarItem>
        <TabBarItem href="#" icon="menu">More</TabBarItem>
      </TabBar>
    </div>
  ),
};

function Bar({ items = ['Overview', 'Projects', 'Reports', 'Settings'], actions = true, current = 0 }: { items?: string[]; actions?: boolean; current?: number }) {
  return (
    <TopBar
      homeHref="#"
      label="Main"
      actions={
        actions ? (
          <>
            <a className="cn-btn" href="#">Status</a>
            <Button><TopBarLabel long="Ask the helper" short="Helper" /></Button>
            <AccountMenu variant="bar" name="Ada Lovelace" sync="synced" items={[{ id: 'out', label: 'Sign out', onSelect: noop }]} />
          </>
        ) : undefined
      }
    >
      {items.map((n, i) => (
        <TopBarItem key={n} href="#" current={i === current}>{n}</TopBarItem>
      ))}
    </TopBar>
  );
}

/** Wide: the name shows. Four items, a status link, a helper button and the account button. */
export const TopBarWide: Story = {
  name: 'Top bar, wide',
  parameters: { page: true },
  render: () => (
    <AppShell top={<Bar />}>
      <PageHeader title="Overview" />
    </AppShell>
  ),
};

/** Between 720px and 1100px the name hides (the home link keeps its name) and labels shorten. */
export const TopBarCompact: Story = {
  name: 'Top bar, compact (tablet)',
  parameters: { page: true, viewport: { defaultViewport: 'tablet' } },
  render: () => (
    <AppShell top={<Bar />}>
      <PageHeader title="Overview" />
    </AppShell>
  ),
};

/** Without actions, with a brand label. */
export const TopBarNoActions: Story = {
  name: 'Top bar, no actions',
  parameters: { page: true },
  render: () => (
    <AppShell top={<Bar actions={false} />}>
      <PageHeader title="Overview" />
    </AppShell>
  ),
};

/** A long list never wraps: the nav scrolls sideways and the actions stay in place. */
export const TopBarLongList: Story = {
  name: 'Top bar, long list of items',
  parameters: { page: true, viewport: { defaultViewport: 'tablet' } },
  render: () => (
    <AppShell top={<Bar items={['Overview', 'Projects', 'Reports', 'Calendar', 'Messages', 'Files', 'Billing', 'Members', 'Settings']} />}>
      <PageHeader title="Overview" />
    </AppShell>
  ),
};
