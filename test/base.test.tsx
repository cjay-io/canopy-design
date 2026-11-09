import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  BarChart,
  Bubble,
  Canopy,
  CheckboxField,
  CommandMenu,
  ConfirmDialog,
  CopyField,
  EmptyState,
  Grid,
  Inline,
  Menu,
  Meter,
  RadioGroup,
  ReorderButtons,
  SaveStatus,
  SearchField,
  Section,
  Skeleton,
  Spinner,
  Stack,
  Stat,
  Steps,
  Suggestion,
  Switch,
  TabBar,
  TabBarItem,
  Tabs,
} from '../src/index.js';

const brand = { name: 'app', accent: '#1F64B5', glyph: 'A' };
const html = (node: React.ReactNode) => renderToStaticMarkup(<Canopy brand={brand}>{node}</Canopy>);

describe('layout', () => {
  it('spaces with the token steps', () => {
    expect(html(<Stack gap={6}>a</Stack>)).toContain('--cn-gap:var(--cn-space-6)');
    const row = html(<Inline justify="between" wrap={false} as="ul">a</Inline>);
    expect(row).toContain('<ul class="cn-inline"');
    expect(row).toContain('data-justify="between"');
    expect(row).toContain('data-wrap="false"');
    expect(html(<Grid min={240}>a</Grid>)).toContain('--cn-grid-min:240px');
  });

  it('labels a section by its heading', () => {
    const out = html(<Section title="Experience" count={3} level={3}>x</Section>);
    const id = /aria-labelledby="([^"]+)"/.exec(out)![1];
    expect(out).toContain(`<h3 id="${id}"`);
    expect(out).toContain('cn-section-count">3<');
  });

  it('shows an empty state with its action', () => {
    const out = html(<EmptyState icon="inbox" title="Nothing here yet" action={<button>Add one</button>}>Things you add show here.</EmptyState>);
    expect(out).toContain('Nothing here yet');
    expect(out).toContain('<button>Add one</button>');
  });
});

describe('form controls', () => {
  it('makes a switch a labelled checkbox with role switch', () => {
    const out = html(<Switch label="Week starts on Monday" hint="Changes every calendar" defaultChecked />);
    const id = /<input id="([^"]+)"/.exec(out)![1];
    expect(out).toContain('role="switch"');
    expect(out).toContain(`for="${id}"`);
    expect(out).toContain(`aria-describedby="${id}-hint"`);
  });

  it('names a checkbox field by its visible label', () => {
    const out = html(<CheckboxField label="Email me a summary" />);
    const id = /id="([^"]+)"/.exec(out)![1];
    expect(out).toContain(`for="${id}"`);
    expect(out).not.toContain('aria-label');
  });

  it('groups radios in a fieldset with one picked', () => {
    const out = html(<RadioGroup label="Paper size" value="a4" onChange={() => {}} options={[{ value: 'a4', label: 'A4' }, { value: 'letter', label: 'Letter' }]} />);
    expect(out).toContain('<fieldset');
    expect(out).toContain('<legend class="cn-label">Paper size</legend>');
    expect(out.match(/checked=""/g)).toHaveLength(1);
  });

  it('labels the search box and shows clear only with text', () => {
    expect(html(<SearchField label="Search tasks" value="" onChange={() => {}} onClear={() => {}} />)).not.toContain('Clear search');
    const out = html(<SearchField label="Search tasks" value="milk" onChange={() => {}} onClear={() => {}} />);
    expect(out).toContain('aria-label="Search tasks"');
    expect(out).toContain('aria-label="Clear search"');
  });

  it('labels a copy field and keeps it read-only', () => {
    const out = html(<CopyField label="Invite link" value="https://example.com/i/abc" />);
    expect(out).toContain('readOnly=""');
    expect(out).toContain('>Copy<');
  });

  it('announces the save state', () => {
    expect(html(<SaveStatus state="saving" />)).toContain('role="status"');
    expect(html(<SaveStatus state="error" words={{ error: 'Offline' }} />)).toContain('Offline');
  });
});

