# Pagination proposal

Use Pagination to move through a collection with a known page count while the
app updates results in place. It renders a labelled navigation landmark with
Previous, Next, first and last page, and a small window around the current page.
A single omitted page is shown as a number. Longer omissions use a decorative
ellipsis.

## Public props

| Prop | Meaning |
| --- | --- |
| `page` | Controlled, 1-based current page. |
| `pageCount` | Total pages as a nonnegative safe integer. Zero or an invalid count hides the landmark. |
| `onPageChange(page)` | Called on activation with a different, in-range page. The app decides when to commit it. |
| `label` | Landmark name, default “Pagination”. Give pagers for different collections distinct names. |
| `previousLabel`, `nextLabel`, `getPageLabel(page)` | Accessible control names for localization. Keep the visible number in the page name. |

There is no uncontrolled mode. If the count shrinks, the displayed page clamps
to the new bounds. An invalid page value displays page 1. Neither adjustment
fires the callback. Use buttons for this in-place API. Use route links in the app
when page changes are URL destinations requiring native link behavior.

## Keyboard and focus

Tab and Shift+Tab reach available buttons in document order. Enter and Space
activate them. The current number has `aria-current="page"`. Unavailable
buttons and the current number are skipped by Tab and ignore activation. A
button that becomes unavailable stays mounted, so it can retain existing focus
until the user tabs away. Number keys stay stable across range changes. If an
external count change removes the focused number or the whole pager, the app
can restore focus to a meaningful target such as the results heading.

Keep the pager mounted while fetching when an existing result set is visible.
The app owns fetching, error recovery and a persistent polite status region.
Announce the newly loaded page and result count after success. Leave the current
page and existing results in place on failure and offer a retry next to the error.
