export default {
  package: 'core',
  ssr: `assert.equal(typeof core.Tooltip, 'function');
const tooltipHtml = renderToString(h(core.Tooltip, { defaultOpen: true, content: 'Optional help', trigger: (props, ref) => h(core.Button, { ...props, ref }, 'Named trigger') }));
assert(tooltipHtml.includes('Named trigger') && !tooltipHtml.includes('role="tooltip"') && !tooltipHtml.includes('aria-describedby'));`,
  types: { values: ['Tooltip'], types: ['TooltipProps'] },
};
