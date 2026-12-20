import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type FormEvent } from 'react';
import { Button, DatePicker, Inline, ProgressRing, SaveStatus, Stack, fromIsoDate, toIsoDate } from '../src/index.js';

const meta = {
  title: 'Controls/DatePicker',
  component: DatePicker,
  parameters: {
    docs: {
      description: {
        component:
          'Labelled single calendar date field built on React Aria date picker hooks. People type into real day, month and year segments (Left/Right move, Up/Down change a segment) or open the calendar with the button or Alt+ArrowDown. The value is a date-only ISO string (`YYYY-MM-DD`), so it never shifts across time zones. No natural-language parsing and no scrub field.',
      },
    },
  },
  argTypes: {
    onChange: { control: false },
    onOpenChange: { control: false },
    locale: { control: 'select', options: [undefined, 'en-US', 'en-GB', 'de-DE', 'fr-FR', 'ja-JP', 'ar-EG'] },
  },
} satisfies Meta<typeof DatePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  args: {
    label: 'Start date',
    defaultValue: '2024-02-29',
    min: '2024-01-01',
    max: '2025-12-31',
    locale: 'en-US',
    required: false,
    disabled: false,
    readOnly: false,
    description: 'The first day the plan applies.',
  },
  render: (args) => (
    <div style={{ maxWidth: 360 }}>
      <DatePicker {...args} />
    </div>
  ),
};

const cell = { minWidth: 260 };

export function StateMatrix() {
  return (
    <Stack gap={7} style={{ maxWidth: 820 }}>
      <h1 className="cn-display cn-h1">DatePicker states</h1>
      <p className="cn-soft">
        Explicit eight-state applicability matrix. Every row uses a live field so typing, hover, focus and the calendar can be tried directly.
      </p>
      <table className="cn-table">
        <thead>
          <tr>
            <th>State</th>
            <th>Example</th>
            <th>Behavior</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Default</td>
            <td style={cell}>
              <DatePicker label="Default date" locale="en-US" defaultValue="2024-05-15" />
            </td>
            <td>Bordered field with month, day and year segments and the calendar button.</td>
          </tr>
          <tr>
            <td>Hover</td>
            <td style={cell}>
              <DatePicker label="Hover the field" locale="en-US" defaultValue="2024-05-15" />
            </td>
            <td>The field border darkens and the calendar button gets a soft tint. Suppressed when disabled or read-only.</td>
          </tr>
          <tr>
            <td>Focus-visible</td>
            <td style={cell}>
              <DatePicker label="Tab into the field" locale="en-US" defaultValue="2024-05-15" />
            </td>
            <td>The focused segment fills with the accent and the field draws the warm focus ring. Calendar days and buttons show the warm ring too.</td>
          </tr>
          <tr>
            <td>Pressed</td>
            <td style={cell}>
              <DatePicker label="Press the calendar button" locale="en-US" defaultValue="2024-05-15" />
            </td>
            <td>The calendar button and day cells show the accent tint while pressed.</td>
          </tr>
          <tr>
            <td>Selected / open / current</td>
            <td style={cell}>See the Open calendar story</td>
            <td>The open calendar fills the selected day with the accent and outlines today. The button stays tinted while the calendar is open.</td>
          </tr>
          <tr>
            <td>Disabled</td>
            <td style={cell}>
              <DatePicker label="Disabled date" locale="en-US" defaultValue="2024-04-01" disabled />
            </td>
            <td>Muted text that keeps 4.5:1 contrast, skipped in tab order, calendar unavailable, left out of form data.</td>
          </tr>
          <tr>
            <td>Read-only</td>
            <td style={cell}>
              <DatePicker label="Read-only date" locale="en-US" defaultValue="2024-04-02" readOnly />
            </td>
            <td>Sunk background. Segments stay focusable and are read out, the value is submitted, nothing can change it and the calendar button is disabled.</td>
          </tr>
          <tr>
            <td>Invalid</td>
            <td style={cell}>
              <DatePicker label="Delivery date" locale="en-US" min="2024-03-10" defaultValue="2024-03-05" />
            </td>
            <td>Danger border, aria-invalid on every segment and a linked message: the built-in localized range message, or the app&apos;s own error.</td>
          </tr>
        </tbody>
      </table>
    </Stack>
  );
}

export const OpenCalendar: Story = {
  args: { label: 'Due date', locale: 'en-US', defaultValue: '2024-02-29', min: '2024-02-05', max: '2024-03-20', defaultOpen: true },
  render: (args) => (
    <div style={{ maxWidth: 360, minHeight: 460 }}>
      <DatePicker {...args} />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Open, selected and current states. Focus starts on the selected day. Arrows move by day and week, Page Up/Down by month, Shift+Page Up/Down by year. Enter selects, Escape closes without a change. Days before 5 February and after 20 March are unavailable.',
      },
    },
  },
};

