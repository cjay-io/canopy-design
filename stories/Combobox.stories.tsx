import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button, Combobox, Stack, type ComboboxOption } from '../src/index.js';

const cities: ComboboxOption[] = [
  { id: 'amsterdam', label: 'Amsterdam' },
  { id: 'athens', label: 'Athens' },
  { id: 'berlin', label: 'Berlin' },
  { id: 'lisbon', label: 'Lisbon' },
  { id: 'london', label: 'London' },
  { id: 'lyon', label: 'Lyon', description: 'No departures this season', disabled: true },
  { id: 'madrid', label: 'Madrid' },
  { id: 'malmo', label: 'Malmö', description: 'Sweden' },
  { id: 'oslo', label: 'Oslo' },
  { id: 'paris', label: 'Paris' },
  { id: 'prague', label: 'Prague' },
  { id: 'vienna', label: 'Vienna' },
];

const meta = {
  title: 'Controls/Combobox',
  component: Combobox,
  parameters: {
    docs: {
      description: {
        component:
          'Labelled single-select searchable field built on React Aria combobox and listbox hooks, with its list on the shared nonmodal PopoverSurface. Typing filters, arrow keys move the active option (skipping disabled ones), Enter or Tab chooses it, and Escape closes and puts the chosen label back. Focus stays in the input. Only options can be chosen. Use Select for a short fixed list and CommandMenu to jump to commands.',
      },
    },
  },
  argTypes: {
    options: { control: false },
    onChange: { control: false },
    onInputChange: { control: false },
    onRetry: { control: false },
    filter: { control: 'inline-radio', options: ['contains', 'startsWith', 'none'] },
  },
} satisfies Meta<typeof Combobox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  args: {
    label: 'Departure city',
    options: cities,
    placeholder: 'Type a city',
    description: 'Where the trip starts.',
    filter: 'contains',
    required: false,
    disabled: false,
    readOnly: false,
    loading: false,
  },
  render: (args) => (
    <div style={{ maxWidth: 420 }}>
      <Combobox {...args} />
    </div>
  ),
};

const states: { state: string; example: ReactNode; behavior: ReactNode }[] = [
  {
    state: 'Default',
    example: <Combobox label="Default city" options={cities} placeholder="Type a city" />,
    behavior: 'Empty, closed field with its label and placeholder.',
  },
  {
    state: 'Hover',
    example: <Combobox label="Hover the field" options={cities} defaultValue="paris" />,
    behavior: 'The field border darkens and the chevron gets a soft background. In the open list, the option under the pointer becomes the active option.',
  },
  {
    state: 'Focus-visible',
    example: <Combobox label="Tab to focus" options={cities} />,
    behavior: 'The warm focus ring wraps the field. In the open list, the active option is tinted with the accent while focus stays in the input.',
  },
  {
    state: 'Pressed',
    example: <Combobox label="Press the chevron" options={cities} />,
    behavior: 'The chevron and an option show an accent tint and edge while pressed. The text input itself has no pressed state.',
  },
  {
    state: 'Selected / open / current',
    example: <Combobox label="Chosen city" options={cities} defaultValue="lisbon" />,
    behavior: (
      <>
        Open: <code>aria-expanded="true"</code> and the chevron stays tinted. Selected: the chosen option shows a check and <code>aria-selected="true"</code>. Current does not apply: a combobox holds a value, not a location.
      </>
    ),
  },
  {
    state: 'Disabled',
    example: (
      <Stack gap={5}>
        <Combobox label="Disabled city" options={cities} defaultValue="berlin" disabled />
        <Combobox label="Some options disabled" options={cities} placeholder="Try Lyon" />
      </Stack>
    ),
    behavior: 'The whole field leaves the tab order and form data. Disabled options (Lyon) are shown, skipped by arrow keys and cannot be chosen.',
  },
  {
    state: 'Read-only',
    example: <Combobox label="Read-only city" options={cities} defaultValue="madrid" readOnly name="readonly-city" />,
    behavior: 'Focusable and submitted, but no typing and no list.',
  },
  {
    state: 'Invalid',
    example: <Combobox label="Return city" options={cities} required error="Choose a city we fly from." />,
    behavior: (
      <>
        The app-owned error sets <code>aria-invalid</code>, turns the border red and is linked with <code>aria-describedby</code>. Required sets <code>aria-required</code>.
      </>
    ),
  },
];

