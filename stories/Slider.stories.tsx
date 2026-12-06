import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type FormEvent } from 'react';
import { Button, Inline, ProgressRing, SaveStatus, Slider, Stack } from '../src/index.js';

const meta = {
  title: 'Controls/Slider',
  component: Slider,
  parameters: {
    docs: {
      description: {
        component:
          'Labelled horizontal single-value slider built on React Aria hooks and React Stately state. Arrow keys step, Home/End jump to bounds, and PageUp/PageDown move by the Stately page step. Always a slider, never a scrub field. Forms submit the raw numeric input value independently of formatValue.',
      },
    },
  },
  argTypes: {
    formatValue: { control: false },
    onChange: { control: false },
    onChangeEnd: { control: false },
  },
} satisfies Meta<typeof Slider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  args: {
    label: 'Playback volume',
    min: 0,
    max: 100,
    step: 5,
    defaultValue: 65,
    showValue: true,
    disabled: false,
    readOnly: false,
    description: 'Applies to audio played in this workspace.',
  },
  render: (args) => (
    <div style={{ maxWidth: 420 }}>
      <Slider {...args} formatValue={(v) => `${v}%`} />
    </div>
  ),
};

export function StateMatrix() {
  return (
    <Stack gap={7} style={{ maxWidth: 760 }}>
      <h1 className="cn-display cn-h1">Slider states</h1>
      <p className="cn-soft">
        Explicit eight-state applicability matrix. Interactive rows use live sliders so keyboard, pointer, and focus behavior can be inspected directly.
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
            <td style={{ minWidth: 260 }}>
              <Slider label="Default level" defaultValue={45} formatValue={(v) => `${v}%`} />
            </td>
            <td>Resting editable slider with label, synced output, rail, accent fill, and knob.</td>
          </tr>
          <tr>
            <td>Hover</td>
            <td style={{ minWidth: 260 }}>
              <Slider label="Hover the thumb" defaultValue={60} formatValue={(v) => `${v}%`} />
            </td>
            <td>Hovering the editable thumb adds a soft accent halo and subtle scale; suppressed on disabled and read-only sliders.</td>
          </tr>
          <tr>
            <td>Focus-visible</td>
            <td style={{ minWidth: 260 }}>
              <Slider label="Tab to focus" defaultValue={0} formatValue={(v) => `${v}%`} />
            </td>
            <td>Tab or label click focuses the native range input and draws the warm unclipped focus ring, even at min or max.</td>
          </tr>
          <tr>
            <td>Pressed</td>
            <td style={{ minWidth: 260 }}>
              <Slider label="Drag or press track" defaultValue={50} formatValue={(v) => `${v}%`} />
            </td>
            <td>Pointer drag or track press fills the knob with the brand accent and keeps focus on the thumb.</td>
          </tr>
          <tr>
            <td>Selected / open / current</td>
            <td>Not applicable</td>
            <td>A continuous numeric slider holds a scalar quantity; it has no discrete selection state or popup surface.</td>
          </tr>
          <tr>
            <td>Disabled</td>
            <td style={{ minWidth: 260 }}>
              <Slider label="Disabled limit" defaultValue={35} disabled formatValue={(v) => `${v}%`} />
            </td>
            <td>Muted tokens retain 4.5:1 text contrast; skipped in tab order and omitted from form submission.</td>
          </tr>
          <tr>
            <td>Read-only</td>
            <td style={{ minWidth: 260 }}>
              <Slider label="Read-only policy" defaultValue={70} readOnly formatValue={(v) => `${v}%`} />
            </td>
            <td>Neutral fill and knob; remains focusable (aria-readonly=&quot;true&quot;) and submitted in FormData, while blocking edits.</td>
          </tr>
          <tr>
            <td>Invalid</td>
            <td style={{ minWidth: 260 }}>
              <Slider
                label="Budget cap"
                min={10}
                max={200}
                step={10}
                defaultValue={180}
                formatValue={(v) => `$${v}`}
                error="Exceeds the $150 monthly allowance."
              />
            </td>
            <td>Visible danger message described by the input, aria-invalid=&quot;true&quot;, and danger-colored fill and knob border.</td>
          </tr>
        </tbody>
      </table>
    </Stack>
  );
}

