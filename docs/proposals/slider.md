# Slider (CANDES-59)

The before-code proposal was posted on CANDES-59 before implementation. `Slider` is a labelled horizontal single-value field for picking a bounded numeric quantity. It is always a slider, never a scrub field. Multi-thumb range sliders can be proposed separately later.

## Public API and state ownership

`Slider` exports `Slider` and `SliderProps` from core (`@canopy-design/react`).

| Prop | Type | Default | Purpose |
| --- | --- | --- | --- |
| `label` | `string` | required | Visible field label that names the slider group and thumb input. |
| `min` | `number` | `0` | Lower bound of the slider range. |
| `max` | `number` | `100` | Upper bound of the slider range. |
| `step` | `number` | `1` | Step increment (supports integers and decimals). |
| `value` | `number` | — | Controlled numeric value; clamped and snapped to valid steps in `[min, max]`. |
| `defaultValue` | `number` | `min` | Initial value for uncontrolled usage; clamped and snapped in `[min, max]`. |
| `onChange` | `(value: number) => void` | — | Fires once per value change with the clamped, step-snapped number (never duplicates or out-of-range values). |
| `onChangeEnd` | `(value: number) => void` | — | Fires when a pointer drag, track press, or keyboard step finishes after changing the value. |
| `disabled` | `boolean` | `false` | Disables interaction, removes the thumb from tab order, and omits the input from form submission. |
| `readOnly` | `boolean` | `false` | Keeps the thumb focusable and included in form submission (`aria-readonly="true"`), while blocking all value edits. |
| `name` | `string` | — | Native input `name` for HTML form serialization. |
| `form` | `string` | — | Native input `form` attribute linking to an external `<form>` by id. |
| `id` | `string` | auto | Optional base id for the slider group and associated labels/descriptions. |
| `formatValue` | `(value: number) => string` | locale number format | Custom display formatter applied to both `<output>` and `aria-valuetext`. |
| `showValue` | `boolean` | `true` | Shows or hides the visible `<output>` reading (`aria-valuetext` stays synchronized either way). |
| `description` | `ReactNode` | — | Optional visible helper text linked to the range input via `aria-describedby`. |
| `error` | `ReactNode` | — | Optional visible validation error linked via `aria-describedby` and paired with `aria-invalid="true"`. |
| `className` | `string` | — | Optional class name on the outer field wrapper. |

- **Controlled vs. uncontrolled:** Supply `value` and `onChange` when the parent owns the quantity; supply `defaultValue` (or omit both to start at `min`) to let React Stately own uncontrolled state.
- **Form serialization and reset:** React Aria's `useSliderThumb` renders a real `<input type="range">` carrying `name`, `form`, `min`, `max`, `step`, and the raw numeric `value`. `FormData` always submits the raw number independently of `formatValue`. Calling `form.reset()` resets an uncontrolled slider to its initial `defaultValue` (or notifies `onChange` for a controlled slider) through React Aria's form reset hook. Disabled sliders are omitted from `FormData`; read-only sliders are submitted unchanged.

## Keyboard, pointer, RTL, and focus rules

React Aria's `useSlider`, `useSliderThumb`, `useFocusRing`, and React Stately's `useSliderState` own interaction and assistive-technology semantics:

