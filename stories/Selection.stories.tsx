import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Badge, Check, Chip, Chips, Tag } from '../src/index.js';

const meta = { title: 'Controls/Chips, tags and checks' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const FilterChips: Story = {
  render: function Render() {
    const [filter, setFilter] = useState('All');
    return (
      <Chips label="Filter tasks">
        {['All', 'Today', 'Upcoming', 'Done'].map((f) => (
          <Chip key={f} pressed={filter === f} onPressedChange={() => setFilter(f)}>{f}</Chip>
        ))}
      </Chips>
    );
  },
};

const TAGS = { Blue: '#2B6CB0', Amber: '#B7791F', Violet: '#6B4FD8', Rose: '#C2457A', Teal: '#2F8F83', Orange: '#C2410C' };

export const Tags: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
      {Object.entries(TAGS).map(([name, color]) => <Tag key={name} color={color}>{name}</Tag>)}
      <Tag>No color</Tag>
      <Badge>Updated today</Badge>
    </div>
  ),
};

export const Badges: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
      <Badge>12 open</Badge>
      <Badge tone="neutral">Draft</Badge>
      <Badge tone="info">Syncing</Badge>
      <Badge tone="success">Synced</Badge>
      <Badge tone="warning">Expiring soon</Badge>
      <Badge tone="danger">Failed</Badge>
      <Badge tone="success" icon={false}>Verified</Badge>
    </div>
  ),
};

export const Checks: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      <Check label="Complete: unchecked" />
      <Check label="Complete: checked" defaultChecked />
      <Check label="Complete: orange ring" ring="#C2410C" />
      <Check label="Complete: disabled" disabled />
    </div>
  ),
};
