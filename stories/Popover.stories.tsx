import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useRef, useState } from 'react';
import { useOverlayTriggerState } from 'react-stately/useOverlayTriggerState';
import {
  Button,
  CheckboxField,
  Dialog,
  Inline,
  Notice,
  Popover,
  PopoverSurface,
  Spinner,
  Stack,
  TextField,
} from '../src/index.js';

const meta = {
  title: 'Feedback/Popover',
  component: Popover<HTMLButtonElement>,
  parameters: {
    docs: {
      description: {
        component:
          'Anchored interactive modal dialog panel for short forms, filters, links, or secondary actions. Enter or Space opens; Tab and Shift+Tab stay contained; Escape or an outside press closes and restores focus to the trigger. Use Tooltip for noninteractive help, Menu for action lists, Dialog or Drawer for longer tasks, and PopoverSurface for combobox listboxes (nonmodal) or date calendars (modal with self-managed focus).',
      },
    },
  },
} satisfies Meta<typeof Popover<HTMLButtonElement>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  args: {
    title: 'Filter items',
    placement: 'bottom start',
    trigger: (props, ref) => (
      <Button style={{ minHeight: 44, minWidth: 44 }} {...props} ref={ref}>
        Filters
      </Button>
    ),
    children: (close) => (
      <Stack gap={4}>
        <TextField label="Keyword" placeholder="Search by name" />
        <CheckboxField label="Only active items" />
        <Inline justify="end" gap={3}>
          <Button onClick={close}>Cancel</Button>
          <Button variant="primary" onClick={close}>
            Apply
          </Button>
        </Inline>
      </Stack>
    ),
  },
  render: (args) => (
    <div style={{ padding: 'var(--cn-space-8)' }}>
      <Popover {...args} />
    </div>
  ),
};

export function StateMatrix() {
  return (
    <Stack gap={7} style={{ maxWidth: 760 }}>
      <h1 className="cn-display cn-h1">Popover states</h1>
      <p className="cn-soft">
        Explicit eight-state applicability matrix. States that belong to inputs rather than a floating
        dialog container are documented rather than invented.
      </p>
      <table className="cn-table">
        <thead>
          <tr>
            <th>State</th>
            <th>Try it</th>
            <th>Behavior</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Default</td>
            <td>
              <Popover
                title="View options"
                trigger={(p, r) => (
                  <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>
                    Options
                  </Button>
                )}
              >
                <p className="cn-small cn-soft">Panel starts closed with aria-expanded=&quot;false&quot;.</p>
              </Popover>
            </td>
            <td>Named button trigger; panel is unmounted while closed.</td>
          </tr>
          <tr>
            <td>Hover</td>
            <td>
              <Popover
                title="Hover check"
                trigger={(p, r) => (
                  <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>
                    Hover trigger
                  </Button>
                )}
              >
                <p className="cn-small cn-soft">Opened by click or keyboard, never by hover alone.</p>
              </Popover>
            </td>
            <td>Trigger shows its normal hover surface; popover does not open on hover.</td>
          </tr>
          <tr>
            <td>Focus-visible</td>
            <td>
              <Popover
                title="Keyboard focus"
                trigger={(p, r) => (
                  <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>
                    Tab here
                  </Button>
                )}
              >
                <TextField label="Filter" placeholder="Tab stays inside" />
              </Popover>
            </td>
            <td>
              Warm focus ring on the trigger while closed, and on the panel or active inner control while
              open. Escape returns focus to this button.
            </td>
          </tr>
          <tr>
            <td>Pressed</td>
            <td>
              <Popover
                title="Toggle panel"
                trigger={(p, r) => (
                  <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>
                    Press here
                  </Button>
                )}
              >
                {(close) => <Button onClick={close}>Done</Button>}
              </Popover>
            </td>
            <td>Clicking or pressing Enter/Space toggles the anchored dialog panel.</td>
          </tr>
          <tr>
            <td>Selected / open / current</td>
            <td>
              <Popover
                title="Open example"
                placement="bottom start"
                trigger={(p, r) => (
                  <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>
                    Open panel
                  </Button>
                )}
              >
                <p className="cn-small cn-soft">
                  While open, aria-expanded is true and aria-controls points to this dialog.
                </p>
              </Popover>
            </td>
            <td>
              Open applies. Selected and current do not apply to a dialog container; interactive controls
              inside carry their own selection state.
            </td>
          </tr>
          <tr>
            <td>Disabled</td>
            <td>
              <Button style={{ minHeight: 44, minWidth: 44 }} disabled>
                Share settings
              </Button>
            </td>
            <td>
              Natively disabled trigger cannot open the popover. Explain why in visible text beside the
              control so keyboard and touch users can read it.
            </td>
          </tr>
          <tr>
            <td>Read-only</td>
            <td>Not applicable</td>
            <td>
              A popover is a floating container, not an editable value. Place read-only fields inside the
              panel when needed.
            </td>
          </tr>
          <tr>
            <td>Invalid</td>
            <td>Not applicable</td>
            <td>
              The popover shell does not validate input. Forms inside show their own field errors and
              danger notices.
            </td>
          </tr>
        </tbody>
      </table>
      <div>
        <Button style={{ minHeight: 44, minWidth: 44 }} disabled>
          Export options
        </Button>
        <p className="cn-small cn-muted">
          Select at least one row before exporting. Disabled reasons stay visible outside any popup.
        </p>
      </div>
    </Stack>
  );
}

