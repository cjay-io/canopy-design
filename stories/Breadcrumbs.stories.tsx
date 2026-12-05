import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type MouseEvent } from 'react';
import {
  Badge,
  Breadcrumbs,
  Card,
  Divider,
  Inline,
  Notice,
  PageHeader,
  Panel,
  Skeleton,
  Stack,
  Table,
  type BreadcrumbItem,
} from '../src/index.js';

const DEFAULT_ITEMS: BreadcrumbItem[] = [
  { key: 'home', label: 'Home', href: '#home' },
  { key: 'workspaces', label: 'Workspaces', href: '#workspaces' },
  { key: 'design-systems', label: 'Design Systems', href: '#design-systems' },
  { key: 'breadcrumbs', label: 'Breadcrumbs' },
];

const meta = {
  title: 'Navigation/Breadcrumbs',
  component: Breadcrumbs,
  args: {
    label: 'Breadcrumb',
    items: DEFAULT_ITEMS,
  },
  argTypes: {
    label: { control: 'text' },
  },
  parameters: {
    docs: {
      description: {
        component:
          'Shows a user’s place in a page hierarchy using a labelled `<nav>` landmark, ordered ancestor `<a href>` links, hidden decorative chevron separators, and a non-interactive `aria-current="page"` leaf. Long paths wrap cleanly without hiding destinations or clipping focus rings.',
      },
    },
  },
} satisfies Meta<typeof Breadcrumbs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: function Render(args) {
    const [lastDestination, setLastDestination] = useState<string>('None yet');
    const interactiveItems = args.items.map((item) =>
      item.href && !item.disabled
        ? {
            ...item,
            onClick: (event: MouseEvent<HTMLAnchorElement>) => {
              event.preventDefault();
              setLastDestination(String(item.label));
            },
          }
        : item,
    );
    return (
      <Panel style={{ maxWidth: 760 }}>
        <Stack gap={4}>
          <Breadcrumbs {...args} items={interactiveItems} />
          <PageHeader title="Breadcrumbs" badge={<Badge>Navigation</Badge>} />
          <p className="cn-small cn-muted" style={{ margin: 0 }}>
            Click or press Tab + Enter on an ancestor link. Last navigated to: <strong>{lastDestination}</strong>
          </p>
        </Stack>
      </Panel>
    );
  },
};

export const SingleCurrentPage: Story = {
  name: 'Single current page',
  render: () => (
    <Panel style={{ maxWidth: 640 }}>
      <Stack gap={4}>
        <Breadcrumbs
          label="Single page breadcrumb"
          items={[{ key: 'overview', label: 'Overview', href: '#overview' }]}
        />
        <PageHeader title="Overview" />
        <p className="cn-small cn-muted" style={{ margin: 0 }}>
          A single-item trail renders one current segment with <code>aria-current=&quot;page&quot;</code>, no link
          (even if <code>href</code> is present), and no separator.
        </p>
      </Stack>
    </Panel>
  ),
};

export const ZeroItems: Story = {
  name: 'Zero items (empty)',
  render: () => (
    <Panel style={{ maxWidth: 640 }}>
      <Stack gap={4}>
        <Breadcrumbs items={[]} />
        <PageHeader title="Top-level workspace" />
        <p className="cn-small cn-muted" style={{ margin: 0 }}>
          When <code>items</code> is empty, <code>Breadcrumbs</code> returns <code>null</code> so no empty{' '}
          <code>&lt;nav&gt;</code> landmark is emitted.
        </p>
      </Stack>
    </Panel>
  ),
};

