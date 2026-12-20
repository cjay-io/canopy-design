import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import * as Core from '../src/index.js';

interface Item { id: string; name: string | null; amount: number | null; due: Date | null }

const rows: Item[] = [
  { id: 'a', name: 'Item 10', amount: 5, due: new Date('2026-03-01') },
  { id: 'b', name: 'item 2', amount: null, due: new Date('2026-01-15') },
  { id: 'c', name: 'Item 1', amount: 5, due: null },
  { id: 'd', name: null, amount: -2, due: new Date('invalid') },
  { id: 'e', name: 'Ärger', amount: 12.5, due: new Date('2025-12-31') },
];

const columns: Core.SortableColumn<Item>[] = [
  { key: 'name', label: 'Name', sortable: true, value: (r: Item) => r.name },
  { key: 'amount', label: 'Amount', sortable: true, numeric: true, value: (r: Item) => r.amount },
  { key: 'due', label: 'Due', sortable: true, value: (r: Item) => r.due },
  { key: 'note', label: 'Note', value: () => 'static' },
];

describe('sortRows', () => {
  const { sortRows } = Core;
  const ids = (list: Item[]) => list.map((r) => r.id).join('');

  it('sorts text naturally, numbers numerically and dates by time, with empty values last both ways', () => {
    expect(sortRows).toBeTypeOf('function');
    expect(ids(sortRows(rows, columns, { column: 'name', direction: 'ascending' }))).toBe('ecbad');
    expect(ids(sortRows(rows, columns, { column: 'name', direction: 'descending' }))).toBe('abced');
    expect(ids(sortRows(rows, columns, { column: 'amount', direction: 'ascending' }))).toBe('daceb');
    expect(ids(sortRows(rows, columns, { column: 'amount', direction: 'descending' }))).toBe('eacdb');
    expect(ids(sortRows(rows, columns, { column: 'due', direction: 'ascending' }))).toBe('ebacd');
    expect(ids(sortRows(rows, columns, { column: 'due', direction: 'descending' }))).toBe('abecd');
  });

  it('keeps ties in their original order and never mutates the caller array', () => {
    const frozen = Object.freeze([...rows]);
    const before = frozen.map((r) => r.id).join('');
    const asc = sortRows(frozen, columns, { column: 'amount', direction: 'ascending' });
    expect(asc).not.toBe(frozen);
    expect(frozen.map((r) => r.id).join('')).toBe(before);
    // a and c tie on 5 and keep a before c in both directions.
    expect(ids(asc).indexOf('a')).toBeLessThan(ids(asc).indexOf('c'));
    const desc = sortRows(frozen, columns, { column: 'amount', direction: 'descending' });
    expect(ids(desc).indexOf('a')).toBeLessThan(ids(desc).indexOf('c'));
  });

  it('returns a copy in the original order when unsorted or sorting an unknown column', () => {
    expect(ids(sortRows(rows, columns))).toBe('abcde');
    expect(ids(sortRows(rows, columns, { column: 'missing', direction: 'ascending' }))).toBe('abcde');
    expect(sortRows(rows, columns)).not.toBe(rows);
  });
});

describe('SortableTable on the server', () => {
  it('renders a named grid with sort state, static headers and the plain Table untouched', () => {
    const { SortableTable, Table } = Core;
    expect(SortableTable).toBeTypeOf('function');
    const html = renderToStaticMarkup(
      <Core.Canopy brand={{ name: 'x', accent: '#1F64B5', glyph: 'X' }}>
        <SortableTable
          label="Invoices"
          columns={columns}
          rows={rows}
          getRowKey={(r: Item) => r.id}
          defaultSortDescriptor={{ column: 'amount', direction: 'descending' }}
        />
      </Core.Canopy>,
    );
    expect(html).toContain('role="grid"');
    expect(html).toContain('<caption');
    expect(html).toContain('Invoices');
    expect(html).toContain('aria-sort="descending"');
    expect((html.match(/aria-sort="none"/g) ?? []).length).toBe(2);
    expect((html.match(/role="columnheader"/g) ?? []).length).toBe(4);
    expect((html.match(/aria-sort=/g) ?? []).length).toBe(3);
    expect(html.indexOf('Ärger')).toBeLessThan(html.indexOf('Item 10'));

    const plain = renderToStaticMarkup(<Table aria-label="x"><tbody><tr><td>1</td></tr></tbody></Table>);
    expect(plain).toBe('<div class="cn-table-wrap"><table class="cn-table" aria-label="x"><tbody><tr><td>1</td></tr></tbody></table></div>');
  });

  it('shows empty, loading and error states', () => {
    const { SortableTable } = Core;
    const base = { label: 'Invoices', columns, getRowKey: (r: Item) => r.id };
    expect(renderToStaticMarkup(<SortableTable {...base} rows={[]} empty="No invoices yet" />)).toContain('No invoices yet');
    const loading = renderToStaticMarkup(<SortableTable {...base} rows={[]} loading loadingLabel="Loading invoices" />);
    expect(loading).toContain('aria-busy="true"');
    expect(loading).toContain('Loading invoices');
    const failed = renderToStaticMarkup(<SortableTable {...base} rows={rows} error="Could not refresh invoices" />);
    expect(failed).toContain('Could not refresh invoices');
    expect(failed).toContain('Item 10');
  });
});
