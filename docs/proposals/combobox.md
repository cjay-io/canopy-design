# Combobox (CANDES-61)

The proposal summary was posted to CANDES-61 before implementation. `Combobox` is a labelled, single-select, searchable field: people type to narrow a list and choose one option. It is built on React Aria's `useComboBox` and `useListBox` hooks with React Stately's `useComboBoxState`, and its listbox floats on the shared nonmodal `PopoverSurface`.

## When to use which

| Need | Use |
| --- | --- |
| A short fixed list (up to about ten options) where typing does not help | `Select` (native `<select>`) |
| One value from a long or searchable list (countries, people, projects), including results the app loads as people type | `Combobox` |
| Free text with no list | `TextField` |
| Jumping to a command, page or action from anywhere | `CommandMenu` |
| A list of commands under a button | `Menu` |

A Combobox commits a **value** (an option id). It is not a command palette: choosing an option never navigates or runs an action.

## Public API

```ts
interface ComboboxOption {
  id: string;            // stable key: selection, focus and form value follow it, never the position
  label: string;         // visible text; also the text the input shows once chosen and the filter text
  description?: string;  // optional second line, read as part of the option
  disabled?: boolean;    // shown, skipped by arrow keys, cannot be chosen
}

interface ComboboxProps {
  label: string;                         // visible label; names the input and the listbox
  options: ComboboxOption[];             // current options (or the app's current async results)
  value?: string | null;                 // controlled committed option id
  defaultValue?: string | null;          // uncontrolled initial option id
  onChange?: (value: string | null) => void;            // fires when the committed option changes
  inputValue?: string;                   // controlled input text
  defaultInputValue?: string;            // uncontrolled initial text (defaults to the chosen option's label)
  onInputChange?: (text: string, reason: 'type' | 'select' | 'reset') => void;
  filter?: 'contains' | 'startsWith' | 'none';          // default 'contains'; 'none' when the app filters (async)
  loading?: boolean;                     // app-owned: results are loading
  loadError?: ReactNode;                 // app-owned: loading failed; shown with a Retry button
  onRetry?: () => void;                  // Retry button handler (shown only with loadError)
  emptyMessage?: ReactNode;              // popup text when there are no options at all (default "No options")
  noMatchesMessage?: ReactNode;          // popup text when typing matches nothing (default "No matches")
  placeholder?: string;
  description?: ReactNode;               // hint linked with aria-describedby
  error?: ReactNode;                     // app-owned validation message; sets aria-invalid
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  name?: string;                         // hidden input submits the option id ('' when empty)
  form?: string;
  onOpenChange?: (open: boolean) => void;
  id?: string;
  className?: string;
}
```

### Selection versus typed text

- The committed value is always an option id or `null`. Arbitrary text is **not** accepted (`allowsCustomValue` is off): typed text is only a query.
- Choosing an option (Enter, Tab while an option is active, click or tap) commits its id and replaces the text with its label (`onInputChange(label, 'select')`).
- Leaving the field (Tab, blur, Escape, outside press) without choosing puts the text back to the committed option's label, or to empty when nothing is committed (`reason 'reset'`). The value never changes on blur.
- Emptying the input clears the value at once (`onChange(null)`).
- Canopy remembers the committed option's label, so the text stays right when the chosen option is no longer in `options` (filtered out by the server, removed, or not loaded yet). When the label first arrives later (a controlled `value` set before results load), the text fills in while the field is not focused.
- Both value and text may be controlled independently. A controlled parent must apply what `onChange` and `onInputChange` report.

### Async results (app-owned)

The app owns fetching: it listens to `onInputChange(text, 'type')`, sets `filter="none"`, `loading`, and replaces `options` with results. It must drop stale responses (a request id or `AbortController`); the story shows the pattern. Canopy guarantees that a late result never chooses the wrong option: the active option is tracked by id, and when a result replaces the list and the active option is gone, nothing is active, so Enter commits nothing new.

