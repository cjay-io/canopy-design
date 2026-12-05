import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button, Canopy, Check, Chip, Chips, CountTile, HoldButton, Icon, LeadTile, PageHeader, Panel, Row, Stack, Steps, Tabs, Tag, TriSwitch, UndoCard, useBrand } from '../src/index.js';

/*
 * Canopy's signature pieces. Switch to the formal brand in the toolbar (its mark does not tilt) to see
 * every tilt straighten with it.
 */
const meta = { title: 'Character/Signature pieces' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** Press and hold to confirm. Letting go early cancels; Space and Enter hold it too. */
export const HoldToConfirm: Story = {
  name: 'Hold to confirm',
  render: function Render() {
    const [log, setLog] = useState('Nothing deleted yet.');
    return (
      <Stack gap={4} style={{ maxWidth: 520 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <HoldButton question="Delete this project?" onConfirm={() => setLog('Deleted the project.')}>
            Delete project
          </HoldButton>
          <HoldButton question="Remove this member?" icon="close" duration={800} onConfirm={() => setLog('Removed the member.')}>
            Remove member
          </HoldButton>
          <HoldButton size="sm" question="Delete this draft?" onConfirm={() => setLog('Deleted the draft.')}>
            Delete draft (32px)
          </HoldButton>
          <HoldButton question="Delete this project?" disabled onConfirm={() => {}}>
            Delete project
          </HoldButton>
        </div>
        <p className="cn-muted" role="status">{log}</p>
      </Stack>
    );
  },
};

/** The classic "Are you sure?" dialog, for one button (confirm="dialog") or everywhere (confirmStyle="dialog" on Canopy). */
export const DialogFallback: Story = {
  name: 'Hold to confirm: dialog fallback',
  render: function Render() {
    const brand = useBrand();
    const [log, setLog] = useState('Nothing deleted yet.');
    return (
      <Stack gap={4} style={{ maxWidth: 520 }}>
        <div>
          <HoldButton confirm="dialog" question="Delete this project?" detail="Its 14 files go to the bin for 30 days." onConfirm={() => setLog('Deleted the project.')}>
            Delete project
          </HoldButton>
        </div>
        <Canopy brand={brand} confirmStyle="dialog">
          <HoldButton question="Archive this board?" icon="inbox" onConfirm={() => setLog('Archived the board.')}>
            Archive board
          </HoldButton>
        </Canopy>
        <p className="cn-muted" role="status">{log}</p>
      </Stack>
    );
  },
};

/** A safety net after a confirmed action. The tile drains; pointing at the card or focusing it pauses the clock. */
export const UndoWithCountdown: Story = {
  name: 'Undo card',
  render: function Render() {
    const [card, setCard] = useState<number | null>(1);
    const [log, setLog] = useState('');
    return (
      <Stack gap={4} style={{ minHeight: 160 }}>
        <div>
          <Button onClick={() => { setLog(''); setCard((c) => (c ?? 0) + 1); }}>Archive 3 projects</Button>
        </div>
        <p className="cn-muted" role="status">{log}</p>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          {card ? (
            <UndoCard key={card} onUndo={() => { setCard(null); setLog('Brought the 3 projects back.'); }} onDone={() => { setCard(null); setLog('Archived for good.'); }}>
              Archived 3 projects
            </UndoCard>
          ) : null}
        </div>
      </Stack>
    );
  },
};

/** A switch with a real middle choice. It is a radio group: Tab lands on the chosen stop and the arrow keys move it. */
export const ThreeWaySwitch: Story = {
  name: 'Three-way switch',
  render: function Render() {
    const options = [
      { value: 'off', label: 'Off' },
      { value: 'weekly', label: 'Weekly' },
      { value: 'daily', label: 'Daily' },
    ] as const;
    const [digest, setDigest] = useState<(typeof options)[number]['value']>('weekly');
    const sync = [
      { value: 'never', label: 'Never' },
      { value: 'wifi', label: 'On Wi-Fi' },
      { value: 'always', label: 'Always' },
    ] as const;
    const [s, setS] = useState<(typeof sync)[number]['value']>('never');
    return (
      <Stack gap={4}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <span style={{ width: 120, fontWeight: 600 }}>Email digests</span>
          <TriSwitch label="Email digests" value={digest} options={options} onChange={setDigest} />
        </div>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <span style={{ width: 120, fontWeight: 600 }}>Sync photos</span>
          <TriSwitch label="Sync photos" value={s} options={sync} onChange={setS} showLabels={false} />
          <span className="cn-muted">{sync.find((o) => o.value === s)!.label}</span>
        </div>
      </Stack>
    );
  },
};

/**
 * One way to say selected: wherever a selected thing has a tile, the tile tilts with --cn-tilt
 * (current step number, selected tab count, current row tile, checked box, count tile).
 * Brief controls without a tile (chips) keep the ink pill. Brands with tilt: false straighten them all.
 */
export const Tilt: Story = {
  name: 'Tiles and tilt',
  render: function Render() {
    const [tab, setTab] = useState<'active' | 'review' | 'done'>('active');
    const [filter, setFilter] = useState<'all' | 'mine' | 'flagged'>('mine');
    return (
      <Stack gap={5} style={{ maxWidth: 560 }}>
        <PageHeader title="Projects" badge={<CountTile label="4 projects">4</CountTile>} />
        <Steps label="Release steps" current={1} steps={['Check tokens', 'Review stories', 'Publish']} />
        <Tabs
          label="Project status"
          value={tab}
          onChange={setTab}
          tabs={[
            {
              value: 'active',
              label: 'Active',
              count: 4,
              content: (
                <Stack gap={4}>
                  <Chips label="Filter projects">
                    {([
                      ['all', 'All'],
                      ['mine', 'Mine'],
                      ['flagged', 'Flagged'],
                    ] as const).map(([key, label]) => (
                      <Chip key={key} pressed={filter === key} onPressedChange={() => setFilter(key)}>
                        {label}
                      </Chip>
                    ))}
                  </Chips>
                  <Panel>
                    <Row lead={<LeadTile>WS</LeadTile>} title="Website refresh" meta={<Tag>Design</Tag>} aria-current="true" />
                    <Row lead={<LeadTile color="#2B6CB0">Q4</LeadTile>} title="Quarterly plan" meta="Due in 3 weeks" />
                    <Row lead={<LeadTile color="#9B2C2C"><Icon name="star" size={15} /></LeadTile>} title="Launch checklist" meta="12 items" />
                    <Row lead={<Check label="Done: Book venue" defaultChecked />} title="Book venue" />
                  </Panel>
                </Stack>
              ),
            },
            {
              value: 'review',
              label: 'In review',
              count: 2,
              content: <p className="cn-muted" style={{ margin: 0 }}>Two projects waiting for review.</p>,
            },
            {
              value: 'done',
              label: 'Done',
              content: <p className="cn-muted" style={{ margin: 0 }}>Finished projects stay archived here.</p>,
            },
          ]}
        />
      </Stack>
    );
  },
};
