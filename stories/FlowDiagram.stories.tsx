import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import {
  Canopy,
  Card,
  FlowDiagram,
  Inline,
  Panel,
  Stack,
  type FlowEdge,
  type FlowNode,
} from '../src/index.js';

const BRANCHING_NODES: FlowNode[] = [
  { id: 'welcome', title: 'Welcome visitor', badge: 'Message', body: 'Greet the visitor and ask what they need help with.' },
  { id: 'billing', title: 'Billing question', badge: 'Input', body: 'Ask for the invoice number or account email.' },
  { id: 'technical', title: 'Technical issue', badge: 'Branch', body: 'Check whether a workaround is available.' },
  { id: 'hours', title: 'Check team hours', badge: 'Condition', body: 'Confirm whether someone is available now.' },
  { id: 'handoff', title: 'Route to queue', badge: 'Action', body: 'Assign the conversation to the next specialist.' },
];

const BRANCHING_EDGES: FlowEdge[] = [
  { from: 'welcome', to: 'billing', label: 'Billing' },
  { from: 'welcome', to: 'technical', label: 'Technical' },
  { from: 'billing', to: 'handoff', label: 'Invoice sent' },
  { from: 'technical', to: 'hours', label: 'Needs help' },
  { from: 'hours', to: 'handoff', label: 'Team online' },
];

const LOOP_NODES: FlowNode[] = [
  { id: 'ask', title: 'Ask for email', badge: 'Input', body: 'Request a work address so updates can be emailed.' },
  { id: 'validate', title: 'Validate address', badge: 'Condition', body: 'Check syntax and allow retry on typos.' },
  { id: 'confirm', title: 'Confirm details', badge: 'Message', body: 'Show summary before creating the request.' },
  { id: 'done', title: 'Create request', badge: 'Action', body: 'Save the submission and display a reference number.' },
];

const LOOP_EDGES: FlowEdge[] = [
  { from: 'ask', to: 'validate', label: 'Submit' },
  { from: 'validate', to: 'validate', label: 'Retry check' },
  { from: 'validate', to: 'ask', label: 'Invalid format' },
  { from: 'validate', to: 'confirm', label: 'Valid' },
  { from: 'confirm', to: 'ask', label: 'Edit email' },
  { from: 'confirm', to: 'done', label: 'Confirm' },
  { from: 'ask', to: 'done', label: 'Signed in' },
];

const PROBLEM_NODES: FlowNode[] = [
  { id: 'start', title: 'Opening prompt', badge: 'Message', body: 'Ask how the visitor prefers to continue.' },
  {
    id: 'route',
    title: 'Condition router',
    badge: 'Condition',
    body: 'Split by priority and business hours.',
    problems: [
      'Missing fallback branch',
      'Target step "archive" does not exist',
      'Condition rule is empty',
    ],
  },
  { id: 'queue', title: 'Assign specialist', badge: 'Action', body: 'Send the case to an open responder.' },
  {
    id: 'orphan-a',
    title: 'Archived follow-up',
    badge: 'Draft',
    body: 'Not linked from the start step.',
    problems: ['Step is unreachable from start'],
  },
  { id: 'orphan-b', title: 'Send closing note', badge: 'Message', body: 'Wrap up the detached branch.' },
];

const PROBLEM_EDGES: FlowEdge[] = [
  { from: 'start', to: 'route', label: 'Continue' },
  { from: 'route', to: 'queue', label: 'Matched' },
  { from: 'orphan-a', to: 'orphan-b', label: 'Next' },
];

const meta = {
  title: 'Content/Flow diagram',
  component: FlowDiagram,
  args: {
    label: 'Onboarding workflow',
    nodes: BRANCHING_NODES,
    edges: BRANCHING_EDGES,
    start: 'welcome',
    selected: 'technical',
  },
} satisfies Meta<typeof FlowDiagram>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Branching: Story = {
  render: (args) => {
    const [selected, setSelected] = useState<string | null>(args.selected ?? 'welcome');
    const active = args.nodes.find((n) => n.id === selected);
    return (
      <Stack gap={4}>
        <FlowDiagram {...args} selected={selected} onSelect={setSelected} />
        <Card style={{ padding: '12px 16px' }}>
          <Inline justify="between">
            <span className="cn-small cn-soft">
              Selected step: <strong>{active ? active.title : 'None'}</strong>
            </span>
            {active?.badge ? <span className="cn-badge">{active.badge}</span> : null}
          </Inline>
        </Card>
      </Stack>
    );
  },
};

export const LoopsAndSkipEdges: Story = {
  name: 'Loops, self-loops, and skip edges',
  render: () => {
    const [selected, setSelected] = useState<string | null>('validate');
    return (
      <FlowDiagram
        label="Email verification loop"
        nodes={LOOP_NODES}
        edges={LOOP_EDGES}
        start="ask"
        selected={selected}
        onSelect={setSelected}
      />
    );
  },
};

export const ValidationProblemsAndUnreachable: Story = {
  name: 'Problems and unreachable steps',
  render: () => {
    const [selected, setSelected] = useState<string | null>('route');
    return (
      <FlowDiagram
        label="Workflow with validation problems"
        nodes={PROBLEM_NODES}
        edges={PROBLEM_EDGES}
        start="start"
        selected={selected}
        onSelect={setSelected}
      />
    );
  },
};

const THEME_SAMPLES = [
  { name: 'Moss green', accent: '#1A7F53', theme: 'light' as const },
  { name: 'Deep plum', accent: '#7A2E8E', theme: 'dark' as const },
];

export const LightAndDarkThemes: Story = {
  name: 'Light and dark themes',
  render: () => (
    <Stack gap={5}>
      {THEME_SAMPLES.map((sample) => (
        <Canopy
          key={sample.theme}
          theme={sample.theme}
          brand={{ name: sample.name, accent: sample.accent, glyph: sample.name[0], tilt: false }}
          style={{ padding: 16, borderRadius: 'var(--cn-radius-shell)' }}
        >
          <Stack gap={3}>
            <span className="cn-eyebrow">{sample.theme} theme · {sample.name} ({sample.accent})</span>
            <FlowDiagram
              label={`${sample.theme} flow example`}
              nodes={PROBLEM_NODES}
              edges={PROBLEM_EDGES}
              start="start"
              selected="route"
            />
          </Stack>
        </Canopy>
      ))}
    </Stack>
  ),
};

export const PhoneWidth: Story = {
  name: 'Phone width (375px, light and dark)',
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }}>
      {(['light', 'dark'] as const).map((theme) => (
        <Canopy
          key={theme}
          theme={theme}
          brand={{ name: 'northwind', accent: '#7A2E8E', glyph: 'N', tilt: false }}
          style={{ width: 375, maxWidth: '100%', padding: 12, borderRadius: 'var(--cn-radius-shell)' }}
        >
          <Stack gap={3}>
            <span className="cn-eyebrow">375px · {theme}</span>
            <Panel style={{ padding: 12 }}>
              <Stack gap={3}>
                <strong className="cn-h3">Automation flow</strong>
                <FlowDiagram
                  label={`Phone width ${theme} workflow`}
                  nodes={BRANCHING_NODES}
                  edges={BRANCHING_EDGES}
                  start="welcome"
                  selected="billing"
                />
              </Stack>
            </Panel>
          </Stack>
        </Canopy>
      ))}
    </div>
  ),
};

export const Empty: Story = {
  render: () => (
    <FlowDiagram
      label="Empty workflow"
      nodes={[]}
      edges={[]}
      emptyLabel="Add your first step to start building a flow."
    />
  ),
};
