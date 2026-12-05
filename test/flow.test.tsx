import { readFileSync } from 'node:fs';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  Canopy,
  FlowDiagram,
  layoutFlow,
  type FlowEdge,
  type FlowNode,
  type FlowPositionedNode,
} from '../src/index.js';

const brand = { name: 'northwind', accent: '#7A2E8E', glyph: 'N', tilt: false };
const css = readFileSync(new URL('../styles/canopy.css', import.meta.url), 'utf8');
const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

function rectsOverlap(a: FlowPositionedNode, b: FlowPositionedNode, gap = 0): boolean {
  return !(
    a.x + a.width + gap <= b.x ||
    b.x + b.width + gap <= a.x ||
    a.y + a.height + gap <= b.y ||
    b.y + b.height + gap <= a.y
  );
}

function assertNoCardOverlaps(nodes: readonly FlowPositionedNode[], minGap = 0) {
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      expect(
        rectsOverlap(nodes[i]!, nodes[j]!, minGap),
        `cards "${nodes[i]!.node.id}" and "${nodes[j]!.node.id}" overlap`,
      ).toBe(false);
    }
  }
}

describe('layoutFlow', () => {
  it('lays out branching and reconverging steps in deterministic left-to-right layers from start', () => {
    const nodes: FlowNode[] = [
      { id: 'welcome', title: 'Welcome', body: 'Ask what the visitor needs.' },
      { id: 'billing', title: 'Billing details', body: 'Collect invoice number.' },
      { id: 'tech', title: 'Technical details', body: 'Ask for product area.' },
      { id: 'priority', title: 'Check urgency', body: 'Is production blocked?' },
      { id: 'handoff', title: 'Route to team', body: 'Assign to the right queue.' },
    ];
    const edges: FlowEdge[] = [
      { from: 'welcome', to: 'billing', label: 'Billing' },
      { from: 'welcome', to: 'tech', label: 'Technical' },
      { from: 'tech', to: 'priority', label: 'Continue' },
      { from: 'billing', to: 'handoff', label: 'Done' },
      { from: 'priority', to: 'handoff', label: 'Escalate' },
    ];

    const first = layoutFlow(nodes, edges, 'welcome');
    const second = layoutFlow(nodes, edges, 'welcome');
    expect(first).toEqual(second);

    const byId = new Map(first.nodes.map((n) => [n.node.id, n]));
    expect(byId.get('welcome')?.layer).toBe(0);
    expect(byId.get('billing')?.layer).toBe(1);
    expect(byId.get('tech')?.layer).toBe(1);
    expect(byId.get('priority')?.layer).toBe(2);
    // Longest-path DAG puts reconverging node after its deepest predecessor.
    expect(byId.get('handoff')?.layer).toBe(3);

    expect(byId.get('welcome')!.x).toBeLessThan(byId.get('billing')!.x);
    expect(byId.get('billing')!.x).toBeLessThan(byId.get('priority')!.x);
    expect(byId.get('priority')!.x).toBeLessThan(byId.get('handoff')!.x);
    expect(first.layerCount).toBe(4);
    expect(first.unreachableCount).toBe(0);
    expect(first.unreachableBandY).toBeNull();
    expect(first.edges.every((e) => e.kind === 'forward')).toBe(true);
    assertNoCardOverlaps(first.nodes, 8);
  });

  it('classifies and routes back-edges and self-loops cleanly outside card rectangles', () => {
    const nodes: FlowNode[] = [
      { id: 'ask', title: 'Ask for email' },
      { id: 'verify', title: 'Verify format', body: 'Check address syntax.' },
      { id: 'confirm', title: 'Confirm', body: 'Send confirmation.' },
    ];
    const edges: FlowEdge[] = [
      { from: 'ask', to: 'verify', label: 'Submit' },
      { from: 'verify', to: 'ask', label: 'Invalid email' },
      { from: 'verify', to: 'verify', label: 'Retry check' },
      { from: 'verify', to: 'confirm', label: 'Valid' },
    ];

    const layout = layoutFlow(nodes, edges, 'ask');
    assertNoCardOverlaps(layout.nodes, 8);

    const back = layout.edges.find((e) => e.edge.from === 'verify' && e.edge.to === 'ask');
    const selfLoop = layout.edges.find((e) => e.edge.from === 'verify' && e.edge.to === 'verify');
    expect(back?.kind).toBe('back');
    expect(selfLoop?.kind).toBe('self');

    const maxCardBottom = Math.max(...layout.nodes.map((n) => n.y + n.height));
    // Back-edge label sits cleanly in a return lane below all reachable cards.
    expect(back!.labelY).toBeGreaterThan(maxCardBottom);
    // Self-loop label sits clear of its own card rectangle.
    const verifyPos = layout.nodes.find((n) => n.node.id === 'verify')!;
    const insideVerify =
      selfLoop!.labelX >= verifyPos.x &&
      selfLoop!.labelX <= verifyPos.x + verifyPos.width &&
      selfLoop!.labelY >= verifyPos.y &&
      selfLoop!.labelY <= verifyPos.y + verifyPos.height;
    expect(insideVerify).toBe(false);
    // Canvas height encompasses the routed loop lane with bottom padding.
    expect(layout.height).toBeGreaterThan(back!.labelY + 12);
  });

  it('routes skip-layer forward edges around intermediate cards without overlapping them', () => {
    const nodes: FlowNode[] = [
      { id: 'a', title: 'Start' },
      { id: 'b', title: 'Middle' },
      { id: 'c', title: 'Finish' },
    ];
    const edges: FlowEdge[] = [
      { from: 'a', to: 'b', label: 'Step 1' },
      { from: 'b', to: 'c', label: 'Step 2' },
      { from: 'a', to: 'c', label: 'Skip middle' },
    ];

    const layout = layoutFlow(nodes, edges, 'a');
    const middle = layout.nodes.find((n) => n.node.id === 'b')!;
    const skip = layout.edges.find((e) => e.edge.from === 'a' && e.edge.to === 'c')!;
    expect(skip.kind).toBe('forward');
    // Skip-edge label should not sit inside the middle card's vertical span.
    const insideMiddle =
      skip.labelX >= middle.x &&
      skip.labelX <= middle.x + middle.width &&
      skip.labelY >= middle.y &&
      skip.labelY <= middle.y + middle.height;
    expect(insideMiddle).toBe(false);
    expect(skip.labelY).toBeLessThan(middle.y);
  });

  it('retains disconnected and unreachable nodes in a clean band below reachable layers', () => {
    const nodes: FlowNode[] = [
      { id: 'start', title: 'Start' },
      { id: 'next', title: 'Next step' },
      { id: 'orphan-a', title: 'Unused branch', body: 'Detached step.' },
      { id: 'orphan-b', title: 'Unused follow-up' },
    ];
    const edges: FlowEdge[] = [
      { from: 'start', to: 'next', label: 'Go' },
      { from: 'orphan-a', to: 'orphan-b', label: 'Then' },
    ];

    const layout = layoutFlow(nodes, edges, 'start');
    expect(layout.nodes).toHaveLength(4);
    expect(layout.unreachableCount).toBe(2);
    expect(layout.unreachableBandY).not.toBeNull();
    assertNoCardOverlaps(layout.nodes, 8);

    const byId = new Map(layout.nodes.map((n) => [n.node.id, n]));
    expect(byId.get('start')?.unreachable).toBe(false);
    expect(byId.get('next')?.unreachable).toBe(false);
    expect(byId.get('orphan-a')?.unreachable).toBe(true);
    expect(byId.get('orphan-b')?.unreachable).toBe(true);

    const maxReachableBottom = Math.max(
      byId.get('start')!.y + byId.get('start')!.height,
      byId.get('next')!.y + byId.get('next')!.height,
    );
    expect(byId.get('orphan-a')!.y).toBeGreaterThan(maxReachableBottom);
    expect(byId.get('orphan-b')!.y).toBeGreaterThan(maxReachableBottom);
    // Unreachable subgraph still lays out left-to-right cleanly.
    expect(byId.get('orphan-a')!.x).toBeLessThan(byId.get('orphan-b')!.x);
  });

  it('handles empty inputs, duplicate node ids, dangling edges, and missing start cleanly', () => {
    const empty = layoutFlow([], []);
    expect(empty.nodes).toEqual([]);
    expect(empty.edges).toEqual([]);
    expect(empty.layerCount).toBe(0);
    expect(empty.unreachableCount).toBe(0);

    const sanitized = layoutFlow(
      [
        { id: 'a', title: 'First A' },
        { id: 'a', title: 'Duplicate A' },
        { id: 'b', title: 'Step B' },
      ],
      [
        { from: 'a', to: 'b', label: 'Valid' },
        { from: 'a', to: 'missing', label: 'Dangling' },
      ],
    );
    expect(sanitized.nodes).toHaveLength(2);
    expect(sanitized.nodes[0]?.node.title).toBe('First A');
    expect(sanitized.edges).toHaveLength(1);
    expect(sanitized.nodes[0]?.layer).toBe(0);
    expect(sanitized.nodes[1]?.layer).toBe(1);

    const invalidStart = layoutFlow(
      [{ id: 'only', title: 'Only step' }],
      [],
      'nonexistent',
    );
    expect(invalidStart.nodes).toHaveLength(1);
    expect(invalidStart.nodes[0]?.unreachable).toBe(true);
    expect(invalidStart.unreachableCount).toBe(1);

    // Unreachable node with a self-loop and an edge back into layer 0 of the reachable graph.
    const crossBand = layoutFlow(
      [
        { id: 'start', title: 'Start' },
        { id: 'orphan', title: 'Detached entry' },
      ],
      [
        { from: 'orphan', to: 'orphan', label: 'Retry' },
        { from: 'orphan', to: 'start', label: 'Rejoin' },
      ],
      'start',
    );
    expect(crossBand.nodes).toHaveLength(2);
    expect(crossBand.edges).toHaveLength(2);
    const rejoin = crossBand.edges.find((e) => e.edge.to === 'start');
    expect(rejoin?.kind).toBe('back');
    // Left channel keeps routed corridor inside positive canvas coordinates.
    expect(crossBand.nodes.every((n) => n.x >= 50)).toBe(true);
  });
});

