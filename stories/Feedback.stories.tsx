import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button, Dialog, Divider, Notice, ProgressRing, TextAreaField } from '../src/index.js';

const meta = { title: 'Feedback/Notices, progress and dialogs' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Notices: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 10, maxWidth: 560 }}>
      <Notice>Your changes are saved.</Notice>
      <Notice tone="accent" icon="sparkle">Three items look like duplicates. Review them before you continue.</Notice>
      <Notice tone="danger">That did not save. Check your connection and try again.</Notice>
    </div>
  ),
};

export const Progress: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      <ProgressRing value={0} max={6} label="0 of 6 done" />
      <ProgressRing value={4} max={6} label="4 of 6 done" />
      <ProgressRing value={6} max={6} label="6 of 6 done" />
      <ProgressRing value={2} max={3} size={48} label="2 of 3 done" />
    </div>
  ),
};

export const Dividers: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 16, maxWidth: 360 }}>
      <Divider />
      <Divider>or use another way</Divider>
    </div>
  ),
};

export const DialogExample: Story = {
  name: 'Dialog',
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button variant="primary" onClick={() => setOpen(true)}>Open a dialog</Button>
        <Dialog
          open={open}
          onClose={() => setOpen(false)}
          title="Add a note"
          footer={<><Button variant="quiet" onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" onClick={() => setOpen(false)}>Save</Button></>}
        >
          <TextAreaField label="Note" placeholder="Write something" />
        </Dialog>
      </>
    );
  },
};
