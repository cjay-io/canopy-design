import { Children, useId, useLayoutEffect, useMemo, useRef, useState, type Key, type ReactNode, type RefObject } from 'react';
import { useLocale } from 'react-aria/I18nProvider';
import {
  useTable,
  useTableCell,
  useTableColumnHeader,
  useTableHeaderRow,
  useTableRow,
  useTableRowGroup,
} from 'react-aria/useTable';
import {
  Cell,
  Column,
  Row,
  TableBody,
  TableHeader,
  useTableState,
  type TableState,
  type TableStateProps,
} from 'react-stately/useTableState';
import { Notice } from './components.js';
import { Spinner } from './data.js';
import { Icon } from './icons.js';
import { cx } from './cx.js';

/** A value a column sorts by. Empty values (null, undefined, blank text, NaN, invalid dates) always sort last. */
export type SortValue = string | number | bigint | boolean | Date | null | undefined;

export type SortDirection = 'ascending' | 'descending';

export interface SortDescriptor {
  /** The `key` of the sorted column. */
  column: string;
  direction: SortDirection;
}

export interface SortableColumn<T> {
  /** Stable id of the column, used in SortDescriptor. */
  key: string;
  /** Visible header text. It is also the header's accessible name. */
  label: string;
  /** Lets people sort by this column. Headers without it stay static. */
  sortable?: boolean;
  /** Right-aligns the column with tabular figures. */
  numeric?: boolean;
  /** The value the column sorts by, and shows when there is no `render`. */
  value: (row: T) => SortValue;
  /** What the cell shows. Defaults to the value, formatted for the locale. */
  render?: (row: T) => ReactNode;
  /** Replaces the built-in comparison for this column. Return a negative number when a comes first in ascending order. */
  compare?: (a: T, b: T) => number;
}

export interface SortableTableProps<T> {
  /** Names the table. Shown as its caption. */
  label: string;
  /** Keeps the caption for screen readers only, when a visible heading already names the table. */
  hideLabel?: boolean;
  columns: readonly SortableColumn<T>[];
  rows: readonly T[];
  /** A stable id for each row. Focus and identity follow it when rows reorder. */
  getRowKey: (row: T) => Key;
  /** Controlled sort. Passing the prop, even as undefined, makes the app own the sort state. */
  sortDescriptor?: SortDescriptor;
  /** Starting sort when the table owns its sort state. */
  defaultSortDescriptor?: SortDescriptor;
  /** Called when someone asks for a new sort. */
  onSortChange?: (descriptor: SortDescriptor) => void;
  /**
   * `local` (default): the table sorts `rows` itself with `sortRows`.
   * `manual`: the app or server sorts; the table shows `rows` in the given order.
   */
  sorting?: 'local' | 'manual';
  /** Shown in the body when there are no rows. */
  empty?: ReactNode;
  /** Marks the table busy. With no rows the body shows `loadingLabel`. */
  loading?: boolean;
  loadingLabel?: string;
  /** A message above the table when data could not load. Rows already shown stay in place. */
  error?: ReactNode;
  className?: string;
}

function isEmpty(value: SortValue): value is null | undefined {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (typeof value === 'number') return Number.isNaN(value);
  if (value instanceof Date) return Number.isNaN(value.getTime());
  return false;
}

function comparable(value: Exclude<SortValue, null | undefined>): number | bigint | string {
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'boolean') return value ? 1 : 0;
  return value;
}

function compareValues(a: Exclude<SortValue, null | undefined>, b: Exclude<SortValue, null | undefined>, collator: Intl.Collator) {
  const x = comparable(a);
  const y = comparable(b);
  if (typeof x === 'string' || typeof y === 'string') return collator.compare(String(x), String(y));
  return x < y ? -1 : x > y ? 1 : 0;
}

/**
 * Returns a sorted copy of `rows` and never changes the original. Text sorts naturally
 * for the locale ("Item 2" before "Item 10"), numbers numerically and dates by time.
 * Ties keep their original order, and empty values sort last in both directions.
 * Without a descriptor, or for an unknown column, the copy keeps the original order.
 */
export function sortRows<T>(
  rows: readonly T[],
  columns: readonly SortableColumn<T>[],
  descriptor?: SortDescriptor,
  locale?: string,
): T[] {
  const column = descriptor && columns.find((c) => c.key === descriptor.column);
  if (!descriptor || !column) return [...rows];
  const sign = descriptor.direction === 'descending' ? -1 : 1;
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' });
  const decorated = rows.map((row, index) => ({ row, index, value: column.value(row) }));
  decorated.sort((a, b) => {
    const aEmpty = isEmpty(a.value);
    const bEmpty = isEmpty(b.value);
    if (aEmpty || bEmpty) return aEmpty === bEmpty ? a.index - b.index : aEmpty ? 1 : -1;
    const order = column.compare
      ? column.compare(a.row, b.row)
      : compareValues(a.value as Exclude<SortValue, null | undefined>, b.value as Exclude<SortValue, null | undefined>, collator);
    return order === 0 || Number.isNaN(order) ? a.index - b.index : sign * order;
  });
  return decorated.map((d) => d.row);
}