export function DataStates() {
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(false);

  return (
    <Stack gap={7} style={{ maxWidth: 680 }}>
      <h1 className="cn-display cn-h1">Popover data states</h1>
      <Inline gap={4}>
        <Popover
          title="Saved filters"
          trigger={(p, r) => (
            <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>
              Empty
            </Button>
          )}
        >
          {(close) => (
            <Stack gap={4}>
              <p className="cn-small cn-soft">No saved filters yet. Create one to reuse it here.</p>
              <Button variant="primary" onClick={close}>
                Create filter
              </Button>
            </Stack>
          )}
        </Popover>

        <Popover
          title="Recent activity"
          trigger={(p, r) => (
            <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>
              Loading
            </Button>
          )}
        >
          <Inline gap={3} align="center">
            <Spinner />
            <span className="cn-small cn-soft">Loading recent items…</span>
          </Inline>
        </Popover>

        <Popover
          title="Sync details"
          trigger={(p, r) => (
            <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>
              Error
            </Button>
          )}
        >
          {(close) => (
            <Stack gap={4}>
              <Notice tone="danger" title="Could not load settings">
                Check your connection and try again.
              </Notice>
              <Inline justify="end" gap={3}>
                <Button onClick={close}>Close</Button>
                <Button variant="primary" onClick={close}>
                  Retry
                </Button>
              </Inline>
            </Stack>
          )}
        </Popover>

        <Popover
          title="Quick note"
          trigger={(p, r) => (
            <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>
              Populated
            </Button>
          )}
        >
          {(close) => (
            <Stack gap={4}>
              {saved ? (
                <Notice tone="success" title="Saved">
                  Your note was stored for this view.
                </Notice>
              ) : null}
              <TextField
                label="Note"
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  setSaved(false);
                }}
                placeholder="Add a short reminder"
                autoFocus
              />
              <Inline justify="end" gap={3}>
                <Button onClick={close}>Cancel</Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    setSaved(true);
                  }}
                >
                  Save note
                </Button>
              </Inline>
            </Stack>
          )}
        </Popover>

        <Popover
          title="Long checklist"
          trigger={(p, r) => (
            <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>
              Long content
            </Button>
          )}
        >
          {(close) => (
            <Stack gap={3}>
              <p className="cn-small cn-soft">
                Long content scrolls inside the viewport-bounded panel without clipping focus rings.
              </p>
              {Array.from({ length: 16 }, (_, i) => (
                <CheckboxField key={i} label={`Display column ${i + 1}`} defaultChecked={i < 4} />
              ))}
              <Inline justify="end">
                <Button variant="primary" onClick={close}>
                  Done
                </Button>
              </Inline>
            </Stack>
          )}
        </Popover>
      </Inline>
    </Stack>
  );
}

export function Controlled() {
  const [open, setOpen] = useState(false);
  return (
    <Stack gap={5}>
      <p className="cn-soft">
        Controlled visibility: the parent owns open state and honors dismissal from Escape, outside
        press, and the close button.
      </p>
      <Inline gap={4} align="center">
        <Popover
          open={open}
          onOpenChange={setOpen}
          title="Controlled panel"
          trigger={(p, r) => (
            <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>
              Toggle controlled
            </Button>
          )}
        >
          <p className="cn-small cn-soft">This panel is controlled by React state.</p>
          <Button variant="primary" onClick={() => setOpen(false)}>
            Close from inside
          </Button>
        </Popover>
        <span className="cn-small">Panel is {open ? 'open' : 'closed'}</span>
      </Inline>
    </Stack>
  );
}

export function NestedAndDialog() {
  const [dialogOpen, setDialogOpen] = useState(false);
  return (
    <Stack gap={6}>
      <h1 className="cn-display cn-h1">Nested popovers and native dialog host</h1>
      <p className="cn-soft">
        Nested overlays dismiss top-first and restore focus one layer at a time. Inside a native modal
        dialog, the popover portals into the dialog&apos;s top layer so Escape closes the popover before
        the dialog.
      </p>
      <Inline gap={4}>
        <Popover
          title="Outer panel"
          trigger={(p, r) => (
            <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>
              Open nested popovers
            </Button>
          )}
        >
          <p className="cn-small cn-soft">Open a second popover from inside this one.</p>
          <Popover
            title="Inner panel"
            placement="right top"
            trigger={(p, r) => (
              <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>
                Open inner panel
              </Button>
            )}
          >
            {(close) => (
              <Stack gap={3}>
                <p className="cn-small cn-soft">Press Escape to close only this inner panel.</p>
                <Button variant="primary" onClick={close}>
                  Close inner
                </Button>
              </Stack>
            )}
          </Popover>
        </Popover>

        <Button style={{ minHeight: 44, minWidth: 44 }} onClick={() => setDialogOpen(true)}>
          Open inside Dialog
        </Button>
      </Inline>

      {dialogOpen ? (
        <Dialog title="Settings dialog" onClose={() => setDialogOpen(false)}>
          <Stack gap={4}>
            <p className="cn-soft">
              Open the popover below, then press Escape once to close only the popover.
            </p>
            <Popover
              title="Dialog popover"
              trigger={(p, r) => (
                <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>
                  More options
                </Button>
              )}
            >
              <TextField label="Custom value" placeholder="Type here" />
            </Popover>
          </Stack>
        </Dialog>
      ) : null}
    </Stack>
  );
}

