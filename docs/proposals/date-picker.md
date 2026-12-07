# DatePicker (CANDES-62)

The before-code proposal was posted on CANDES-62 before implementation. `DatePicker` is a labelled field for one calendar date (a day, never a time or a range). People type the date into real day, month and year segments, or pick it from an optional calendar popup. It never parses natural language, never accepts free-form commands and is never a scrub field.

## Public API and value contract

Core (`@canopy-design/react`) exports `DatePicker`, `DatePickerProps`, `toIsoDate` and `fromIsoDate`.

| Prop | Type | Default | Purpose |
| --- | --- | --- | --- |
| `label` | `string` | required | Visible label that names the date group, each segment and the calendar dialog. |
| `value` | `string \| null` | — | Controlled value: an ISO 8601 calendar date `YYYY-MM-DD`, or `null` for empty. |
| `defaultValue` | `string \| null` | `null` | Initial value when uncontrolled. |
| `onChange` | `(value: string \| null) => void` | — | Fires with `YYYY-MM-DD` once every segment holds a value (typing or calendar), or `null` when the field is cleared. |
| `min` / `max` | `string` | — | Earliest and latest allowed dates (`YYYY-MM-DD`). Out-of-range dates show the localized range message and `aria-invalid`; calendar days outside the range are disabled. |
| `required` | `boolean` | `false` | Marks the segments `aria-required` and the hidden form input `required`. |
| `disabled` | `boolean` | `false` | No editing, no calendar, skipped in tab order, left out of form data. |
| `readOnly` | `boolean` | `false` | Segments stay focusable and readable and the value is submitted, but nothing can change it and the calendar button is disabled. |
| `locale` | `string` | provider / browser | BCP 47 locale that orders the segments (`en-US` month/day/year, `en-GB` day/month/year, `ja-JP` year/month/day) names months and weekdays, and sets the field's writing direction (`ar-EG` lays out right to left). |
| `description` | `ReactNode` | — | Helper text (hint) linked with `aria-describedby`. |
| `error` | `ReactNode` | — | App-owned error. Shown under the field, sets `aria-invalid`, and wins over the built-in range message. |
| `name` / `form` | `string` | — | Hidden input name and form id. Forms submit `YYYY-MM-DD`, or an empty string when empty. |
| `defaultOpen` / `onOpenChange` | `boolean` / `(open: boolean) => void` | — | Open the calendar on first render, and hear when it opens or closes. |
| `id`, `className` | `string` | — | Base id and wrapper class. |

- **Date-only, no UTC shift.** The value is a calendar date string, not a `Date` or timestamp. Internally it is an `@internationalized/date` `CalendarDate`, which has no time or time zone, so typing, calendar selection, controlled updates and round trips keep the same day in every time zone.
- **Helpers for apps that hold `Date` objects.** `toIsoDate(date)` reads the date's *local* year, month and day (never `toISOString()`, which converts to UTC and can move the day). `fromIsoDate('2024-02-29')` returns a local-midnight `Date`, or `null` for an empty, malformed or impossible string.
- **Controlled vs uncontrolled.** Pass `value` and `onChange` when the parent owns the date; pass `defaultValue` (or nothing) to let React Stately own it. A malformed or impossible controlled string renders as empty.
- **Partial entry.** While some segments are still placeholders, `onChange` is not called and the last full value stays. React Aria commits as soon as every segment holds a value, so while the year is being typed a partly typed year (such as `0020-02-29`) can be emitted on the way to `2024-02-29`. Use `min` or validate on submit if an early year matters.
- **Impossible dates.** Segments only accept month 1–12 and day 1–31. When a month or year change makes the day impossible (31 January to February, or 29 February to a common year), the field shows it while editing, emits nothing, and constrains it to the last real day when focus leaves the field (2024-02-29 plus one year becomes 2025-02-28).

## Keyboard and focus (React Aria pattern)

`useDatePicker`, `useDateField`, `useDateSegment`, `useCalendar`, `useCalendarGrid` and `useCalendarCell` with React Stately's `useDatePickerState`, `useDateFieldState` and `useCalendarState` own all keyboard, focus and screen-reader behavior. The popup is the shared modal `PopoverSurface` from CANDES-58.

- **Tab / Shift+Tab** move through each segment, then the calendar button.
- **Typing digits** fills the focused segment and moves to the next one when it is complete. **Backspace** clears the segment.
- **Left / Right** move between segments (reversed for right-to-left locales).
- **Up / Down** increment and decrement the focused segment, wrapping within its range. **Page Up / Page Down** move by a larger step, **Home / End** go to the segment's minimum and maximum.
- **Alt+Down** (or clicking the button, or Enter/Space on it) opens the calendar. Date entry never needs the popup.
- **In the calendar:** focus starts on the selected day (or today, kept within `min`/`max`). Arrow keys move by day and week, **Page Up / Page Down** by month, **Shift+Page Up / Page Down** by year, **Home / End** to the start and end of the week. **Enter** or **Space** selects the day, closes the calendar and returns focus to the calendar button. The previous/next month buttons are real buttons with localized names.
- **Escape** or an outside press closes the calendar without changing the value and returns focus to where it was before opening: the calendar button, or the segment that pressed Alt+Down.
- **Screen readers.** The label names the group; each segment announces its type (month, day, year) with the label; the calendar dialog is named by the label and the visible month heading; days announce their full date, "selected", and "unavailable" when outside the range; range and required messages are linked to the field.

## State and data applicability

| State | Behavior and story |
| --- | --- |
| Default | Bordered field with placeholder or filled segments and the calendar button. |
| Hover | Field border darkens; the calendar button and calendar days get a soft tint. Suppressed when disabled. |
| Focus-visible | The focused segment gets an accent highlight and the field gets the warm focus ring; calendar days and buttons show the warm ring. |
| Pressed | The calendar button and day cells show the pressed tint while pressed. |
| Selected / open / current | Calendar open; the selected day is filled with the accent, and today is outlined. |
| Disabled | Muted, not focusable, calendar unavailable, left out of form data. |
| Read-only | Sunk background, focusable segments, calendar button disabled, value submitted. |
| Invalid | Danger border, `aria-invalid`, linked message (app `error` or the localized range message). |

- **Empty:** placeholder segments (`mm/dd/yyyy` in the locale's order) and `null` value.
- **Loading:** not a DatePicker state. The parent shows its own progress (for example `ProgressRing`) and keeps the field `disabled` until the date arrives.
- **Error:** `error` prop text, or the built-in range message.
- **Populated / success:** a full date; apps confirm saves with `SaveStatus`.
- **Long content:** long labels, hints and errors wrap without clipping; the field stays within a phone-width column.

## Verification contract

- **SSR & unit tests (`test/date-picker.test.tsx`):** plain `renderToString` output (label, segments, hidden input value, no popup), ISO helpers in several time zones, malformed and impossible strings.
- **Browser tests (`test/date-picker.browser.test.tsx`):** typing, arrows, constrained impossible dates, leap day, month/year boundaries in the calendar, min/max, required, disabled/read-only, locale ordering, controlled updates, calendar selection matching typed values, Escape and restored focus, form serialization, phone 44px targets, and axe in light and dark for every toolbar brand, open and closed.
- **Pack & Storybook:** `pnpm test`, `pnpm typecheck`, `pnpm build`, `pnpm check:pack`, `pnpm storybook:build`.

Reference: [React Aria `useDatePicker`](https://react-aria.adobe.com/DatePicker/useDatePicker).