function formatValue(value: SortValue, locale: string): string {
  if (isEmpty(value)) return '';
  if (value instanceof Date) return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(value);
  if (typeof value === 'number') return new Intl.NumberFormat(locale).format(value);
  return String(value);
}

function textOf(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number' || typeof node === 'bigint') return String(node);
  return Children.toArray(node).map((child) =>
    typeof child === 'object' && child !== null && 'props' in child
      ? textOf((child.props as { children?: ReactNode }).children)
      : textOf(child as ReactNode),
  ).join('');
}

type Node = ReturnType<TableState<object>['collection']['getItem']> & {};

function childrenOf(state: TableState<object>, node: Node): Node[] {
  const { collection } = state;
  return [...(collection.getChildren ? collection.getChildren(node.key) : node.childNodes)] as Node[];
}

function RowGroup({ as: Tag, children }: { as: 'thead' | 'tbody'; children: ReactNode }) {
  const { rowGroupProps } = useTableRowGroup();
  return <Tag {...rowGroupProps}>{children}</Tag>;
}

function HeaderRow({ node, state, children }: { node: Node; state: TableState<object>; children: ReactNode }) {
  const ref = useRef<HTMLTableRowElement>(null);
  const { rowProps } = useTableHeaderRow({ node }, state, ref);
  return <tr {...rowProps} ref={ref}>{children}</tr>;
}

function ColumnHeader({ node, state, numeric }: { node: Node; state: TableState<object>; numeric: boolean }) {
  const ref = useRef<HTMLTableCellElement>(null);
  const { columnHeaderProps } = useTableColumnHeader({ node }, state, ref);
  const sortable = Boolean(node.props?.allowsSorting);
  const direction = state.sortDescriptor?.column === node.key ? state.sortDescriptor.direction : undefined;
  return (
    <th
      {...columnHeaderProps}
      ref={ref}
      className="cn-sort-header"
      data-sortable={sortable || undefined}
      data-numeric={numeric || undefined}
    >
      <span className="cn-sort-header-inner">
        <span>{node.rendered}</span>
        {sortable ? (
          <Icon
            className="cn-sort-icon"
            data-active={direction ? 'true' : undefined}
            name={direction === 'ascending' ? 'arrowUp' : direction === 'descending' ? 'arrowDown' : 'chevronUpDown'}
            size={14}
          />
        ) : null}
      </span>
    </th>
  );
}

function BodyRow({ node, state, children }: { node: Node; state: TableState<object>; children: ReactNode }) {
  const ref = useRef<HTMLTableRowElement>(null);
  const { rowProps } = useTableRow({ node }, state, ref);
  return <tr {...rowProps} ref={ref}>{children}</tr>;
}

function BodyCell({ node, state, numeric }: { node: Node; state: TableState<object>; numeric: boolean }) {
  const ref = useRef<HTMLTableCellElement>(null);
  const { gridCellProps } = useTableCell({ node }, state, ref);
  const Tag = gridCellProps.role === 'rowheader' ? 'th' : 'td';
  return (
    <Tag {...gridCellProps} ref={ref as RefObject<HTMLTableCellElement>} scope={Tag === 'th' ? 'row' : undefined} data-numeric={numeric || undefined}>
      {node.rendered}
    </Tag>
  );
}

/**
 * A data table people can sort from its column headers. Built on React Aria's table hooks:
 * one Tab stop, arrow keys between header and body cells, Enter, Space or a click on a
 * sortable header to sort, aria-sort on sortable headers and an announcement when the sort changes.
 * For a table that never sorts, use the plain Table.
 */
