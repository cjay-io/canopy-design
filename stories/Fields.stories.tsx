import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { ColorField, TextAreaField, TextField, isHex, type ControlSize } from '../src/index.js';

const meta = {
  title: 'Controls/Text fields',
  component: TextField,
  args: { label: 'Title', hint: 'Shown at the top of the page', placeholder: '', size: 'md' as ControlSize },
  argTypes: { size: { control: 'inline-radio', options: ['md', 'sm'] } },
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
      <TextField label="Read-only" readOnly defaultValue="Shown, not editable" />
      <TextField label="Locked" disabled defaultValue="Can't change this" />
      <TextField label="Compact (32px)" size="sm" defaultValue="Fits compact toolbars" />
      <TextAreaField label="Notes" hint="Only you see this." defaultValue="A longer note goes here." />
    </div>
  ),
};

function ColorPicker({ initial, hint, disabled, size }: { initial: string; hint?: string; disabled?: boolean; size?: ControlSize }) {
  const [hex, setHex] = useState(initial);
  return <ColorField label={size === 'sm' ? 'Compact color (32px)' : 'Your own color'} hint={hint} size={size} value={hex} onChange={setHex} disabled={disabled} error={isHex(hex) ? undefined : 'Use six hex digits, such as #1F64B5.'} />;
}

/** A swatch and a hex box that stay in step. Type a code, or pick one from the swatch. */
export const Color: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', maxWidth: 720 }}>
      <ColorPicker initial="#4E7D1E" hint="Pick from the swatch or type a hex code." />
      <ColorPicker initial="#1A7F53" size="sm" />
      <ColorPicker initial="#1F6" />
      <ColorPicker initial="#6B4FD8" disabled />
    </div>
  ),
};