export const DisabledAndUnavailableAncestors: Story = {
  name: 'Disabled and unavailable ancestors',
  render: () => (
    <Panel style={{ maxWidth: 720 }}>
      <Stack gap={4}>
        <Breadcrumbs
          label="Restricted hierarchy breadcrumb"
          items={[
            { key: 'home', label: 'Home', href: '#home', onClick: (e) => e.preventDefault() },
            { key: 'restricted', label: 'Restricted Division', href: '#restricted', disabled: true },
            { key: 'virtual', label: 'Virtual Folder (no href)' },
            { key: 'projects', label: 'Projects', href: '#projects', onClick: (e) => e.preventDefault() },
            { key: 'spec', label: 'Access Policy' },
          ]}
        />
        <PageHeader title="Access Policy" />
        <p className="cn-small cn-muted" style={{ margin: 0 }}>
          Ancestors with <code>disabled: true</code> or no valid <code>href</code> render as non-interactive{' '}
          <code>&lt;span class=&quot;cn-breadcrumb-disabled&quot;&gt;</code> elements in <code>--cn-text-faint</code>{' '}
          (&gt;= 4.5:1 contrast). They never create dead links, inert focus stops, or invalid <code>aria-disabled</code>{' '}
          attributes.
        </p>
      </Stack>
    </Panel>
  ),
};

export const LongLabelsAndDeepPath: Story = {
  name: 'Long labels and deep path',
  render: () => (
    <Panel style={{ maxWidth: 640 }}>
      <Stack gap={4}>
        <Breadcrumbs
          label="Deep hierarchy breadcrumb"
          items={[
            { key: 'home', label: 'Home', href: '#home', onClick: (e) => e.preventDefault() },
            { key: 'org', label: 'Platform Engineering Organization', href: '#org', onClick: (e) => e.preventDefault() },
            {
              key: 'foundations',
              label: 'Shared Design Systems & Accessibility Foundations',
              href: '#foundations',
              onClick: (e) => e.preventDefault(),
            },
            { key: 'nav', label: 'Hierarchical Navigation', href: '#nav', onClick: (e) => e.preventDefault() },
            { key: 'doc', label: 'Breadcrumbs and Multi-Level Page Orientation Guide' },
          ]}
        />
        <PageHeader title="Breadcrumbs and Multi-Level Page Orientation Guide" />
      </Stack>
    </Panel>
  ),
};

export const NarrowPhoneViewport: Story = {
  name: 'Narrow viewport (phone)',
  parameters: {
    viewport: { defaultViewport: 'mobile1' },
  },
  render: () => (
    <Panel style={{ maxWidth: 343 }}>
      <Stack gap={4}>
        <Breadcrumbs
          label="Phone breadcrumb"
          items={[
            { key: 'home', label: 'Home', href: '#home', onClick: (e) => e.preventDefault() },
            { key: 'org', label: 'Platform Engineering Organization', href: '#org', onClick: (e) => e.preventDefault() },
            {
              key: 'foundations',
              label: 'Shared Design Systems & Accessibility Foundations',
              href: '#foundations',
              onClick: (e) => e.preventDefault(),
            },
            { key: 'cur', label: 'Breadcrumbs Specification' },
          ]}
        />
        <PageHeader title="Breadcrumbs Specification" />
        <p className="cn-small cn-muted" style={{ margin: 0 }}>
          Below 720px and on coarse pointers, ancestor links expand to at least 44 &times; 44px and wrap cleanly with
          zero horizontal overflow and unclipped focus rings.
        </p>
      </Stack>
    </Panel>
  ),
};