export function DataStates() {
  const [loading, setLoading] = useState(true);
  return (
    <Stack gap={7} style={{ maxWidth: 520 }}>
      <h1 className="cn-display cn-h1">Data states</h1>
      <DatePicker label="Empty" locale="en-US" description="Placeholders show the locale's order (mm/dd/yyyy)." />
      <Stack gap={3}>
        <Inline gap={3}>
          {loading ? <ProgressRing value={4} max={10} size={20} label="Loading the saved date" /> : null}
          <Button size="sm" onClick={() => setLoading((l) => !l)}>
            {loading ? 'Finish loading' : 'Load again'}
          </Button>
        </Inline>
        <DatePicker
          label="Loading (owned by the parent)"
          locale="en-US"
          value={loading ? null : '2024-07-04'}
          disabled={loading}
          description="Loading is not a DatePicker state: the parent shows progress and keeps the field disabled until the date arrives."
        />
      </Stack>
      <DatePicker label="Error" locale="en-US" required error="Enter the date the contract starts." />
      <Stack gap={2}>
        <DatePicker label="Populated" locale="en-US" defaultValue="2024-02-29" />
        <SaveStatus state="saved" />
      </Stack>
      <div style={{ maxWidth: 300 }}>
        <DatePicker
          label="A long label for the date this record should be reviewed again by the whole team"
          locale="en-US"
          defaultValue="2024-12-31"
          description="Long hints and errors wrap across several lines on a narrow column without clipping the field or the calendar button."
          error="This review date falls on a public holiday in at least one of the team's regions, so pick another day."
        />
      </div>
    </Stack>
  );
}

export function BoundariesAndLeapDay() {
  return (
    <Stack gap={6} style={{ maxWidth: 520 }}>
      <h1 className="cn-display cn-h1">Boundaries</h1>
      <DatePicker
        label="Leap day"
        locale="en-US"
        defaultValue="2024-02-29"
        description="Up/Down on the year moves 29 February to 28 February in a common year once the field loses focus."
      />
      <DatePicker
        label="Impossible day"
        locale="en-US"
        defaultValue="2024-01-31"
        description="Change the month to February: 31 is shown while editing and constrained to the last real day when focus leaves the field. Nothing invalid reaches onChange."
      />
      <DatePicker label="Year boundary" locale="en-US" defaultValue="2024-12-31" description="Open the calendar and press ArrowRight to reach January 2025." />
      <DatePicker label="Within range" locale="en-US" min="2024-03-10" max="2024-03-20" defaultValue="2024-03-15" description="Allowed from 10 to 20 March 2024." />
      <DatePicker label="Before the minimum" locale="en-US" min="2024-03-10" defaultValue="2024-03-01" />
      <DatePicker label="After the maximum" locale="en-US" max="2024-03-20" defaultValue="2024-04-01" />
      <DatePicker label="Required" locale="en-US" required description="Marked aria-required; the app decides when to show its error." />
    </Stack>
  );
}

export function LocaleOrder() {
  return (
    <Stack gap={6} style={{ maxWidth: 520 }}>
      <h1 className="cn-display cn-h1">Locale order</h1>
      {[
        ['en-US', 'United States: month, day, year'],
        ['en-GB', 'United Kingdom: day, month, year'],
        ['de-DE', 'Germany: day, month, year with dots'],
        ['ja-JP', 'Japan: year, month, day'],
        ['ar-EG', 'Egypt: right to left with Arabic digits'],
      ].map(([locale, label]) => (
        <DatePicker key={locale} label={label!} locale={locale} defaultValue="2024-02-29" />
      ))}
    </Stack>
  );
}

export function ControlledAndTimeZones() {
  const [value, setValue] = useState<string | null>('2024-03-10');
  const asDate = value ? fromIsoDate(value) : null;
  return (
    <Stack gap={5} style={{ maxWidth: 520 }}>
      <h1 className="cn-display cn-h1">Controlled value</h1>
      <DatePicker label="Controlled date" locale="en-US" value={value} onChange={setValue} />
      <Inline gap={3}>
        <Button size="sm" onClick={() => setValue(toIsoDate(new Date()))}>
          Today
        </Button>
        <Button size="sm" onClick={() => setValue('2024-11-03')}>
          3 November 2024
        </Button>
        <Button size="sm" onClick={() => setValue(null)}>
          Clear
        </Button>
      </Inline>
      <p className="cn-soft">
        Value: <code>{JSON.stringify(value)}</code>. As a local Date: <code>{asDate ? asDate.toDateString() : 'null'}</code>. The value is a
        calendar date with no time or time zone, so it is the same day everywhere. Use <code>toIsoDate(date)</code> and{' '}
        <code>fromIsoDate(value)</code> to convert local Date objects without going through UTC.
      </p>
    </Stack>
  );
}

export function FormSerialization() {
  const [submitted, setSubmitted] = useState<string>('');
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))));
  };
  return (
    <form onSubmit={onSubmit} style={{ maxWidth: 520 }}>
      <Stack gap={5}>
        <DatePicker label="Starts" locale="en-US" name="starts" defaultValue="2024-02-29" />
        <DatePicker label="Fixed end" locale="en-US" name="ends" defaultValue="2024-12-31" readOnly />
        <DatePicker label="Locked" locale="en-US" name="locked" defaultValue="2024-06-01" disabled />
        <DatePicker label="Optional" locale="en-US" name="optional" />
        <Inline gap={3}>
          <Button type="submit" variant="primary">
            Submit
          </Button>
          <Button type="reset">Reset</Button>
        </Inline>
        <p className="cn-soft">
          Submitted: <code>{submitted || 'nothing yet'}</code>. Read-only fields are submitted, disabled fields are not, and empty fields submit an empty string.
        </p>
      </Stack>
    </form>
  );
}
