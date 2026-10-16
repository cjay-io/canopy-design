import type { Meta, StoryObj } from '@storybook/react-vite';
import { Check, IconButton, List, Panel, Row, Tag, Tile, Tiles } from '../src/index.js';

const meta = { title: 'Content/Lists and panels' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Rows: Story = {
  render: () => (
    <List label="Tasks">
      <Row lead={<Check label="Complete: Send the invoice" defaultChecked />} title="Send the invoice" meta={<><span>Mon</span><span>Work</span></>} trail={<Tag color="#2B6CB0">Work</Tag>} done />
      <Row
        lead={<Check label="Complete: Book the dentist" ring="#C2410C" />}
        title="Book the dentist"
        meta="Today"
        actions={<><IconButton icon="edit" label="Edit" /><IconButton icon="more" label="More actions" /></>}
        trail={<Tag color="#C2457A">Home</Tag>}
      />
      <Row lead={<Check label="Complete: Renew passport" />} title="Renew passport" meta="Next week" trail={<Tag color="#2F8F83">Errands</Tag>} />
    </List>
  ),
};

export const Panels: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 12, maxWidth: 520 }}>
      <Panel>A plain panel on the surface.</Panel>
      <Panel sunk>A sunk panel, for grouped fields.</Panel>
    </div>
  ),
};

export const StatTiles: Story = {
  render: () => (
    <div style={{ maxWidth: 320 }}>
      <Tiles>
        <Tile accent label="Open" value="8" />
        <Tile label="Done" value="11" />
      </Tiles>
    </div>
  ),
};
