export default {
  package: 'core',
  ssr: `assert.equal(typeof core.Popover, 'function');
assert.equal(typeof core.PopoverSurface, 'function');
const popoverHtml = renderToString(h(core.Popover, { defaultOpen: true, title: 'Filters', trigger: (props, ref) => h(core.Button, { ...props, ref }, 'Open filters') }, h('p', null, 'Body')));
assert(popoverHtml.includes('Open filters') && popoverHtml.includes('aria-haspopup="dialog"') && popoverHtml.includes('aria-expanded="false"') && !popoverHtml.includes('aria-controls') && !popoverHtml.includes('role="dialog"'));`,
  types: { values: ['Popover', 'PopoverSurface'], types: ['PopoverProps', 'PopoverSurfaceProps'] },
};
