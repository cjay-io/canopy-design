import type { Meta, StoryObj } from '@storybook/react-vite';
import { TextAreaField, TextField } from '../src/index.js';

const meta = {
  title: 'Controls/Text fields',
  component: TextField,
  args: { label: 'Title', hint: 'Shown at the top of the page', placeholder: '' },
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = { decorators: [(S) => <div style={{ maxWidth: 360 }}><S /></div>] };

export const States: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', maxWidth: 720 }}>
      <TextField label="Name" hint="As it should appear" />
      <TextField label="Email" type="email" defaultValue="someone@example.com" />
      <TextField label="Company" error="Add a company name" />
      <TextField label="Locked" disabled defaultValue="Can't change this" />
      <TextAreaField label="Notes" hint="Only you see this." defaultValue="A longer note goes here." />
    </div>
  ),
};
