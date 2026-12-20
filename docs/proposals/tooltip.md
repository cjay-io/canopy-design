# Tooltip (CANDES-57)

The proposal was posted to CANDES-57 before implementation. Tooltip adds brief,
optional, noninteractive help to an already named focusable control. Use Popover
for actions or links, and visible text for instructions needed on touch devices.

## Public API and focus

`content` is plain text. `trigger(props, ref)` returns one control with the supplied
props and ref on its DOM element. The generic defaults to `HTMLButtonElement`;
links can use `Tooltip<HTMLAnchorElement>`. Compose overlapping event handlers
with React Aria's `mergeProps` or call both handlers. Do not put the ref on a wrapper.

`placement` defaults to `top` and supports React Aria's aligned placements.
`delay=1500` and `closeDelay=500` are interaction timers, not animation durations.
`defaultOpen` seeds uncontrolled state; `open` and `onOpenChange` provide controlled
state. A controlled parent must accept dismissal requests. `disabled` disables
help only. `className` applies to the help surface.

React Aria's tooltip hooks and React Stately own behavior. Keyboard focus opens
immediately; Escape closes without moving focus; pressing the trigger closes.
Hover opens after the first delay, remains during pointer travel into help, and
uses the shared warm-up behavior when moving across triggers. `aria-describedby`
adds a description without becoming the trigger's accessible name. No focus enters
the tooltip. Native disabled controls do not open help reliably; show the reason
visibly instead of adding a focusable disabled wrapper. Touch does not open help.
The caller owns the trigger layout and must provide a 44px touch hit area and
space for its outward focus ring; the stories show 44px triggers.

## Positioning and appearance

React Aria positions and flips the portal with collision padding. It normally
lives in the body; inside a native dialog a fixed host stays in that dialog's top
layer, escaping scroll clipping without becoming inert.
Scrolling
the trigger's container dismisses help rather than leaving it detached. The portal
copies computed Canopy variables and tracks ancestor theme/style changes and
system color-scheme changes. This preserves nested/forced themes and brand tokens
outside clipping containers. Server rendering produces only the named trigger;
hydration can then show help without an orphan `aria-describedby`.

The help uses existing small text, spacing, small corners, raised surface, medium
shadow and float-layer tokens. There is no competing component size or state scale.

## State and data applicability

| State | Behavior and story |
| --- | --- |
| Default | Named trigger, help closed. |
| Hover | Delayed opening; pointer can travel into help. |
| Focus-visible | Immediate opening; warm ring remains on the trigger. |
| Pressed | Trigger keeps native press behavior and dismisses help. |
| Selected/open/current | Open is applicable; selection/current are not tooltip values. |
| Disabled | Help can be disabled independently; native disabled trigger has visible explanation. |
| Read-only | Not applicable: help never edits a value. |
| Invalid | Not applicable: help never validates input. Errors stay visible. |

Empty/whitespace help renders only the trigger. Populated and long text are shown.
Loading and error states belong to visible app feedback; a tooltip is not an
asynchronous data surface. Storybook documents those cases rather than inventing
loading, invalid or selected help.

## Verification contract

Browser regressions cover focus/Escape/press, hover/close/reopen delays, multiple
triggers, controlled/default visibility, empty/disabled help, native links,
viewport edges, scroll dismissal, live theme copying and all six toolbar brands
in both themes at desktop and phone widths with open-state axe. Core SSR and
isolated tarball checks validate the public Tooltip types and shared runtime
dependencies. React Aria and React Stately are root runtime dependencies owned by
this slice for later components to consume.

Reference: [React Aria tooltip hooks](https://react-aria.adobe.com/Tooltip/useTooltipTrigger).