export function SortableTable<T>(props: SortableTableProps<T>) {
  const {
    label,
    hideLabel,
    columns,
    rows,
    getRowKey,
    defaultSortDescriptor,
    onSortChange,
    sorting = 'local',
    empty = 'Nothing to show yet',
    loading,
    loadingLabel = 'Loading',
    error,
    className,
  } = props;
  const controlled = Object.prototype.hasOwnProperty.call(props, 'sortDescriptor');
  const [ownSort, setOwnSort] = useState(defaultSortDescriptor);
  const sort = controlled ? props.sortDescriptor : ownSort;
  const { locale } = useLocale();

  const shown = useMemo(
    () => (sorting === 'manual' ? [...rows] : sortRows(rows, columns, sort, locale)),
    [rows, columns, sort, sorting, locale],
  );
  const numeric = useMemo(() => new Set(columns.filter((c) => c.numeric).map((c) => c.key)), [columns]);

  const children = useMemo((): TableStateProps<object>['children'] => [
    <TableHeader key="header">
      {columns.map((column) => (
        <Column key={column.key} allowsSorting={Boolean(column.sortable)} textValue={column.label}>
          {column.label}
        </Column>
      ))}
    </TableHeader>,
    <TableBody key="body">
      {shown.map((row) => {
        const key = getRowKey(row);
        const cells = columns.map((column) => (column.render ? column.render(row) : formatValue(column.value(row), locale)));
        return (
          <Row key={key} textValue={textOf(cells[0])}>
            {columns.map((column, i) => (
              <Cell key={`${String(key)}\u0000${column.key}`} textValue={textOf(cells[i])}>{cells[i]}</Cell>
            ))}
          </Row>
        );
      })}
    </TableBody>,
  ], [columns, shown, getRowKey, locale]);

  const state = useTableState<object>({
    children,
    sortDescriptor: sort ? { column: sort.column, direction: sort.direction } : undefined,
    onSortChange: (next) => {
      const descriptor: SortDescriptor = { column: String(next.column), direction: next.direction ?? 'ascending' };
      if (!controlled) setOwnSort(descriptor);
      onSortChange?.(descriptor);
    },
  });

  const ref = useRef<HTMLTableElement>(null);
  const captionId = `${useId()}-caption`;
  const { gridProps } = useTable({ 'aria-labelledby': captionId, focusMode: 'cell' } as Parameters<typeof useTable>[0], state, ref);

  // One Tab stop from the first render: the first header, so headers stay reachable with no rows.
  const firstColumn = state.collection.columns[0]?.key;
  const manager = state.selectionManager;
  useLayoutEffect(() => {
    if (firstColumn != null && (manager.focusedKey == null || !state.collection.getItem(manager.focusedKey))) {
      manager.setFocusedKey(firstColumn);
    }
  });

  // Moving a focused row in the DOM can drop focus to the page. Put it back on the same row's cell.
  const focusInside = useRef(false);
  if (typeof document !== 'undefined') focusInside.current = Boolean(ref.current?.contains(document.activeElement));
  const order = shown.map((row) => String(getRowKey(row))).join('\u0000');
  useLayoutEffect(() => {
    const table = ref.current;
    if (!table || !focusInside.current || table.contains(document.activeElement)) return;
    const key = manager.focusedKey;
    const target = key == null ? null : [...table.querySelectorAll<HTMLElement>('[data-key]')].find((el) => el.dataset.key === String(key));
    (target ?? table.querySelector<HTMLElement>('[role="columnheader"]'))?.focus({ preventScroll: true });
  }, [order, manager]);

  const columnCount = columns.length;
  const bodyRows = childrenOf(state, state.collection.body as Node);
  const message = bodyRows.length ? null : loading ? (
    <span className="cn-sortable-table-loading"><Spinner size="sm" />{loadingLabel}</span>
  ) : empty;

  return (
    <div className={cx('cn-sortable-table', className)}>
      {error ? <Notice tone="danger" className="cn-sortable-table-error">{error}</Notice> : null}
      <div className="cn-table-wrap">
        <table {...gridProps} ref={ref} className="cn-table" aria-busy={loading || undefined}>
          <caption id={captionId} className={hideLabel ? 'cn-visually-hidden' : undefined}>{label}</caption>
          <RowGroup as="thead">
            {state.collection.headerRows.map((headerRow) => (
              <HeaderRow key={headerRow.key} node={headerRow as Node} state={state}>
                {childrenOf(state, headerRow as Node).map((column) => (
                  <ColumnHeader key={column.key} node={column} state={state} numeric={numeric.has(String(column.key))} />
                ))}
              </HeaderRow>
            ))}
          </RowGroup>
          <RowGroup as="tbody">
            {bodyRows.map((row) => (
              <BodyRow key={row.key} node={row} state={state}>
                {childrenOf(state, row).map((cell) => (
                  <BodyCell key={cell.key} node={cell} state={state} numeric={Boolean(columns[cell.index ?? -1]?.numeric)} />
                ))}
              </BodyRow>
            ))}
            {message !== null ? (
              <tr role="row">
                <td role="gridcell" colSpan={columnCount} className="cn-sortable-table-message">{message}</td>
              </tr>
            ) : null}
          </RowGroup>
        </table>
      </div>
      {loading && bodyRows.length ? (
        <p className="cn-sortable-table-status" role="status">
          <Spinner size="sm" />
          {loadingLabel}
        </p>
      ) : null}
    </div>
  );
}