describe('FlowDiagram SSR and accessible markup', () => {
  it('renders cleanly in pure Node SSR with real buttons, no aria-label override, and full problem text', () => {
    expect(typeof window).toBe('undefined');
    const nodes: FlowNode[] = [
      { id: 'start', title: 'Greeting', badge: 'Message', body: 'Hello! How can we help?' },
      {
        id: 'broken',
        title: 'Route request',
        badge: 'Condition',
        problems: [
          'Missing fallback branch',
          'Target step "archive" does not exist',
          'Empty condition expression',
        ],
      },
      { id: 'orphan', title: 'Old escalation', body: 'No incoming path.' },
    ];
    const edges: FlowEdge[] = [{ from: 'start', to: 'broken', label: 'Continue' }];

    const html = renderToString(
      <Canopy brand={brand}>
        <FlowDiagram
          label="Workflow preview"
          nodes={nodes}
          edges={edges}
          start="start"
          selected="broken"
          onSelect={() => {}}
        />
      </Canopy>,
    );

    expect(html).toContain('role="region"');
    expect(html).toContain('aria-label="Workflow preview"');
    expect(html).toContain('class="cn-flow"');
    expect(html).toContain('<svg');
    expect(html).toContain('Continue');
    expect(html).toContain('cn-flow-node');

    // Every node is a real button without aria-label (preventing WCAG 2.5.3 label-content-name-mismatch).
    const buttons = [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)];
    expect(buttons).toHaveLength(3);
    for (const [, attrs] of buttons) {
      expect(attrs).toContain('type="button"');
      expect(attrs).not.toContain('aria-label=');
    }

    const selectedButton = buttons.find(([, , inner]) => inner?.includes('Route request'));
    expect(selectedButton).toBeDefined();
    expect(selectedButton![1]).toContain('aria-pressed="true"');
    expect(selectedButton![1]).toContain('data-selected="true"');
    expect(selectedButton![1]).toContain('data-problem="true"');
    // All three problem messages are present inside the button's accessible text.
    expect(selectedButton![2]).toContain('Missing fallback branch');
    expect(selectedButton![2]).toContain('Target step &quot;archive&quot; does not exist');
    expect(selectedButton![2]).toContain('Empty condition expression');

    const startButton = buttons.find(([, , inner]) => inner?.includes('Greeting'));
    expect(startButton![1]).toContain('aria-pressed="false"');
    expect(startButton![1]).toContain('data-start="true"');

    const orphanButton = buttons.find(([, , inner]) => inner?.includes('Old escalation'));
    expect(orphanButton![1]).toContain('data-unreachable="true"');
  });

  it('renders an empty state cleanly when no nodes are supplied', () => {
    const html = renderToStaticMarkup(
      <FlowDiagram label="Empty workflow" nodes={[]} edges={[]} emptyLabel="Add a step to begin." />,
    );
    expect(html).toContain('role="region"');
    expect(html).toContain('aria-label="Empty workflow"');
    expect(html).toContain('Add a step to begin.');
    expect(html).not.toContain('<button');
  });
});

describe('FlowDiagram CSS tokens and README documentation', () => {
  it('styles cn-flow-* classes in styles/canopy.css using --cn-* tokens only', () => {
    const start = css.indexOf('/* Flow diagram');
    expect(start).toBeGreaterThan(-1);
    const block = css.slice(start);
    expect(block).toContain('.cn-flow');
    expect(block).toContain('.cn-flow-node');
    expect(block).toContain('.cn-flow-edge');
    expect(block).toContain('var(--cn-surface');
    expect(block).toContain('var(--cn-border');
    expect(block).toContain('var(--cn-accent');
    expect(block).toContain('var(--cn-danger');
    // No hard-coded hex or rgb/rgba color values inside the FlowDiagram CSS section.
    expect(block).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(block).not.toMatch(/\brgba?\s*\(/i);
  });

  it('lists FlowDiagram and layoutFlow in README.md', () => {
    expect(readme).toContain('`FlowDiagram`');
    expect(readme).toContain('`layoutFlow`');
  });
});
