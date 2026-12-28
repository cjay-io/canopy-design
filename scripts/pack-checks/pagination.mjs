export default {
  package: 'core',
  ssr: `const html = renderToString(h(core.Pagination, { page: 2, pageCount: 5, onPageChange() {} }));
assert(html.includes('cn-pagination'));`,
  types: { values: ['Pagination'], types: ['PaginationProps'] },
};