- **Tab / focus:** `Tab` moves focus directly to the native `<input type="range">` inside the thumb. Clicking the visible `<label>` focuses the thumb and displays the warm focus ring. Dragging the thumb or pressing the track focuses the thumb and keeps focus there.
- **Arrow keys:** `ArrowRight` / `ArrowUp` increment by `step`; `ArrowLeft` / `ArrowDown` decrement by `step`. In RTL (`dir="rtl"` or an RTL `I18nProvider`), `ArrowLeft` increments and `ArrowRight` decrements while `ArrowUp` still increments and `ArrowDown` still decrements. Holding `Shift` with an arrow key moves by `pageSize`.
- **PageUp / PageDown:** Increment or decrement by React Stately's `pageSize` (the larger of `step` and one tenth of `max - min` snapped to `step`).
- **Home / End:** Jump directly to `min` or `max`.
- **Pointer and touch:** Pressing anywhere on the track jumps to that snapped value and starts dragging; dragging the thumb smoothly updates along the track. Track and thumb use `touch-action: none` to prevent scroll hijacking while dragging.
- **RTL:** Both `I18nProvider` RTL locales and DOM `dir="rtl"` ancestors reverse the visual fill, thumb offset, pointer/track mapping, and horizontal arrow keys while preserving the caller's number formatting locale.
- **Focus ring and hit targets:** The thumb knob renders Canopy's outward warm focus ring (`3px solid var(--cn-focus)` with `2px` offset) inside horizontal inset padding so the ring is never clipped at `min` or `max`. Track height uses `--cn-density-control-h` / `--cn-control-h` (40px comfortable, 32px compact) and expands to 44px (`--cn-touch-target`) with a 44×44px thumb target on phone widths (`<= 720px`) and coarse pointers.

## State and data applicability

| State | Behavior and story |
| --- | --- |
| Default | Interactive slider at rest with label, optional `<output>`, rail, accent fill, and knob. |
| Hover | Accent halo and subtle emphasis on the editable thumb; suppressed when disabled or read-only. |
| Focus-visible | Outward warm `--cn-focus` ring on the knob, unclipped at `min` and `max`. |
| Pressed | Active thumb/track drag fill (`--cn-accent` knob and soft halo) while dragging. |
| Selected / open / current | **Not applicable:** a continuous numeric slider holds a scalar quantity, not a selection or popup surface. |
| Disabled | Muted rail/knob/text tokens (maintaining 4.5:1 text contrast), skipped in tab order, omitted from `FormData`, blocks all edits. |
| Read-only | Distinct neutral styling, focusable via keyboard (`aria-readonly="true"`), included in `FormData`, blocks keyboard/pointer/drag edits. |
| Invalid | Visible error message linked via `aria-describedby`, `aria-invalid="true"`, and danger-colored fill/knob border. |

- **Empty:** Not applicable as a slider value—a slider always represents a finite number clamped within `[min, max]`. Omit `Slider` until a value and range exist.
- **Loading:** Owned by parent progress UI paired with a `disabled` slider until data resolves.
- **Error:** Visible validation error text described by the range input.
- **Populated / success:** Regular numeric value with formatted `<output>` and optional visible save feedback (`SaveStatus`).
- **Long content:** Long labels, descriptions, errors, and formatted value labels wrap cleanly without clipping or horizontal overflow.

## Verification contract

- **SSR & unit tests (`test/slider.test.tsx`):** Plain Node `renderToString` output (label, native `<input type="range">`, `<output>`, `aria-valuetext`, `aria-describedby`, `aria-invalid`, `aria-readonly`, `disabled`), without browser globals or SSR warnings.
- **Browser regression tests (`test/slider.browser.test.tsx`):** Min/max, nonzero minimum, decimal steps, out-of-range clamping, controlled/uncontrolled updates with zero duplicate callbacks or boundary callbacks, keyboard (`Arrow*`, `Shift+Arrow*`, `Home`, `End`, `PageUp`, `PageDown`), real pointer thumb drag and track press, RTL (`dir="rtl"` and `I18nProvider`), disabled and read-only enforcement, `<form>` `FormData` raw submission and native `reset()`, long labels/values at phone width with 44px targets and unclipped warm focus ring at `min`/`max`, density inheritance, and axe checks across all six Storybook toolbar brands in both light and dark themes.
- **Pack & Storybook checks:** `pnpm test`, `pnpm typecheck`, `pnpm build`, `pnpm check:pack`, and `pnpm storybook:build`.

Reference: [React Aria `useSlider` documentation](https://react-aria.adobe.com/Slider/useSlider).
