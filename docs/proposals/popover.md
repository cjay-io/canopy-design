# Popover (CANDES-58)

The proposal summary was posted to CANDES-58 before implementation. Popover is an anchored interactive panel for short, focused interactions (a handful of filters, a compact form, links, or secondary actions). Use Tooltip for brief noninteractive help, Menu for a list of commands, and Dialog or Drawer for longer tasks.

## Exports and public API

Core exports two components from `@canopy-design/react`:

- `Popover`: a button-triggered, labelled modal dialog panel built on `PopoverSurface`.
- `PopoverSurface`: the reusable anchored portal surface underneath, consumed by `Popover` and designed for upcoming `Combobox` listboxes and `DatePicker` calendars that supply their own trigger, state, role, and focus behavior.

### `Popover`

- `trigger(props, ref)`: render prop that receives `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls` (only while open), and `onClick`, plus a ref to attach to one real focusable `<button>` (default generic `HTMLButtonElement`). Compose any overlapping `onClick` handler. Do not attach the ref to a wrapper.
- `title` or `aria-label` (one required): `title` renders a visible heading (with a close `IconButton`) that labels the dialog via `aria-labelledby`; `aria-label` names a compact panel without a visible heading.
- `children`: panel content (`ReactNode`) or a render function `(close: () => void) => ReactNode`.
- `placement`: preferred placement relative to the trigger (`Placement` from `react-aria/useOverlayPosition`), defaulting to `'bottom start'`. Flips automatically on viewport collision.
- `open` / `onOpenChange`: controlled visibility. A controlled parent must honor dismissal requests from Escape, outside press, or close controls.
- `defaultOpen`: initial uncontrolled visibility.
- `aria-describedby`: optional description IDs forwarded to the dialog panel.
- `className`: extra class name applied to the popover surface.

### `PopoverSurface`

- `triggerRef`: ref to the anchor element the surface positions itself against.
- `state`: React Stately `OverlayTriggerState` (from `useOverlayTriggerState`).
- `children`: floating surface content.
- `placement`: preferred placement (default `'bottom start'`).
- `modal`: defaults to `true` (see modal vs nonmodal semantics below).
- `matchTriggerWidth`: sets the surface's minimum width to the trigger's width (for combobox listboxes), clamped to the viewport.
- `shouldCloseOnInteractOutside`: optional predicate to guard outside press/blur dismissal. In nonmodal mode, clicks on `triggerRef` are excluded by default unless overridden.
- `offset` (default `8`, matching `--cn-space-3`), `containerPadding` (default `12`, matching `--cn-space-5`), and optional `maxHeight`.
- Passthrough attributes: `id`, `role`, `aria-label`, `aria-labelledby`, `aria-describedby`, `className`, `popoverRef`.

## Modal versus nonmodal semantics

