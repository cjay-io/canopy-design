export default {
  package: 'core',
  ssr: `const sortableHtml = renderToString(h(core.SortableTable, { label: 'Packed rows', columns: [{ key: 'n', label: 'Name', sortable: true, value: (r) => r.n }], rows: [{ n: 'Item 10' }, { n: 'Item 2' }], getRowKey: (r) => r.n, defaultSortDescriptor: { column: 'n', direction: 'ascending' } }));
assert(sortableHtml.includes('role="grid"') && sortableHtml.includes('aria-sort="ascending"') && sortableHtml.indexOf('Item 2') < sortableHtml.indexOf('Item 10'));
assert.deepEqual(core.sortRows([{ v: 2 }, { v: 1 }], [{ key: 'v', label: 'V', value: (r) => r.v }], { column: 'v', direction: 'ascending' }).map((r) => r.v), [1, 2]);`,
};
