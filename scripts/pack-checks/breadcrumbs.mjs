export default {
  package: 'core',
  ssr: `const html = renderToString(h(core.Breadcrumbs, { items: [{ key: 'home', label: 'Home', href: '/' }, { key: 'page', label: 'Current' }] }));
assert(html.includes('cn-breadcrumbs') && html.includes('aria-current="page"'));`,
  types: { values: ['Breadcrumbs'], types: ['BreadcrumbsProps', 'BreadcrumbItem'] },
};
