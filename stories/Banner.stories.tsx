import { useRef, useState, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Banner, Button, Stack, Table, type StatusTone } from '../src/index.js';

const meta = { title: 'Feedback/Banner', component: Banner } satisfies Meta<typeof Banner>;
export default meta;
type Story = StoryObj;

const messages: Record<StatusTone, [string, string]> = {
  info: ['Information: scheduled maintenance', 'Editing will be unavailable tonight for a short maintenance window.'],
  success: ['Success: backup complete', 'All records have been backed up. You can keep working.'],
  warning: ['Warning: working offline', 'Changes stay on this device until a connection returns.'],
  danger: ['Error: changes could not be saved', 'Your draft is still here. Check the connection and try again.'],
};

function Message({ tone, actionable = false, dismissible = false, children, heading }: {
  tone: StatusTone; actionable?: boolean; dismissible?: boolean; children?: ReactNode; heading?: string;
}) {
  const [shown, setShown] = useState(true);
  const [acted, setActed] = useState(false);
  const next = useRef<HTMLButtonElement>(null);
  const [title, body] = messages[tone];
  const content = {
    tone, heading: heading ?? title, children: children ?? body,
    action: actionable ? <Button disabled={acted} onClick={() => setActed(true)}>{acted ? 'Request received' : 'Review details'}</Button> : undefined,
  };
  return <Stack gap={3}>
    {shown && (dismissible
      ? <Banner {...content} onDismiss={() => setShown(false)} dismissLabel={`Dismiss ${title.toLowerCase()}`} dismissFocusRef={next} />
      : <Banner {...content} />)}
    {dismissible && <div><Button ref={next} onClick={() => { setShown(true); setActed(false); }}>{shown ? 'Continue working' : 'Show message again'}</Button></div>}
  </Stack>;
}

export const AllTones: Story = { render: () => <Stack gap={6}>{(Object.keys(messages) as StatusTone[]).map((tone) => <Message key={tone} tone={tone} />)}</Stack> };
export const ActionsAndDismissal: Story = { render: () => <Stack gap={6}>
  <Message tone="info" actionable dismissible />
  <Message tone="success" dismissible />
  <Message tone="warning" actionable />
  <Message tone="danger" actionable dismissible />
</Stack> };
export const BodyOnlyAndLinks: Story = { render: () => <Banner tone="info">Information: a new export format is available. <a href="#format-details">Read format details</a>.<p id="format-details">Existing files remain available.</p></Banner> };
export const LongContentOnPhone: Story = { render: () => <div style={{ maxInlineSize: 327 }}><Message tone="warning" actionable dismissible heading="Warning: some changes have not reached the server">
  Changes to this record remain safely stored on this device. Keep this page open while the connection returns. A long reference such as {'record'.repeat(24)} wraps without hiding message text or covering the controls.
</Message></div> };

function DynamicMessage() {
  const [message, setMessage] = useState<string>();
  const trigger = useRef<HTMLButtonElement>(null);
  const [count, setCount] = useState(0);
  return <Stack gap={6}>
    <div><Button ref={trigger} onClick={() => setMessage('Success: all records are now synced.')}>Receive update</Button> <Button onClick={() => setCount(count + 1)}>Unrelated update ({count})</Button></div>
    <Banner tone="success" announcement="polite" onDismiss={() => setMessage(undefined)} dismissLabel="Dismiss sync update" dismissFocusRef={trigger}>{message}</Banner>
    <p>The empty live node is mounted before the event. Unrelated updates keep its content unchanged. Dismissal returns focus to Receive update.</p>
  </Stack>;
}
export const DynamicAnnouncement: Story = { render: () => <DynamicMessage /> };

export const DataStates: Story = { render: () => <Stack gap={6}>
  <div><h2>Empty</h2><Banner /><p>No message means no colored panel or controls.</p></div>
  <div><h2>Loading</h2><Banner tone="info" heading="Information: checking connection" action={<Button disabled>Checking connection</Button>}>Your draft stays here while the check runs.</Banner></div>
  <div><h2>Error</h2><Message tone="danger" actionable dismissible /></div>
  <div><h2>Populated / success</h2><Message tone="success" actionable /></div>
  <div><h2>Long content</h2><Message tone="warning">A long message explains what happened, which records are affected, and what someone can do next. It wraps naturally and keeps all actions in normal keyboard order.</Message></div>
</Stack> };

const states = [
  ['Default', 'Static persistent message. Four tones carry distinct icons and explicit status words.'],
  ['Hover', 'Point at an action, dismissal or link. The message itself has no hover interaction.'],
  ['Focus-visible', 'Tab to a control for the warm focus outline; message text is not a focus stop.'],
  ['Pressed', 'Hold Space or the pointer on a Button for its native pressed state.'],
  ['Selected / open / current', 'Not applicable: a Banner is feedback, not a selection widget, popup or navigation.'],
  ['Disabled', 'The message cannot be disabled. The loading example shows a disabled action.'],
  ['Read-only', 'Always non-editable. There is no input value to lock.'],
  ['Invalid', 'Not a form field. Use the danger tone for an error message, without aria-invalid.'],
];
export const EightStateMatrix: Story = { render: () => <Stack gap={6}>
  <Message tone="warning" actionable dismissible />
  <Banner heading="Information: loading" action={<Button disabled>Loading details</Button>}>This action is temporarily unavailable.</Banner>
  <Banner>Information: <a href="#banner-help">Read banner help</a>.<span id="banner-help"> Links retain platform behavior.</span></Banner>
  <Table><caption>Banner eight-state applicability</caption><thead><tr><th scope="col">State</th><th scope="col">Behavior</th></tr></thead><tbody>{states.map(([state, behavior]) => <tr key={state}><th scope="row">{state}</th><td>{behavior}</td></tr>)}</tbody></Table>
</Stack> };