export function DataStates() {
  const [savedValue, setSavedValue] = useState(72);
  return (
    <Stack gap={7} style={{ maxWidth: 520 }}>
      <h1 className="cn-display cn-h1">Slider data states</h1>

      <Stack gap={2}>
        <h2 className="cn-display cn-h2">Empty (not applicable)</h2>
        <p className="cn-soft">
          A slider always represents a finite number clamped within its min/max bounds. Omit the slider until a value and range are known.
        </p>
      </Stack>

      <Stack gap={3}>
        <h2 className="cn-display cn-h2">Loading</h2>
        <Inline gap={3}>
          <ProgressRing value={2} max={3} size={22} label="Loading quota settings" />
          <span className="cn-small cn-muted">Loading current workspace limits…</span>
        </Inline>
        <Slider label="Concurrent jobs" min={1} max={20} defaultValue={4} disabled />
      </Stack>

      <Stack gap={3}>
        <h2 className="cn-display cn-h2">Error</h2>
        <Slider
          label="Retention window"
          min={7}
          max={365}
          step={1}
          defaultValue={365}
          formatValue={(v) => `${v} days`}
          description="Days before archived records are purged."
          error="Maximum allowed retention on the current plan is 180 days."
        />
      </Stack>

      <Stack gap={3}>
        <h2 className="cn-display cn-h2">Populated / success</h2>
        <Slider
          label="Alert threshold"
          min={0}
          max={100}
          step={1}
          value={savedValue}
          onChange={setSavedValue}
          formatValue={(v) => `${v}%`}
          description="Sends a digest when utilization passes this level."
        />
        <SaveStatus state="saved" />
      </Stack>

      <Stack gap={3}>
        <h2 className="cn-display cn-h2">Long content</h2>
        <Slider
          label="Maximum concurrent background synchronization workers allocated per geographic region"
          min={0}
          max={100}
          step={5}
          defaultValue={45}
          formatValue={(v) => `${v} active synchronization workers across primary and backup clusters`}
          description="Long labels, formatted readings, and helper text wrap cleanly without clipping or horizontal scroll."
        />
      </Stack>
    </Stack>
  );
}

export function ControlledAndBounds() {
  const [gain, setGain] = useState(1.25);
  const [temp, setTemp] = useState(21);
  return (
    <Stack gap={6} style={{ maxWidth: 440 }}>
      <h1 className="cn-display cn-h1">Controlled, nonzero min, and decimal steps</h1>
      <Slider
        label="Input gain"
        min={0.5}
        max={2.5}
        step={0.25}
        value={gain}
        onChange={setGain}
        formatValue={(v) => `${v.toFixed(2)} dB`}
        description="Decimal 0.25 step from 0.50 to 2.50."
      />
      <Inline gap={3}>
        <Button size="sm" onClick={() => setGain(0.5)}>
          Min (0.50)
        </Button>
        <Button size="sm" onClick={() => setGain(1.5)}>
          Mid (1.50)
        </Button>
        <Button size="sm" onClick={() => setGain(2.5)}>
          Max (2.50)
        </Button>
      </Inline>
      <Slider
        label="Target temperature"
        min={16}
        max={30}
        step={1}
        value={temp}
        onChange={setTemp}
        formatValue={(v) => `${v}°C`}
        description="Nonzero minimum (16°C to 30°C)."
      />
    </Stack>
  );
}

export function FormSerialization() {
  const [submitted, setSubmitted] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSubmitted(JSON.stringify(Object.fromEntries(data.entries())));
  }

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 440 }}>
      <Stack gap={5}>
        <h1 className="cn-display cn-h1">Form serialization and reset</h1>
        <p className="cn-soft">
          Display labels are formatted for people, while native FormData submits raw numeric values. Disabled fields are omitted; read-only fields stay submitted.
        </p>
        <Slider
          label="Monthly cap"
          name="monthlyCap"
          min={25}
          max={250}
          step={25}
          defaultValue={100}
          formatValue={(v) => `$${v} / month`}
        />
        <Slider
          label="Minimum reserve (read-only)"
          name="reserve"
          min={0}
          max={100}
          defaultValue={20}
          readOnly
          formatValue={(v) => `${v}%`}
        />
        <Slider
          label="Omitted when disabled"
          name="disabledCap"
          min={0}
          max={100}
          defaultValue={50}
          disabled
        />
        <Inline gap={3}>
          <Button type="submit" variant="primary">
            Inspect FormData
          </Button>
          <Button type="reset" onClick={() => setSubmitted(null)}>
            Reset form
          </Button>
        </Inline>
        {submitted ? (
          <p className="cn-small">
            Submitted payload: <code>{submitted}</code>
          </p>
        ) : null}
      </Stack>
    </form>
  );
}

export function RightToLeft() {
  return (
    <Stack gap={4} style={{ maxWidth: 440 }}>
      <div dir="rtl">
        <Stack gap={5}>
          <h1 className="cn-display cn-h1">اتجاه من اليمين إلى اليسار</h1>
          <Slider
            label="مستوى الصوت"
            min={0}
            max={100}
            step={5}
            defaultValue={35}
            formatValue={(v) => `${v}%`}
            description="السهم الأيسر يزيد القيمة والسهم الأيمن ينقصها."
          />
        </Stack>
      </div>
      <p className="cn-small cn-muted">
        In RTL, ArrowLeft increments, ArrowRight decrements, and the accent fill grows from the right edge.
      </p>
    </Stack>
  );
}

export function Density() {
  return (
    <Stack gap={6} style={{ maxWidth: 440 }}>
      <div data-density="comfortable">
        <Slider label="Comfortable density (40px desktop track)" defaultValue={60} formatValue={(v) => `${v}%`} />
      </div>
      <div data-density="compact">
        <Slider label="Compact density (32px desktop track, 44px phone/touch)" defaultValue={60} formatValue={(v) => `${v}%`} />
      </div>
    </Stack>
  );
}
