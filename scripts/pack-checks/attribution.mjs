export default {
  package: 'core',
  ssr: `const html = renderToString(h(core.AttributionLink, { href: 'https://example.com/?ref=widget', label: 'Powered by Example', external: true }));
assert(html.includes('cn-attribution') && html.includes('Powered by Example'));
assert(core.attributionLinkHtml({ href: 'https://example.com/?ref=email', label: 'Powered by Example', inlineStyles: true }).includes('cn-attribution'));`,
  types: { values: ['AttributionLink', 'attributionLinkHtml'], types: ['AttributionLinkProps', 'AttributionLinkHtmlOptions'] },
};
