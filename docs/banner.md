# Banner proposal (CANDES-56)

## Purpose and public API

Banner is a persistent page or section message. It reuses Notice's status icons,
soft fills and ink tokens. Notice is a short inline hint; Toast reports a recent
event in a ToastRegion. Banner adds a heading, named action and explicit dismissal
without changing those existing APIs. It is plain React, with no popup behavior.

`BannerProps`: `tone?: StatusTone` (info by default), `heading?: ReactNode`,
`children?: ReactNode` (body), `action?: ReactNode` (a real named Button or link),
`announcement?: 'off' | 'polite' | 'assertive'` (off by default), plus div attributes
except role, aria-live and aria-atomic, which the component owns.

Dismissal is controlled: either omit `onDismiss`, or supply `onDismiss`, a
`dismissLabel` describing which message is dismissed, and `dismissFocusRef` pointing
to a surviving, focusable element outside the banner. The callback owns removal;
there is no internal visibility state, timer or auto-dismiss. Each activation calls
the handler once. Only dismissal while focus is inside the banner moves focus to
the supplied target, with preventScroll. Clicking dismissal without focus inside
must not steal focus. Apps keep the target mounted and enabled, and give headings
`tabIndex={-1}` if they are the target. No document access happens during SSR.

## Keyboard and announcements

The container, icon and message are not tab stops. Named actions and dismissal
use native Tab, Shift+Tab, Enter and Space behavior. Links use their native keys.
No Escape shortcut, selection state or popup is invented.

Static banners have no live role. For a dynamic message, mount an empty Banner
with announcement enabled first, then update its heading/body when the event
arrives. The message alone is one atomic status (polite) or alert (assertive);
actions and dismissal stay outside it. Keep that instance mounted, do not key it
by message text, and do not also announce it through Toast/Notice or a parent
live region. An unrelated rerender leaves the message DOM unchanged. Prefer
polite; reserve assertive for urgent interruption. Actual speech timing still
needs assistive-technology testing. Empty content reserves only the live message
node; no empty colored panel is drawn. Put actions on a populated banner.

The live role supplies its implicit politeness; do not add a redundant `aria-live`
attribute, which can duplicate alert speech on some screen-reader/browser pairs.
`aria-atomic="true"` is explicit. See the [WAI-ARIA status and alert roles](https://www.w3.org/TR/wai-aria-1.2/).

## State and data applicability

| State | Applicability |
| --- | --- |
| Default | Persistent information, success, warning and danger, with or without action/dismissal. |
| Hover | Shared Button and link hover; message itself has no hover behavior. |
| Focus-visible | Warm shared focus outline on links, action and dismissal only. |
| Pressed | Native Button active state, no latched message state. |
| Selected/open/current | Not applicable: feedback has no selection, navigation or popup. |
| Disabled | Banner cannot be disabled; a supplied action may be disabled while work runs. |
| Read-only | Message is always non-editable; not a form field. |
| Invalid | No entered value; danger conveys an error, not aria-invalid. |

Empty means no message/panel. Loading uses an info message and a disabled action,
error uses danger with a retry action, populated/success uses success, and long
text wraps at narrow widths. Multiple messages stack in normal document order.
Do not truncate or force controls onto the body text. Use the existing density,
control, spacing, radius, status and type scales; no new tokens.

## Proof planned before implementation

Browser regressions cover native keyboard order, one callback per dismissal,
focus restoration/no focus theft, static versus dynamic live semantics, unchanged
message DOM on unrelated rerenders, wrapping, 44px targets and unclipped focus.
Stories cover four tones, action/no action, dismissal/persistence, eight states,
empty/loading/error/success/long content and multiple messages. Verify rendered
stories and axe in light/dark across all six toolbar brands. Run the full test,
type, build, isolated package and Storybook checks; include Banner in packed SSR
and public-type coverage. Attach desktop and phone review evidence.
