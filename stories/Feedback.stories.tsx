import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button, ConfirmDialog, Dialog, Divider, IconButton, Notice, ProgressRing, Skeleton, Spinner, Stack, TextAreaField, Toast, ToastRegion } from '../src/index.js';

const meta = { title: 'Feedback/Notices, progress and dialogs' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Notices: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 10, maxWidth: 560 }}>
      <Notice>Your changes are saved.</Notice>
      <Notice tone="accent" icon="sparkle">Three items look like duplicates. Review them before you continue.</Notice>
      <Notice tone="info">Imports run in the background and appear here once ready.</Notice>
      <Notice tone="success">Backup finished. All 24 items are synced.</Notice>
      <Notice tone="warning">Storage is 90% full. Remove old exports to make room.</Notice>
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

export const Confirm: Story = {
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button variant="danger" icon="trash" onClick={() => setOpen(true)}>Delete the list</Button>
        <ConfirmDialog open={open} onClose={() => setOpen(false)} onConfirm={() => {}} title="Delete this list?" confirmLabel="Delete" tone="danger">
          <p>Its 12 items go too. This cannot be undone.</p>
        </ConfirmDialog>
      </>
    );
  },
};

export const Toasts: Story = {
  render: function Render() {
    const [shown, setShown] = useState(true);
    return (
      <>
        <Button onClick={() => setShown(true)}>Show the toast</Button>
        <ToastRegion>
          {shown ? (
            <Toast action={<><Button size="sm" onClick={() => setShown(false)}>Undo</Button><IconButton icon="close" label="Dismiss" onClick={() => setShown(false)} /></>}>
              Moved 3 items to Done.
            </Toast>
          ) : null}
        </ToastRegion>
      </>
    );
  },
};

export const ToastTones: Story = {
  name: 'Toast tones',
  render: () => (
    <Stack gap={3} align="start">
      <Toast action={<Button size="sm">Undo</Button>}>Moved 3 items to Done.</Toast>
      <Toast tone="info">Sync started in the background.</Toast>
      <Toast tone="success">Export ready to download.</Toast>
      <Toast tone="warning">Offline: changes will sync when you reconnect.</Toast>
      <Toast tone="danger" action={<Button size="sm">Retry</Button>}>Could not save changes.</Toast>
    </Stack>
  ),
};

export const Loading: Story = {
  render: () => (
    <Stack gap={6} style={{ maxWidth: 420 }}>
      <span style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <Spinner label="Loading" /> <Spinner size="sm" /> <span className="cn-muted">Spinners for short waits</span>
      </span>
      <Skeleton width={180} height={20} />
      <Skeleton lines={3} />
    </Stack>
  ),
};