- **`Popover` is always modal** (following React Aria's recommendation for dialog popovers): opening it marks the rest of the page `inert` via `ariaHideOutside`, locks page scroll via `usePreventScroll`, contains Tab/Shift+Tab inside the panel via `FocusScope contain`, renders screen-reader `DismissButton` boundaries, dismisses on Escape or outside press, and restores focus to the trigger on close.
- **`PopoverSurface` with `modal={true}` (default)** provides the same `inert` outside, scroll lock, focus containment, and focus restoration, **without** `autoFocus` on `FocusScope`. That lets a `DatePicker` calendar focus its own active date cell (or a `Popover` child use `autoFocus`, falling back to focusing the dialog panel via `useDialog`).
- **`PopoverSurface` with `modal={false}`** is for widgets whose focus stays on their own control, such as a `Combobox` listbox whose input retains focus: no `FocusScope` wraps the surface, the outside page remains interactive and scrollable, scrolling an ancestor container closes the surface, outside press closes it (leaving trigger presses to the trigger), and the caller owns Escape and arrow-key navigation.

## Keyboard behavior and focus rules

- **Open**: `Enter` or `Space` (or click/tap) on the trigger opens `Popover`.
- **Initial focus**: if a descendant sets `autoFocus`, it receives focus; otherwise `useDialog` focuses the panel (`tabIndex={-1}`), announcing its accessible name and showing a visible warm focus ring on keyboard open.
- **Tab / Shift+Tab**: contained inside modal surfaces via React Aria `FocusScope contain` (no conflicting handwritten focus trap).
- **Dismissal and restoration**: `Escape` or outside press closes the topmost open popover and restores focus to its trigger. Nested popovers close top-first, restoring focus to the inner trigger inside the outer popover before closing the outer popover on the next `Escape`.
- **Native modal dialog host**: when the trigger lives inside a native `<dialog>` (`showModal()`), the surface portals into that dialog's fixed top-layer host so it is never painted behind or rendered inert by the dialog. Pressing `Escape` closes the popover first without dismissing the outer dialog.
- **Unmounting or removing the trigger**: if the trigger unmounts or disconnects from the DOM while open, the surface closes cleanly and releases `inert` and scroll lock.

## Positioning, portals, and appearance

- Shared portal-host resolution and live `--cn-*` theme/brand/density/direction copying live in `src/portal.tsx` and are used by both `Tooltip` and `PopoverSurface`.
- React Aria's `usePopover` / `useOverlayPosition` handles viewport collision flipping, offset (`8px`), container padding (`12px`), `maxHeight` clamping, and resize repositioning.
- Visual styling uses Canopy's existing raised surface (`--cn-surface-raised`), shadow (`--cn-shadow-md`, `border: 0`), radius (`--cn-radius-lg`), float layer (`--cn-layer-float`, overriding React Aria's inline `zIndex: 100000`), and spacing tokens (`--cn-space-*`). No new tokens and no `100vw` widths; phone viewports keep width within `calc(100% - var(--cn-space-7))` and controls keep 44px touch hit areas.
- Server rendering emits only the trigger with `aria-expanded="false"` and no orphan `aria-controls` or portal markup.

## State and data applicability

| State | Behavior and story |
| --- | --- |
| Default | Named trigger button, panel closed (`aria-expanded="false"`). |
| Hover | Trigger hover state; popover does not open on hover (click or keyboard activation only). |
| Focus-visible | Warm focus ring on trigger while closed, and on the panel or active inner control while open. |
| Pressed | Trigger press toggles the popover open and closed. |
| Selected / open / current | Open applies (`aria-expanded="true"`, `aria-controls` linked to panel). Selected and current do not apply to a dialog container. |
| Disabled | Natively disabled trigger cannot open the popover; show the reason in visible text beside the trigger rather than hiding it inside a popup. |
| Read-only | Not applicable: a popover is a floating container, not a value input. Fields placed inside carry their own read-only state. |
| Invalid | Not applicable to the popover shell itself: forms inside the panel show their own field validation errors and notices. |

Data states shown in Storybook: empty (with an explicit empty message and action), loading (with `Spinner`), error (with `Notice tone="danger"` and retry), populated/success (interactive filter/settings controls), and long content (scrollable inside the viewport-bounded panel without clipping focus rings).

## Verification contract

Browser regressions in real Chromium cover keyboard open, initial focus, `autoFocus`, Tab/Shift+Tab containment, Escape dismissal and focus restoration, outside press with inert page and scroll lock, controlled and uncontrolled state, viewport collision/flip, scrolling and resize, nested popovers, native `<dialog>` host, unmounting/removing the trigger, nonmodal listbox surface (input retains focus), modal calendar surface (calendar owns focus), live theme/brand sync, and all six toolbar brands in light and dark themes at desktop (1200px) and phone (390px) widths with open-state axe checks. Core SSR tests and isolated tarball pack checks (`pnpm check:pack`) validate public exports and ES2022 types without `skipLibCheck`.

Reference: [React Aria `usePopover`](https://react-aria.adobe.com/Popover/usePopover).
