import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button, Check, CheckboxField, Chip, Chips, CopyField, FileButton, HoldButton, IconButton, Inline, RadioGroup, SaveStatus, SearchField, Segmented, Select, SelectField, Stack, Switch, Tabs, TextField, type ControlSize, type SaveState } from '../src/index.js';

const meta = { title: 'Controls/Switches, radios and more fields' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Toggles: Story = {
  name: 'Switch and checkbox field',
  render: () => (
    <Stack gap={6} style={{ maxWidth: 420 }}>
      <Switch label="Start the week on Monday" hint="Changes every calendar and report." defaultChecked />
      <Switch label="Compact rows" />
      <Switch label="Sync is paused" disabled />
      <CheckboxField label="Email me a weekly summary" hint="Sent on Sunday evening." defaultChecked />
      <CheckboxField label="Include finished items" />
      <CheckboxField label="Locked choice" disabled />
    </Stack>
  ),
};

export const Radios: Story = {
  render: function Render() {
    const [size, setSize] = useState<'a4' | 'letter'>('a4');
    const [when, setWhen] = useState<'now' | 'later' | 'never'>('now');
    return (
      <Stack gap={7} style={{ maxWidth: 420 }}>
        <RadioGroup label="Paper size" value={size} onChange={setSize} direction="row" options={[{ value: 'a4', label: 'A4' }, { value: 'letter', label: 'US Letter' }]} />
        <RadioGroup
          label="When to remind you"
          value={when}
          onChange={setWhen}
          options={[
            { value: 'now', label: 'At the time', hint: 'A notification when it is due.' },
            { value: 'later', label: 'An hour before' },
            { value: 'never', label: 'Never', disabled: true },
          ]}
        />
      </Stack>
    );
  },
};

export const SegmentedAndSelect: Story = {
  name: 'Segmented and select',
  render: function Render() {
    const [view, setView] = useState<'list' | 'board' | 'calendar'>('list');
    return (
      <Stack gap={6} style={{ maxWidth: 420 }}>
        <Segmented label="Layout" value={view} onChange={setView} options={[{ value: 'list', label: 'List' }, { value: 'board', label: 'Board' }, { value: 'calendar', label: 'Calendar' }]} />
        <Segmented label="Compact layout" size="sm" value={view} onChange={setView} options={[{ value: 'list', label: 'List' }, { value: 'board', label: 'Board' }, { value: 'calendar', label: 'Calendar' }]} />
        <Inline>
          <Select aria-label="Sort by" defaultValue="due">
            <option value="due">Sort by due date</option>
            <option value="name">Sort by name</option>
          </Select>
          <Select aria-label="Compact sort by" size="sm" defaultValue="due">
            <option value="due">Compact (32px)</option>
            <option value="name">Sort by name</option>
          </Select>
        </Inline>
        <SelectField label="Time zone" hint="Used for reminders." defaultValue="utc">
          <option value="utc">UTC</option>
          <option value="local">This device</option>
        </SelectField>
        <SelectField label="Compact time zone" size="sm" defaultValue="utc">
          <option value="utc">UTC</option>
          <option value="local">This device</option>
        </SelectField>
        <SelectField label="Locked time zone" disabled defaultValue="utc">
          <option value="utc">UTC</option>
        </SelectField>
      </Stack>
    );
  },
};

export const Search: Story = {
  render: function Render() {
    const [q, setQ] = useState('invoice');
    return (
      <Stack gap={4} style={{ maxWidth: 420 }}>
        <SearchField label="Search everything" value={q} onChange={(e) => setQ(e.target.value)} onClear={() => setQ('')} />
        <SearchField label="Search compact" size="sm" value={q} onChange={(e) => setQ(e.target.value)} onClear={() => setQ('')} />
      </Stack>
    );
  },
};

/** Button, text field, select, search, hold button and segmented share the two token heights (40px default, 32px compact). */
export const ControlHeights: Story = {
  name: 'Control heights (mixed row)',
  render: function Render() {
    const [q, setQ] = useState('plan');
    const [view, setView] = useState<'list' | 'board'>('list');
    const [log, setLog] = useState('');
    const rows: readonly { size: ControlSize; heading: string }[] = [
      { size: 'md', heading: 'Default (40px, --cn-control-h)' },
      { size: 'sm', heading: 'Compact (32px, --cn-control-h-sm)' },
    ];
    return (
      <Stack gap={7}>
        {rows.map(({ size, heading }) => (
          <Stack key={size} gap={4}>
            <h3 className="cn-h3" style={{ margin: 0 }}>{heading}</h3>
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
              <Select aria-label={`Sort by (${size})`} size={size} defaultValue="due">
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
              <HoldButton size={size} question="Delete selected items?" onConfirm={() => setLog(`Deleted (${size}).`)}>Delete</HoldButton>
            </Inline>
          </Stack>
        ))}
        {log ? <p className="cn-small cn-muted" role="status" style={{ margin: 0 }}>{log}</p> : null}
      </Stack>
    );
  },
};

export const FilesAndCopy: Story = {
  name: 'File button and copy field',
  render: function Render() {
    const [picked, setPicked] = useState<string>('');
    return (
      <Stack gap={6} style={{ maxWidth: 480 }}>
        <Stack gap={2} align="start">
          <FileButton accept=".pdf,.docx" onFiles={(f) => setPicked(f.map((x) => x.name).join(', '))}>Upload a file</FileButton>
          <span className="cn-muted">{picked || 'No file picked yet.'}</span>
        </Stack>
        <CopyField label="Invite link" value="https://example.com/join/8f2k1q" hint="Anyone with the link can ask to join." />
        <CopyField label="API token" value="tok_3c9a51e0b7d24f6e" code hint="Shown once. Store it somewhere safe." />
      </Stack>
    );
  },
};

export const Saving: Story = {
  name: 'Save status',
  render: () => (
    <Stack gap={3}>
      {(['idle', 'saving', 'saved', 'error'] as SaveState[]).map((s) => (
        <span key={s} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <code style={{ width: 60 }}>{s}</code>
          <SaveStatus state={s} />
        </span>
      ))}
    </Stack>
  ),
};

export const TouchTargets: Story = {
  name: 'Touch targets on a phone',
  parameters: { viewport: { defaultViewport: 'mobile1' } },
  render: function Render() {
    const [show, setShow] = useState(true);
    const [view, setView] = useState<'list' | 'board'>('list');
    const [tab, setTab] = useState<'open' | 'done'>('open');
    const [chip, setChip] = useState('All');
    return (
      <Stack gap={6} className={show ? 'story-hit' : undefined} style={{ maxWidth: 360 }}>
        {/* Story only: outlines each control's 44px hit area. */}
        <style>{`.story-hit .cn-btn::after, .story-hit .cn-btn-sm::after, .story-hit .cn-hold::after, .story-hit .cn-icon-btn::after, .story-hit .cn-chip::after, .story-hit .cn-seg > button::after { outline: 1px dashed color-mix(in srgb, var(--cn-accent) 70%, transparent); }
.story-hit .cn-check input, .story-hit .cn-switch input, .story-hit .cn-tab, .story-hit .cn-nav-item { outline: 1px dashed color-mix(in srgb, var(--cn-accent) 70%, transparent); outline-offset: 0; }`}</style>
        <Switch label="Show hit areas" checked={show} onChange={(e) => setShow(e.currentTarget.checked)} />
        <p style={{ margin: 0, fontSize: 13 }}>Under 720px, or on any touch screen, every 40px and 32px control can be tapped anywhere in a 44 x 44px box while it keeps its visual height.</p>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <Button>Button</Button>
          <Button size="sm">Small button</Button>
          <HoldButton size="sm" question="Delete item?" onConfirm={() => {}}>Delete</HoldButton>
          <IconButton icon="edit" label="Edit" />
          <IconButton icon="more" label="More actions" />
          <Check label="Done" defaultChecked />
        </div>
        <Chips label="Filter">
          {['All', 'Open', 'Done'].map((f) => <Chip key={f} pressed={chip === f} onPressedChange={() => setChip(f)}>{f}</Chip>)}
        </Chips>
        <Segmented label="Layout" value={view} onChange={setView} options={[{ value: 'list', label: 'List' }, { value: 'board', label: 'Board' }]} />
        <CheckboxField label="Email me a weekly summary" />
        <Tabs label="Tasks" value={tab} onChange={setTab} tabs={[{ value: 'open', label: 'Open', content: null }, { value: 'done', label: 'Done', content: null }]} />
      </Stack>
    );
  },
};