export const EightStateMatrix: Story = {
  name: 'Eight-state applicability matrix',
  render: () => (
    <Panel style={{ maxWidth: 920 }}>
      <Stack gap={5}>
        <PageHeader title="Eight-state matrix" badge={<Badge>Breadcrumbs</Badge>} />
        <p className="cn-small cn-muted" style={{ margin: 0 }}>
          Interactive states are live below (hover, Tab for focus-visible, and press any ancestor link) alongside token
          specimens and explicit documentation for states that do not apply to a navigation landmark.
        </p>
        <Table>
          <caption className="cn-visually-hidden">Breadcrumbs eight-state applicability matrix</caption>
          <thead>
            <tr>
              <th scope="col">State</th>
              <th scope="col">Applies?</th>
              <th scope="col">Example / behavior</th>
              <th scope="col">Notes</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Default</strong></td>
              <td><Badge>Applies</Badge></td>
              <td>
                <Breadcrumbs
                  label="Default state breadcrumb"
                  items={[
                    { key: 'a', label: 'Workspace', href: '#workspace', onClick: (e) => e.preventDefault() },
                    { key: 'b', label: 'Projects', href: '#projects', onClick: (e) => e.preventDefault() },
                    { key: 'c', label: 'Overview' },
                  ]}
                />
              </td>
              <td className="cn-small cn-muted">
                Ancestor links use <code>--cn-text-soft</code> with subtle underline so link affordance does not rely on
                color alone.
              </td>
            </tr>
            <tr>
              <td><strong>Hover</strong></td>
              <td><Badge>Applies</Badge></td>
              <td>
                <span
                  className="cn-breadcrumb-link"
                  style={{
                    color: 'var(--cn-text)',
                    background: 'var(--cn-surface-hover)',
                    textDecorationColor: 'var(--cn-accent)',
                  }}
                >
                  Projects
                </span>
              </td>
              <td className="cn-small cn-muted">
                Shifts to <code>--cn-text</code>, <code>--cn-surface-hover</code> fill, and <code>--cn-accent</code>{' '}
                underline. Hover live links above to inspect.
              </td>
            </tr>
            <tr>
              <td><strong>Focus-visible</strong></td>
              <td><Badge>Applies</Badge></td>
              <td>
                <span
                  className="cn-breadcrumb-link"
                  style={{
                    outline: '3px solid var(--cn-focus)',
                    outlineOffset: 2,
                  }}
                >
                  Projects
                </span>
              </td>
              <td className="cn-small cn-muted">
                Keyboard <code>Tab</code> paints Canopy&apos;s unclipped <code>3px solid var(--cn-focus)</code> ring
                with <code>2px</code> offset.
              </td>
            </tr>
            <tr>
              <td><strong>Pressed</strong></td>
              <td><Badge>Applies</Badge></td>
              <td>
                <span
                  className="cn-breadcrumb-link"
                  style={{
                    color: 'var(--cn-text)',
                    background: 'var(--cn-surface-sunk)',
                  }}
                >
                  Projects
                </span>
              </td>
              <td className="cn-small cn-muted">
                <code>:active</code> uses <code>--cn-surface-sunk</code> and a 1px vertical press nudge (disabled under{' '}
                <code>prefers-reduced-motion: reduce</code>).
              </td>
            </tr>
            <tr>
              <td><strong>Selected / open / current</strong></td>
              <td><Badge>Current applies</Badge></td>
              <td>
                <Breadcrumbs
                  label="Current state breadcrumb"
                  items={[
                    { key: 'a', label: 'Workspace', href: '#workspace', onClick: (e) => e.preventDefault() },
                    { key: 'b', label: 'Current page' },
                  ]}
                />
              </td>
              <td className="cn-small cn-muted">
                Current page carries <code>aria-current=&quot;page&quot;</code> in <code>--cn-text</code> (weight 600,
                non-interactive). Selected and open do not apply (no selection or popup state).
              </td>
            </tr>
            <tr>
              <td><strong>Disabled</strong></td>
              <td><Badge>Applies</Badge></td>
              <td>
                <Breadcrumbs
                  label="Disabled state breadcrumb"
                  items={[
                    { key: 'a', label: 'Workspace', href: '#workspace', onClick: (e) => e.preventDefault() },
                    { key: 'b', label: 'Restricted ancestor', href: '#restricted', disabled: true },
                    { key: 'c', label: 'Document' },
                  ]}
                />
              </td>
              <td className="cn-small cn-muted">
                Renders non-interactive <code>&lt;span class=&quot;cn-breadcrumb-disabled&quot;&gt;</code> in{' '}
                <code>--cn-text-faint</code> (&gt;= 4.5:1 contrast, <code>cursor: not-allowed</code>), no dead link.
              </td>
            </tr>
            <tr>
              <td><strong>Read-only</strong></td>
              <td><span className="cn-small cn-muted">Does not apply</span></td>
              <td className="cn-small cn-muted">Not applicable</td>
              <td className="cn-small cn-muted">
                Breadcrumbs is a navigational landmark, not an editable form control; inventing a read-only mode would
                add misleading semantics.
              </td>
            </tr>
            <tr>
              <td><strong>Invalid</strong></td>
              <td><span className="cn-small cn-muted">Does not apply</span></td>
              <td className="cn-small cn-muted">Not applicable</td>
              <td className="cn-small cn-muted">
                Accepts no user input or validation value. Unsafe or blank <code>href</code> values safely fall back to
                the non-interactive unavailable representation.
              </td>
            </tr>
          </tbody>
        </Table>
      </Stack>
    </Panel>
  ),
};

