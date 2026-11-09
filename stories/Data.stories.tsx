import type { Meta, StoryObj } from '@storybook/react-vite';
import { BarChart, Meter, Panel, Stack, Stat, Steps, Table, Tiles } from '../src/index.js';

const meta = { title: 'Content/Stats, charts, steps and tables' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Stats: Story = {
  render: () => (
    <div style={{ maxWidth: 640 }}>
      <Tiles>
        <Stat label="Done this week" value={23} detail="Up 5 on last week" accent />
        <Stat label="Open" value={41} />
        <Stat label="Overdue" value={3} detail="Oldest is 4 days" />
      </Tiles>
    </div>
  ),
};

export const Meters: Story = {
  render: () => (
    <Stack gap={6} style={{ maxWidth: 420 }}>
      <Meter label="Weekly goal" value={18} max={25} showLabel />
      <Meter label="Storage used" value={1.2} max={5} showLabel valueText="1.2 of 5 GB" />
      <Meter label="Profile filled in" value={4} max={4} />
    </Stack>
  ),
};

export const Bars: Story = {
  name: 'Bar chart',
  render: () => (
    <Panel sunk style={{ maxWidth: 520 }}>
      <BarChart
        label="Items done per day"
        format={(v) => `${v} done`}
        data={[
          { label: 'Monday', short: 'M', value: 4 },
          { label: 'Tuesday', short: 'T', value: 7 },
          { label: 'Wednesday', short: 'W', value: 2 },
          { label: 'Thursday', short: 'T', value: 9 },
          { label: 'Friday', short: 'F', value: 5 },
          { label: 'Saturday', short: 'S', value: 0 },
          { label: 'Sunday', short: 'S', value: 1 },
        ]}
      />
    </Panel>
  ),
};

export const StepBar: Story = {
  name: 'Steps',
  render: () => <Steps label="Weekly review" current={2} steps={['Clear the inbox', 'Look back', 'Plan the week', 'Finish']} />,
};

export const Tables: Story = {
  render: () => (
    <Table style={{ maxWidth: 560 }}>
      <caption>Time by list</caption>
      <thead>
        <tr><th scope="col">List</th><th scope="col" data-numeric>Items</th><th scope="col" data-numeric>Hours</th></tr>
      </thead>
      <tbody>
        <tr><td>Work</td><td data-numeric>18</td><td data-numeric>12.5</td></tr>
        <tr><td>Home</td><td data-numeric>7</td><td data-numeric>3.0</td></tr>
        <tr><td>Errands</td><td data-numeric>4</td><td data-numeric>1.5</td></tr>
      </tbody>
    </Table>
  ),
};
