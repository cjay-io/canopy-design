export default {
  package: 'core',
  ssr: `const html = renderToString(h(core.Canopy, { brand: { name: 'Pack check', accent: '#1A7F53' } }, h(core.Button, null, 'Save'), h(core.TextField, { label: 'Name' })));
assert(html.includes('Save') && html.includes('cn-root'));`,
  types: { values: ['Canopy', 'Button'], types: ['AppBrand'] },
};
