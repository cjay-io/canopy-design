import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState } from 'react';
import { Button, SortableTable, Stack, Table, sortRows, type SortDescriptor, type SortableColumn } from '../src/index.js';

interface Invoice { id: string; name: string; amount: number | null; due: Date | null; status: string }

const invoices: Invoice[] = [
  { id: 'a', name: 'Item 10', amount: 120, due: new Date('2026-03-01'), status: 'Open' },
  { id: 'b', name: 'Item 2', amount: null, due: new Date('2026-01-15'), status: 'Draft' },
  { id: 'c', name: 'Item 1', amount: 120, due: null, status: 'Paid' },
  { id: 'd', name: 'Ärger', amount: 42.5, due: new Date('2025-12-31'), status: 'Open' },
  { id: 'e', name: 'Beta', amount: 980, due: new Date('2026-02-10'), status: 'Paid' },
];

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const columns: SortableColumn<Invoice>[] = [
  { key: 'name', label: 'Name', sortable: true, value: (r) => r.name },
  { key: 'amount', label: 'Amount', sortable: true, numeric: true, value: (r) => r.amount, render: (r) => (r.amount === null ? '—' : money.format(r.amount)) },
  { key: 'due', label: 'Due', sortable: true, value: (r) => r.due },
  { key: 'status', label: 'Status', value: (r) => r.status },
];

const meta = {
  title: 'Content/SortableTable',
  component: SortableTable<Invoice>,
  parameters: {
    docs: {
      description: {
        component: 'A data table people sort from labelled column headers. One Tab stop; arrows move between cells; Enter, Space or a click sorts a sortable header. Text sorts naturally, numbers by size, dates by time; ties keep their order and empty values sort last. `sorting="manual"` leaves server-sorted rows alone. Use the plain Table for data nobody sorts.',
      },
    },
  },
  args: { label: 'Invoices', columns, rows: invoices, getRowKey: (r: Invoice) => r.id },
} satisfies Meta<typeof SortableTable<Invoice>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Unsorted: Story = {};
export const Ascending: Story = { args: { defaultSortDescriptor: { column: 'name', direction: 'ascending' } } };
export const Descending: Story = { args: { defaultSortDescriptor: { column: 'amount', direction: 'descending' } } };
export const DatesWithEmptyValues: Story = { args: { label: 'Invoices by due date', defaultSortDescriptor: { column: 'due', direction: 'ascending' } } };
export const Empty: Story = { args: { rows: [], empty: 'No invoices yet' } };
export const Loading: Story = { args: { rows: [], loading: true, loadingLabel: 'Loading invoices' } };
export const Refreshing: Story = { args: { loading: true, loadingLabel: 'Refreshing invoices' } };
export const LoadError: Story = {
  args: { error: <Stack gap={3}><span>Could not refresh invoices. Showing the last copy.</span><div><Button size="sm">Try again</Button></div></Stack> },
};

/** The app owns the sort and the server returns sorted rows; the table never sorts them again. */
export function ControlledServerSorted() {
  const [sort, setSort] = useState<SortDescriptor | undefined>({ column: 'name', direction: 'ascending' });
  const [rows, setRows] = useState(() => sortRows(invoices, columns, sort));
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    setLoading(true);
    const timer = window.setTimeout(() => { setRows(sortRows(invoices, columns, sort)); setLoading(false); }, 600);
    return () => window.clearTimeout(timer);
  }, [sort]);
  return (
    <Stack gap={3}>
      <p className="cn-soft">Sorted by {sort ? `${sort.column}, ${sort.direction}` : 'nothing'}.</p>
      <SortableTable label="Server-sorted invoices" sorting="manual" columns={columns} rows={rows} getRowKey={(r) => r.id}
        sortDescriptor={sort} onSortChange={setSort} loading={loading} loadingLabel="Sorting on the server" />
    </Stack>
  );
}

const longRows: Invoice[] = Array.from({ length: 40 }, (_, i) => ({
  id: `r${i}`,
  name: `Item ${(i * 7) % 40 + 1}`,
  amount: i % 9 === 0 ? null : ((i * 37) % 500) + 0.5,
  due: new Date(Date.UTC(2026, i % 12, (i % 27) + 1)),
  status: ['Open', 'Paid', 'Draft'][i % 3]!,
}));
const wideColumns: SortableColumn<Invoice>[] = [
  ...columns,
  { key: 'notes', label: 'Notes for whoever handles this invoice', value: (r) => `A longer note about ${r.name}, kept on one line in wide layouts` },
];

export const LongAndNarrow: Story = {
  globals: { viewport: { value: 'mobile1' } },
  args: { label: 'Many invoices', columns: wideColumns, rows: longRows },
};

const states = [
  ['Default', 'Sortable headers show a muted up/down icon; static headers (Status) show none.'],
  ['Hover', 'Point at a sortable header: hover surface and pointer cursor. Static headers stay plain.'],
  ['Focus-visible', 'Tab into the table: a warm ring is drawn inside the focused header or cell, so scrolling never clips it.'],
  ['Pressed', 'Hold the pointer on a sortable header: sunk surface. Enter and Space sort too.'],
  ['Selected / open / current', 'The current sort: aria-sort, darker header text and an accent arrow. Row selection is out of scope.'],
  ['Disabled', 'Not applicable: a column is sortable or static, and a static header is not a disabled control.'],
  ['Read-only', 'The table only shows data, so it is always read-only. There is no separate state.'],
  ['Invalid', 'Not applicable: nothing is entered. Load failures use the error message (see LoadError).'],
];

export const EightStateMatrix: Story = {
  render: () => (
    <Stack gap={5}>
      <SortableTable label="Try each state here" columns={columns} rows={invoices} getRowKey={(r) => r.id}
        defaultSortDescriptor={{ column: 'amount', direction: 'descending' }} />
      <Table>
        <caption>SortableTable state applicability</caption>
        <thead><tr><th scope="col">State</th><th scope="col">Behavior</th></tr></thead>
        <tbody>
          {states.map(([state, behavior]) => (
            <tr key={state}><th scope="row">{state}</th><td>{behavior}</td></tr>
          ))}
        </tbody>
      </Table>
    </Stack>
  ),
};
