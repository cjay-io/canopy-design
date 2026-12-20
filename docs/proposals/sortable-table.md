# SortableTable (CANDES-60)

The proposal was posted to CANDES-60 before implementation. `SortableTable` lets
people sort a data table from labelled column headers. It is opt-in: the plain
`Table` keeps its HTML and props unchanged. Use `Table` for data nobody sorts.
This slice adds no selection, editing, column resizing or virtualization.

## Public API

```tsx
<SortableTable
  label="Invoices"
  columns={[
    { key: 'name', label: 'Name', sortable: true, value: (r) => r.name },
    { key: 'amount', label: 'Amount', sortable: true, numeric: true, value: (r) => r.amount,
      render: (r) => formatMoney(r.amount) },
    { key: 'due', label: 'Due', sortable: true, value: (r) => r.due },
    { key: 'note', label: 'Note', value: (r) => r.note },
  ]}
  rows={invoices}
  getRowKey={(r) => r.id}
/>
```

| Prop | Meaning |
| --- | --- |
| `label` | Names the table; shown as its `<caption>` and used as the grid's name. `hideLabel` keeps it for screen readers only. |
| `columns` | `key`, `label` (header text and accessible name), `value` (what it sorts by, and shows without `render`), optional `sortable`, `numeric` (right-aligned tabular figures), `render`, `compare`. |
| `rows`, `getRowKey` | The data and a stable id per row. The table never changes `rows`. |
| `sortDescriptor`, `onSortChange` | Controlled sort `{ column, direction }`. Passing the prop at all, even as `undefined` (unsorted), makes the app own the state. |
| `defaultSortDescriptor` | Starting sort when the table owns its state. |
| `sorting` | `local` (default): the table sorts a copy with `sortRows`. `manual`: the app or server sorts; the table shows `rows` in the order given, so server-sorted data is never sorted twice. |
| `empty`, `loading`, `loadingLabel`, `error` | Data states, below. |

`sortRows(rows, columns, descriptor?, locale?)` is exported for apps that sort
elsewhere (for example before paging). It returns a copy. Text compares with
`Intl.Collator` (numeric, base sensitivity: "Item 2" before "Item 10", "Ärger"
with the A's); numbers and bigints by size; dates by time; booleans false first.
Ties keep their original order in both directions. Empty values (`null`,
`undefined`, blank text, `NaN`, invalid dates) sort last in both directions. A
column `compare` replaces the built-in comparison. An unknown column, or no
descriptor, returns the rows in their original order.

## Keyboard and focus

React Aria's `useTable` family (with React Stately's `useTableState`) owns the
behavior, in its cell focus mode:

- The table is one Tab stop. It starts on the first column header, so headers
  stay reachable when the table is empty; afterwards Tab returns to the last
  focused cell.
- Arrow keys move between header and body cells; Home/End and Page Up/Down follow
  React Aria's grid. Tab and Shift+Tab leave the table.
- Enter, Space or a click on a sortable header sorts: a new column sorts
  ascending, the sorted column flips. Focus stays on the header.
- Static headers take focus but never sort and carry no `aria-sort`. Sortable
  headers carry `aria-sort` (`none`, `ascending`, `descending`), a "sortable"
  description and a sort icon (up/down chevrons, an up or down arrow) that is
  hidden from screen readers. The new sort is announced.
- Rows are keyed by `getRowKey`, so a focused cell stays on its row when the
  rows reorder. If a browser drops focus while a row's element moves, the table
  puts it back on the same cell.
- The focus ring is the warm `--cn-focus` outline drawn inside each cell, so the
  scrolling wrapper cannot clip it. Sortable headers are 44px tall.

## States

| State | Behavior |
| --- | --- |
| Default | Headers show a muted up/down icon when sortable. |
| Hover | Sortable headers take the hover surface and a pointer cursor. Static headers do not. |
| Focus-visible | Warm inset ring on the focused header or cell. |
| Pressed | Sortable header takes the sunk surface while pressed. |
| Selected/open/current | Current sort: `aria-sort`, darker header text and an accent-ink arrow. Row selection is out of scope. |
| Disabled | Not applicable: a column is either sortable or static; a static header is not a disabled control. |
| Read-only | The table shows data and never edits it, so it is always read-only; no separate state. |
| Invalid | Not applicable: there is no entered value to validate. Load failures use `error`. |

Data states: `empty` fills the body when there are no rows (default "Nothing to
show yet"); `loading` marks the grid `aria-busy`, shows a spinner and
`loadingLabel` in the body when there are no rows, or a status line under the
table while refreshing rows already shown; `error` shows a danger `Notice` above
the table and keeps rows already shown. Long and narrow tables scroll sideways
inside the wrapper without widening the page.

Styles use the existing table hairlines, density row and cell padding, touch
target, hover/sunk surfaces, text and accent-ink tokens. No new tokens.
