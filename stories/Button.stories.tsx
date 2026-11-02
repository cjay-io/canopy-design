import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button, IconButton, ProviderButton, iconNames } from '../src/index.js';

const meta = {
  title: 'Controls/Button',
  component: Button,
  args: { children: 'Add task', variant: 'secondary' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'dark', 'quiet', 'danger'] },
    size: { control: 'inline-radio', options: ['md', 'sm'] },
    icon: { control: 'select', options: [undefined, ...iconNames] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
      <Button variant="primary" icon="plus">Primary</Button>
      <Button icon="upload">Secondary</Button>
      <Button variant="dark">Dark</Button>
      <Button variant="quiet">Quiet</Button>
      <Button variant="danger" icon="trash">Danger</Button>
      <Button disabled>Disabled</Button>
    </div>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <Button variant="primary">Medium</Button>
      <Button variant="primary" size="sm">Small</Button>
    </div>
  ),
};

export const Block: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 8, maxWidth: 360 }}>
      <Button variant="primary">Continue with Google</Button>
      <Button block icon="mail">Email me a sign-in link</Button>
      <Button block icon="key">Use a passkey</Button>
    </div>
  ),
};

export const IconButtons: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 6 }}>
      <IconButton icon="edit" label="Edit" />
      <IconButton icon="more" label="More actions" />
      <IconButton icon="sliders" label="View options" />
      <IconButton icon="close" label="Close" />
    </div>
  ),
};

export const ProviderButtons: Story = {
  name: 'Provider buttons',
  render: () => (
    <div style={{ display: 'grid', gap: 12, width: 360 }}>
      <ProviderButton provider="google" />
      <ProviderButton provider="linkedin" />
      <ProviderButton provider="google">Sign up with Google</ProviderButton>
      <ProviderButton provider="linkedin" disabled>Continue with LinkedIn</ProviderButton>
    </div>
  ),
};