export const DataStates: Story = {
  name: 'Data states (empty, loading, error, populated, long content)',
  render: () => (
    <Panel style={{ maxWidth: 780 }}>
      <Stack gap={5}>
        <PageHeader title="Data states" badge={<Badge>Breadcrumbs</Badge>} />

        <Card style={{ padding: 16 }}>
          <Stack gap={2}>
            <span className="cn-eyebrow">Empty (items=[])</span>
            <Breadcrumbs items={[]} />
            <p className="cn-small cn-muted" style={{ margin: 0 }}>
              Renders <code>null</code> above — no empty navigation landmark is injected into the DOM.
            </p>
          </Stack>
        </Card>

        <Card style={{ padding: 16 }}>
          <Stack gap={2}>
            <span className="cn-eyebrow">Loading (composed with Skeleton)</span>
            <Inline gap={2} role="status" aria-label="Loading hierarchy">
              <Skeleton width={56} height={18} />
              <Skeleton width={88} height={18} />
              <Skeleton width={112} height={18} />
            </Inline>
            <p className="cn-small cn-muted" style={{ margin: 0 }}>
              Breadcrumbs stays stateless; while route hierarchy loads, compose Canopy <code>Skeleton</code> bars in its
              slot.
            </p>
          </Stack>
        </Card>

        <Card style={{ padding: 16 }}>
          <Stack gap={2}>
            <span className="cn-eyebrow">Error (not applicable to Breadcrumbs; pair with Notice)</span>
            <Breadcrumbs
              label="Error context breadcrumb"
              items={[
                { key: 'home', label: 'Home', href: '#home', onClick: (e) => e.preventDefault() },
                { key: 'docs', label: 'Documents', href: '#docs', onClick: (e) => e.preventDefault() },
                { key: 'missing', label: 'Document' },
              ]}
            />
            <Notice tone="danger">
              Could not load this document. Use an ancestor breadcrumb link to return to Documents.
            </Notice>
          </Stack>
        </Card>

        <Card style={{ padding: 16 }}>
          <Stack gap={2}>
            <span className="cn-eyebrow">Populated / success</span>
            <Breadcrumbs
              label="Populated data state breadcrumb"
              items={[
                { key: 'home', label: 'Home', href: '#home', onClick: (e) => e.preventDefault() },
                { key: 'projects', label: 'Projects', href: '#projects', onClick: (e) => e.preventDefault() },
                { key: 'release', label: 'Release 0.4' },
              ]}
            />
          </Stack>
        </Card>

        <Card style={{ padding: 16 }}>
          <Stack gap={2}>
            <span className="cn-eyebrow">Long content</span>
            <Breadcrumbs
              label="Long content data state breadcrumb"
              items={[
                { key: 'home', label: 'Home', href: '#home', onClick: (e) => e.preventDefault() },
                {
                  key: 'archive',
                  label: 'Quarterly Operations & Regional Compliance Archive',
                  href: '#archive',
                  onClick: (e) => e.preventDefault(),
                },
                {
                  key: 'records',
                  label: 'Cross-Department Accessibility Verification Records',
                  href: '#records',
                  onClick: (e) => e.preventDefault(),
                },
                { key: 'audit', label: 'Design System Breadcrumbs Audit Specification' },
              ]}
            />
          </Stack>
        </Card>

        <Divider />
      </Stack>
    </Panel>
  ),
};