export function ViewportEdges() {
  return (
    <Stack gap={6}>
      <h1 className="cn-display cn-h1">Viewport collision and scroll escape</h1>
      <p className="cn-soft">
        A popover near a viewport edge flips to stay in view and escapes clipping scroll containers.
      </p>
      <div
        style={{
          overflow: 'auto',
          height: 160,
          padding: 'var(--cn-space-6)',
          background: 'var(--cn-surface-sunk)',
          borderRadius: 'var(--cn-radius-md)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Popover
            placement="right"
            title="Edge-aware panel"
            trigger={(p, r) => (
              <Button style={{ minHeight: 44, minWidth: 44 }} {...p} ref={r}>
                Open near edge
              </Button>
            )}
          >
            <p className="cn-small cn-soft">
              This panel flips away from the viewport edge and stays readable at desktop and phone
              widths.
            </p>
          </Popover>
        </div>
        <div style={{ height: 360 }} />
      </div>
    </Stack>
  );
}

function CalendarPreview({ onPick }: { onPick: (day: number) => void }) {
  const activeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    activeRef.current?.focus();
  }, []);
  return (
    <div role="grid" aria-label="Sample month" style={{ padding: 'var(--cn-space-5)' }}>
      <Inline gap={2}>
        {[14, 15, 16, 17].map((day) => (
          <Button
            key={day}
            ref={day === 15 ? activeRef : undefined}
            variant={day === 15 ? 'primary' : 'secondary'}
            style={{ minHeight: 44, minWidth: 44 }}
            onClick={() => onPick(day)}
          >
            {day}
          </Button>
        ))}
      </Inline>
    </div>
  );
}

export function ReusableSurfaces() {
  const inputRef = useRef<HTMLInputElement>(null);
  const comboState = useOverlayTriggerState({});
  const [query, setQuery] = useState('');
  const options = ['Apricot', 'Blueberry', 'Cedar', 'Fig'].filter((o) =>
    o.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const dateRef = useRef<HTMLButtonElement>(null);
  const dateState = useOverlayTriggerState({});
  const [day, setDay] = useState<number>(15);

  return (
    <Stack gap={7} style={{ maxWidth: 640 }}>
      <h1 className="cn-display cn-h1">Reusable PopoverSurface contracts</h1>
      <p className="cn-soft">
        Combobox consumes a nonmodal surface so the input retains focus; DatePicker consumes a modal
        surface whose calendar manages its own initial focus.
      </p>

      <Stack gap={3}>
        <label className="cn-label" htmlFor="combo-demo">
          Nonmodal listbox surface (input retains focus)
        </label>
        <input
          id="combo-demo"
          ref={inputRef}
          className="cn-input"
          role="combobox"
          aria-expanded={comboState.isOpen}
          value={query}
          placeholder="Type to filter options"
          onFocus={() => comboState.open()}
          onClick={() => comboState.open()}
          onChange={(e) => {
            setQuery(e.target.value);
            comboState.open();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') comboState.close();
          }}
        />
        <PopoverSurface
          triggerRef={inputRef}
          state={comboState}
          modal={false}
          matchTriggerWidth
          role="listbox"
          aria-label="Choices"
        >
          <div style={{ padding: 'var(--cn-space-1)' }}>
            {options.length ? (
              options.map((item) => (
                <button
                  key={item}
                  type="button"
                  role="option"
                  aria-selected={query === item}
                  className="cn-menu-item"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setQuery(item);
                    comboState.close();
                  }}
                >
                  {item}
                </button>
              ))
            ) : (
              <p className="cn-small cn-muted" style={{ padding: 'var(--cn-space-3)', margin: 0 }}>
                No matching choices.
              </p>
            )}
          </div>
        </PopoverSurface>
      </Stack>

      <Stack gap={3} align="start">
        <Button
          ref={dateRef}
          style={{ minHeight: 44, minWidth: 44 }}
          onClick={() => dateState.toggle()}
        >
          Modal calendar surface (Day {day})
        </Button>
        <PopoverSurface
          triggerRef={dateRef}
          state={dateState}
          modal
          role="dialog"
          aria-label="Choose day"
        >
          <CalendarPreview
            onPick={(picked) => {
              setDay(picked);
              dateState.close();
            }}
          />
        </PopoverSurface>
      </Stack>
    </Stack>
  );
}
