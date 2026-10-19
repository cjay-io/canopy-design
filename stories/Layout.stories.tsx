import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button, Card, EmptyState, Grid, Inline, Panel, Section, Stack, Tag, TextField } from '../src/index.js';

const meta = { title: 'Layout/Stack, inline, grid and sections' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const Box = ({ children }: { children: string }) => <Panel sunk>{children}</Panel>;

export const StackAndInline: Story = {
  name: 'Stack and Inline',
  render: () => (
    <Stack gap={7} style={{ maxWidth: 560 }}>
      <Stack gap={3}>
        <Box>Stack, gap 3 (8px)</Box>
        <Box>Children in a column</Box>
        <Box>With an even gap</Box>
      </Stack>
      <Inline gap={3}>
        <Button variant="primary">Save</Button>
        <Button>Cancel</Button>
        <Tag>Draft</Tag>
      </Inline>
      <Inline justify="between">
        <strong>Inline with justify between</strong>
        <Button size="sm" variant="quiet">Edit</Button>
      </Inline>
    </Stack>
  ),
};

export const GridOfFields: Story = {
  name: 'Grid',
  render: () => (
    <Grid min={200} style={{ maxWidth: 720 }}>
      <TextField label="Name" defaultValue="Sam Rivera" />
      <TextField label="Email" type="email" defaultValue="sam@example.com" />
      <TextField label="Phone" type="tel" />
      <TextField label="City" />
    </Grid>
  ),
};

export const Sections: Story = {
  render: () => (
    <Stack gap={8} style={{ maxWidth: 640 }}>
      <Section title="Experience" count={3} description="Newest first. Drag or use the arrows to reorder." action={<Button size="sm" icon="plus">Add</Button>}>
        <Grid min={240}>
          <Card interactive>
            <strong>Lead designer</strong>
            <span className="cn-muted">2022 to now</span>
          </Card>
          <Card interactive>
            <strong>Designer</strong>
            <span className="cn-muted">2019 to 2022</span>
          </Card>
        </Grid>
      </Section>
      <Section title="Later this week" count={4} size="sm" level={3}>
        <p style={{ margin: 0 }} className="cn-soft">A small section heading, for groups inside a list.</p>
      </Section>
    </Stack>
  ),
};

export const Empty: Story = {
  name: 'Empty state',
  render: () => (
    <Panel style={{ maxWidth: 560 }}>
      <EmptyState icon="inbox" title="Nothing here yet" action={<Button variant="primary" icon="plus">Add the first one</Button>}>
        Items you add show up here. You can also import them from a file.
      </EmptyState>
    </Panel>
  ),
};
