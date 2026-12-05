import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button, Check, CheckboxField, Chip, Chips, CopyField, FileButton, IconButton, RadioGroup, SaveStatus, SearchField, Segmented, Select, SelectField, Stack, Switch, Tabs, type SaveState } from '../src/index.js';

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
      <Stack gap={6} style={{ maxWidth: 360 }}>
        <Segmented label="Layout" value={view} onChange={setView} options={[{ value: 'list', label: 'List' }, { value: 'board', label: 'Board' }, { value: 'calendar', label: 'Calendar' }]} />
        <Select aria-label="Sort by" defaultValue="due">
          <option value="due">Sort by due date</option>
          <option value="name">Sort by name</option>
        </Select>
        <SelectField label="Time zone" hint="Used for reminders." defaultValue="utc">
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
    return <SearchField label="Search everything" value={q} onChange={(e) => setQ(e.target.value)} onClear={() => setQ('')} style={{ maxWidth: 420 }} />;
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
        <style>{`.story-hit .cn-btn-sm::after, .story-hit .cn-icon-btn::after, .story-hit .cn-chip::after, .story-hit .cn-seg > button::after { outline: 1px dashed color-mix(in srgb, var(--cn-accent) 70%, transparent); }
.story-hit .cn-check input, .story-hit .cn-switch input, .story-hit .cn-tab, .story-hit .cn-nav-item { outline: 1px dashed color-mix(in srgb, var(--cn-accent) 70%, transparent); outline-offset: 0; }`}</style>
        <Switch label="Show hit areas" checked={show} onChange={(e) => setShow(e.currentTarget.checked)} />
        <p style={{ margin: 0, fontSize: 13 }}>Under 720px, or on any touch screen, each compact control can be tapped anywhere in a 44 x 44px box while it keeps its size on screen.</p>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <Button size="sm">Small button</Button>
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