export function StateMatrix() {
  return (
    <Stack gap={7} style={{ maxWidth: 560 }}>
      <h1 className="cn-display cn-h1">Combobox states</h1>
      <p className="cn-soft">
        Explicit eight-state applicability matrix. Each state is a live combobox, so hover, keyboard and focus can be tried directly.
      </p>
      {states.map(({ state, example, behavior }) => {
        const headingId = `state-${state.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
        return (
          <section key={state} aria-labelledby={headingId}>
            <Stack gap={4}>
              <h2 id={headingId} className="cn-h3" style={{ margin: 0 }}>
                {state}
              </h2>
              {example}
              <p className="cn-soft" style={{ margin: 0 }}>
                {behavior}
              </p>
            </Stack>
          </section>
        );
      })}
    </Stack>
  );
}

export const EmptyOptions: Story = {
  name: 'Data: empty options',
  args: { label: 'Project', options: [], emptyMessage: 'No projects yet. Create one first.', placeholder: 'Open the list' },
  render: (args) => (
    <div style={{ maxWidth: 420 }}>
      <Combobox {...args} />
    </div>
  ),
};

export const NoMatches: Story = {
  name: 'Data: no matches',
  args: { label: 'City', options: cities, defaultInputValue: 'Quito', noMatchesMessage: 'No cities match. Check the spelling.' },
  render: (args) => (
    <div style={{ maxWidth: 420 }}>
      <Combobox {...args} />
      <p className="cn-hint">Type in the field to see the no-matches message in the list.</p>
    </div>
  ),
};

export const Loading: Story = {
  name: 'Data: loading',
  args: { label: 'Customer', options: [], filter: 'none', loading: true, placeholder: 'Type to search' },
  render: (args) => (
    <div style={{ maxWidth: 420 }}>
      <Combobox {...args} />
    </div>
  ),
};

export const LoadError: Story = {
  name: 'Data: load error with retry',
  args: { label: 'Customer', options: [], filter: 'none', loadError: 'Could not load customers.' },
  render: function Render(args) {
    const [tries, setTries] = useState(0);
    return (
      <div style={{ maxWidth: 420 }}>
        <Combobox {...args} onRetry={() => setTries((n) => n + 1)} />
        <p className="cn-hint">Retries: {tries}</p>
      </div>
    );
  },
};

export const Populated: Story = {
  name: 'Data: populated',
  args: { label: 'City', options: cities, defaultValue: 'malmo', description: 'Options can carry a second line.' },
  render: (args) => (
    <div style={{ maxWidth: 420 }}>
      <Combobox {...args} />
    </div>
  ),
};

const longOptions: ComboboxOption[] = [
  {
    id: 'long',
    label: 'A shared workspace with an unusually long name that wraps onto a second line',
    description: 'Long labels wrap; they are never cut off.',
  },
  ...Array.from({ length: 40 }, (_, i) => ({ id: `w${i + 1}`, label: `Workspace ${i + 1}` })),
];

export const LongContent: Story = {
  name: 'Data: long content',
  args: {
    label: 'A field label long enough to wrap on a narrow phone screen without clipping',
    options: longOptions,
    defaultValue: 'long',
  },
  render: (args) => (
    <div style={{ maxWidth: 360 }}>
      <Combobox {...args} />
    </div>
  ),
};

const people = ['Ada', 'Alan', 'Alice', 'Amara', 'Ana', 'Anders', 'Bea', 'Bruno', 'Carmen', 'Chidi', 'Dana', 'Elif', 'Farid', 'Grace', 'Hana', 'Ivo', 'Jun', 'Kai', 'Lena', 'Mateo', 'Nia', 'Omar', 'Priya', 'Quinn', 'Rui', 'Sara', 'Tomas', 'Uma', 'Vera', 'Wen', 'Yara', 'Zoe'];

/** App-owned async results: load on typing, drop stale responses with a request id, and let people retry. */
export function AsyncResults() {
  const [results, setResults] = useState<ComboboxOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [value, setValue] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const request = useRef(0);

  const load = (text: string) => {
    const id = ++request.current;
    setLoading(true);
    setFailed(false);
    // Shorter queries answer later, so out-of-order answers happen; the request id drops them.
    const delay = 300 + Math.max(0, 4 - text.length) * 250;
    window.setTimeout(() => {
      if (id !== request.current) return;
      setLoading(false);
      if (text.toLowerCase() === 'error') {
        setFailed(true);
        return;
      }
      setResults(
        people
          .filter((name) => name.toLowerCase().includes(text.toLowerCase()))
          .map((name) => ({ id: name.toLowerCase(), label: name })),
      );
    }, delay);
  };

  useEffect(() => load(''), []);

  return (
    <Stack gap={4} style={{ maxWidth: 420 }}>
      <Combobox
        label="Assignee"
        options={results}
        filter="none"
        loading={loading}
        loadError={failed ? 'Could not load people.' : undefined}
        onRetry={() => load(query)}
        value={value}
        onChange={setValue}
        onInputChange={(text, reason) => {
          if (reason !== 'type') return;
          setQuery(text);
          load(text);
        }}
        description='Type "error" to see the load error.'
        placeholder="Search people"
      />
      <p className="cn-hint">Chosen id: {value ?? 'none'}</p>
    </Stack>
  );
}

/** Controlled value and text: the app can set and clear the value; the text follows. */
export function Controlled() {
  const [value, setValue] = useState<string | null>('vienna');
  const [text, setText] = useState('Vienna');
  return (
    <Stack gap={4} style={{ maxWidth: 420 }}>
      <Combobox
        label="Destination"
        options={cities}
        value={value}
        onChange={setValue}
        inputValue={text}
        onInputChange={(next) => setText(next)}
      />
      <div style={{ display: 'flex', gap: 'var(--cn-space-3)', flexWrap: 'wrap' }}>
        <Button size="sm" onClick={() => setValue('oslo')}>
          Choose Oslo
        </Button>
        <Button size="sm" onClick={() => setValue(null)}>
          Clear
        </Button>
      </div>
      <p className="cn-hint">
        Value: {value ?? 'none'} · Text: “{text}”
      </p>
    </Stack>
  );
}

/** Forms submit the option id through a hidden input. */
export function InAForm() {
  const [submitted, setSubmitted] = useState<string>('');
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))));
  };
  return (
    <form onSubmit={onSubmit} style={{ maxWidth: 420 }}>
      <Stack gap={5}>
        <Combobox label="From" name="from" options={cities} defaultValue="amsterdam" required />
        <Combobox label="To" name="to" options={cities} />
        <Combobox label="Fare class" name="fare" options={[{ id: 'standard', label: 'Standard' }]} defaultValue="standard" readOnly />
        <Button type="submit" variant="primary">
          Submit
        </Button>
        <p className="cn-hint">Submitted: {submitted || 'nothing yet'}</p>
      </Stack>
    </form>
  );
}
