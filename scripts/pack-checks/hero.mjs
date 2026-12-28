export default {
  package: 'blocks',
  ssr: `const html = renderToString(h(core.Canopy, { brand: { name: 'Shared brand', accent: '#1A7F53' } }, h(pkg.SiteHeader), h(pkg.Hero, { title: 'Hello' })));
assert(html.includes('Shared brand') && html.includes('Hello'));`,
  types: { values: ['Hero'], types: ['HeroProps'] },
};
