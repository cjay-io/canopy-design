export default {
  package: 'core',
  ssr: `const html = renderToString(h(core.Banner, { tone: 'success', heading: 'Success: ready' }, 'Packed banner body'));
assert(html.includes('cn-banner') && html.includes('Packed banner body'));`,
  types: { values: ['Banner'], types: ['BannerProps'] },
};
