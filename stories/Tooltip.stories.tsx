import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button, Dialog, Stack, Tooltip } from '../src/index.js';

const meta = { title: 'Feedback/Tooltip', component: Tooltip<HTMLButtonElement>, parameters: { docs: { description: { component: 'Brief optional text for an already named control. Focus opens immediately; Escape closes without moving focus. First hover: 1500ms; close: 500ms. Touch users need visible instructions. Use Popover for interactive help. Spread the render props and attach the ref to the real control; compose overlapping handlers.' } } } } satisfies Meta<typeof Tooltip<HTMLButtonElement>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  args: { content: 'Keeps a copy on this device.', placement: 'top', delay: 1500, closeDelay: 500, trigger: (props, ref) => <Button style={{ minHeight: 44, minWidth: 44 }} {...props} ref={ref}>Save a copy</Button> },
  render: (args) => <div style={{ padding: 'var(--cn-space-8)' }}><Tooltip {...args} /></div>,
};

export function HoverWithFocusElsewhere() {
  return <Stack gap={4}>
    <label>Search <input className="cn-input" type="text" /></label>
    <Tooltip content="Search matches names and descriptions." trigger={(props, ref) => <Button {...props} ref={ref} style={{ minHeight: 44, minWidth: 44 }}>Search help</Button>} />
    <p>Focus the search field, hover over Search help, then press Escape. The help closes and the field keeps focus.</p>
  </Stack>;
}

export function StateMatrix() {
  return <Stack gap={7} style={{ maxWidth: 720 }}>
    <h1 className="cn-display cn-h1">Tooltip states</h1>
    <p className="cn-soft">Short, optional help. The control keeps its own name and focus.</p>
    <table className="cn-table"><thead><tr><th>State</th><th>Try it</th><th>Behavior</th></tr></thead><tbody>
      <tr><td>Default</td><td><Tooltip content="Optional detail." trigger={(p, r) => <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>Details</Button>} /></td><td>Help starts closed.</td></tr>
      <tr><td>Hover</td><td><Tooltip content="Appears after the first hover delay." trigger={(p, r) => <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>Hover here</Button>} /></td><td>1500ms first hover; 500ms close delay. Move into the help to keep it open.</td></tr>
      <tr><td>Focus-visible</td><td><Tooltip content="Escape dismisses without moving focus." trigger={(p, r) => <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>Tab here</Button>} /></td><td>Keyboard focus opens immediately. The warm ring stays on this control.</td></tr>
      <tr><td>Pressed</td><td><Tooltip content="Pressing dismisses this help." trigger={(p, r) => <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>Press here</Button>} /></td><td>Native press action; closes help.</td></tr>
      <tr><td>Open</td><td><Tooltip placement="bottom" content="An extra description, never a replacement name." trigger={(p, r) => <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>Open example</Button>} /></td><td>Focus or hover opens help. Selected/current do not apply: help has no selection value.</td></tr>
      <tr><td>Disabled</td><td><Tooltip disabled content="Hidden help." trigger={(p, r) => <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>Help off</Button>} /></td><td>Only help is disabled. Native disabled controls need visible explanations.</td></tr>
      <tr><td>Read-only</td><td>Not applicable</td><td>Help never edits a value.</td></tr>
      <tr><td>Invalid</td><td>Not applicable</td><td>Help does not validate. Field errors stay visible.</td></tr>
    </tbody></table>
    <div><Button style={{ minHeight: 44, minWidth: 44 }} disabled>Unavailable action</Button><p className="cn-small cn-muted">Choose an item first. This explanation stays visible for touch and disabled controls.</p></div>
  </Stack>;
}

export function DataStates() {
  return <Stack gap={7} style={{ maxWidth: 640 }}>
    <h1 className="cn-display cn-h1">Tooltip content</h1>
    <Tooltip content="" trigger={(p, r) => <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>Empty: no popup</Button>} />
    <Tooltip content="A copy is saved locally." trigger={(p, r) => <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>Populated</Button>} />
    <Tooltip content="This longer description wraps within the available space. Keep help brief, and move any information needed to finish the task into visible text beside the control." trigger={(p, r) => <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>Long content</Button>} />
    <p>Loading and error: not tooltip states. Show progress, errors and required instructions visibly, where touch users can read them.</p>
  </Stack>;
}

export function Controlled() {
  const [open, setOpen] = useState(false);
  return <Stack gap={7}><p>Controlled: the parent accepts every open/dismiss request, including Escape.</p><Tooltip open={open} onOpenChange={setOpen} content="The parent owns visibility." trigger={(p, r) => <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>Focus or hover</Button>} /><span className="cn-small">Help is {open ? 'open' : 'closed'}</span></Stack>;
}

export function ExistingDescription() {
  return <Stack gap={4}>
    <p id="save-format">Copies are saved as PDF.</p>
    <Tooltip aria-describedby="save-format" content="Keeps a copy on this device."
      trigger={(props, ref) => <Button style={{ minHeight: 44, minWidth: 44 }} {...props} ref={ref}>Save a copy</Button>} />
  </Stack>;
}

export function ScrollAndEdges() {
  return <Stack gap={7}>
    <h1 className="cn-display cn-h1">Help near an edge</h1>
    <p>Help flips into the viewport and escapes this scroll container. Scrolling dismisses it.</p>
    <div style={{ overflow: 'auto', height: 160, padding: 'var(--cn-space-6)', background: 'var(--cn-surface-sunk)', borderRadius: 'var(--cn-radius-md)' }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}><Tooltip defaultOpen placement="right" content="Help stays within the viewport, even beside an edge or inside a scrolling panel." trigger={(p, r) => <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>About this view</Button>} /></div>
      <div style={{ height: 400 }} />
    </div>
  </Stack>;
}

export function StackedDialogs() {
  const [lowerOpen, setLowerOpen] = useState(false);
  const [upperOpen, setUpperOpen] = useState(false);
  return <Stack gap={7}>
    <p>Open both dialogs, then press Escape. The second dialog closes and the first dialog keeps its help open. Press Escape again to dismiss the help.</p>
    <Button onClick={() => setLowerOpen(true)}>Open first dialog</Button>
    {lowerOpen && <Dialog title="First dialog" onClose={() => setLowerOpen(false)}>
      <Stack gap={4}>
        <Button onClick={() => setUpperOpen(true)}>Open second dialog</Button>
        <Tooltip defaultOpen content="Extra information for the first dialog." trigger={(props, ref) => <Button {...props} ref={ref}>Details</Button>} />
      </Stack>
    </Dialog>}
    {upperOpen && <Dialog title="Second dialog" onClose={() => setUpperOpen(false)}>
      <p>Press Escape to return to the first dialog.</p>
    </Dialog>}
  </Stack>;
}