describe('overlays', () => {
  it('renders a closed menu button', () => {
    const out = html(<Menu label="More" iconOnly items={[{ id: 'a', label: 'Rename', onSelect: () => {} }]} />);
    expect(out).toContain('aria-haspopup="menu"');
    expect(out).toContain('aria-expanded="false"');
    expect(out).toContain('aria-label="More"');
    expect(out).not.toContain('role="menu"');
  });

  it('links each tab to the one panel', () => {
    const out = html(
      <Tabs label="Settings" value="b" onChange={() => {}} tabs={[{ value: 'a', label: 'General', content: 'A' }, { value: 'b', label: 'Account', count: 2, content: 'B body' }]} />,
    );
    expect(out).toContain('role="tablist"');
    expect(out.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(out).toContain('B body');
    expect(out).not.toContain('>A<');
  });

  it('starts a confirm on the safe choice', () => {
    const out = html(<ConfirmDialog open={false} onClose={() => {}} onConfirm={() => {}} title="Delete this?" confirmLabel="Delete" tone="danger">It cannot be undone.</ConfirmDialog>);
    expect(out).toContain('role="alertdialog"');
    expect(out).toMatch(/data-autofocus="true"[^>]*>Cancel</);
    expect(out).toContain('cn-btn-danger');
  });

  it('lists commands as options of a combobox', () => {
    const out = html(<CommandMenu open={false} onClose={() => {}} groups={[{ id: 'g', label: 'Actions', commands: [{ id: 'new', label: 'New item', keys: ['N'], onSelect: () => {} }] }]} />);
    expect(out).toContain('role="combobox"');
    expect(out).toContain('role="option"');
    expect(out).toContain('aria-selected="true"');
  });

  it('marks the current tab bar place', () => {
    const out = html(<TabBar><TabBarItem icon="home" href="#/" current>Home</TabBarItem></TabBar>);
    expect(out).toContain('<nav class="cn-tabbar" aria-label="Main">');
    expect(out).toContain('aria-current="page"');
  });
});

describe('data', () => {
  it('gives the meter a value for screen readers', () => {
    const out = html(<Meter value={3} max={4} label="Done this week" />);
    expect(out).toContain('role="meter"');
    expect(out).toContain('aria-valuetext="3 of 4"');
    expect(out).toContain('width:75.0%');
  });

  it('keeps the bar chart numbers in a table', () => {
    const out = html(<BarChart label="Per day" data={[{ label: 'Monday', short: 'M', value: 2 }, { label: 'Tuesday', short: 'T', value: 4 }]} />);
    expect(out).toContain('<caption>Per day</caption>');
    expect(out).toContain('height:50%');
    expect(out).toContain('<th scope="row">Tuesday</th><td>4</td>');
  });

  it('marks the current step and checks earlier ones', () => {
    const out = html(<Steps label="Review" steps={['One', 'Two', 'Three']} current={1} />);
    expect(out).toContain('aria-current="step"');
    expect(out).toContain('(done)');
  });

  it('renders stats, loading and conversation pieces', () => {
    expect(html(<Stat label="Done" value={12} accent />)).toContain('data-accent="true"');
    expect(html(<Spinner label="Loading" />)).toContain('aria-label="Loading"');
    expect(html(<Spinner />)).toContain('aria-hidden="true"');
    expect(html(<Skeleton lines={3} />).match(/cn-skeleton"/g)).toHaveLength(3);
    expect(html(<Bubble from="mine" initials="Y" author="You">Hi</Bubble>)).toContain('You: ');
    expect(html(<Suggestion title="Add a skill" outcome="Added" actions={<button>Add</button>} />)).not.toContain('<button>');
  });

  it('disables moves past the ends', () => {
    const out = html(<ReorderButtons name="Acme" index={0} count={2} onMove={() => {}} onRemove={() => {}} />);
    expect(out).toMatch(/disabled=""[^>]*aria-label="Move Acme up"|aria-label="Move Acme up"[^>]*disabled=""/);
    expect(out).toContain('Delete Acme');
  });
});