## Keyboard behavior and focus

Focus always stays in the input. The active option is identified with `aria-activedescendant`.

| Key | Behavior |
| --- | --- |
| Typing | Filters (or asks the app via `onInputChange`) and opens the list. |
| ArrowDown / ArrowUp | Opens the list on the first / last option, or moves the active option. Disabled options are skipped. |
| Enter | Commits the active option and closes. With no active option it resets the text (Enter on a closed list submits a surrounding form as usual). |
| Escape | Closes the list and resets the text to the committed option. A second Escape with an empty, closed field does nothing special. |
| Tab / Shift+Tab | Commits the active option if the list is open, then moves focus normally. |
| Home / End | While the list is open, jump to the first / last option (React Aria's listbox keys). While it is closed, move the text caret. |
| ArrowLeft / ArrowRight | Move the caret and clear the active option. |
| IME composition | Enter that confirms a composition (`isComposing`) is left to the input method and never commits an option. |

The chevron button opens the full list (unfiltered) for pointer and touch users. It is excluded from the Tab order, as in React Aria's pattern, and has the label "Show suggestions".

## Announcements

React Aria announces the result count when the list opens or changes and the selected option. Canopy adds a polite status region (kept visible to assistive technology while the popup hides the rest of the page) that says "Loading options", "No matches", "No options" or the load error.

## Validation and form behavior

- `required` sets `aria-required`; Canopy uses `validationBehavior: 'aria'`, so the app decides when to show `error`.
- `error` sets `aria-invalid` and renders under the field, linked with `aria-describedby`.
- `readOnly` keeps the input focusable and its value submitted but blocks typing and the popup. `disabled` removes it from the tab order and from form data.
- `name` renders a hidden input with the option id.

## Styling

Uses existing tokens only: `.cn-field`, `.cn-label`, `.cn-hint`, control heights (`--cn-density-control-h`), `--cn-edge`, `--cn-surface*`, `--cn-accent-soft` / `--cn-accent-ink` for the active option, `--cn-focus` warm ring, `--cn-danger` for invalid, and `PopoverSurface` for the popup. Under `(max-width: 720px), (pointer: coarse)` the input, chevron button, options and Retry button are at least 44px.

## State and data applicability

| State | Behavior and story |
| --- | --- |
| Default | Empty field with label and placeholder; closed. |
| Hover | Field border darkens; options highlight under the pointer. |
| Focus-visible | Warm focus ring around the field; the active option is highlighted (focus stays in the input). |
| Pressed | Chevron button and options show a pressed tint while pressed. |
| Selected / open / current | Open: `aria-expanded="true"`. Selected: chosen option shows a check and `aria-selected="true"`. Current does not apply. |
| Disabled | Whole field disabled; and individual disabled options shown but not choosable. |
| Read-only | Value shown and submitted, no typing or popup. |
| Invalid | `error` message, red border, `aria-invalid`. Required shown with `required`. |

Data states: empty options, no matches, loading, load error with Retry, populated, and long content (long labels wrap; long lists scroll inside the viewport-bounded popup).

## Verification contract

Real Chromium tests cover typing and filtering, arrow keys skipping disabled options, Enter / Escape / Tab, pointer choice, the chevron button, clearing, controlled value and text, option removal, async replacement with a late result, IME composition, required / invalid / read-only / disabled, form submission of the id, the status region staying exposed while open, 44px touch targets, and axe in light and dark across all six toolbar brands with the popup open. SSR and pack checks validate the public export.

Reference: [React Aria `useComboBox`](https://react-aria.adobe.com/ComboBox/useComboBox).

### Axe with the list open

While the list is open, React Aria hides the rest of the page from screen readers (`aria-hidden`), as its combobox pattern does. Tab closes the list before focus can reach those hidden fields, so open-state axe runs leave out `aria-hidden-focus` and check it again with the list closed; they also leave out `region`, since the list is portaled outside `<main>` (as in Popover). Every other rule runs in both states.
