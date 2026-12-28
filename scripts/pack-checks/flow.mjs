export default {
  package: 'core',
  ssr: `const html = renderToString(h(core.FlowDiagram, { label: 'Pack flow', nodes: [{ id: 'a', title: 'Start step' }, { id: 'b', title: 'Next step', problems: ['Check target'] }], edges: [{ from: 'a', to: 'b', label: 'Go' }], start: 'a', selected: 'b' }));
assert(html.includes('cn-flow') && html.includes('Start step') && html.includes('Check target'));
assert.equal(core.layoutFlow([{ id: 'a', title: 'Start' }, { id: 'b', title: 'End' }], [{ from: 'a', to: 'b' }], 'a').layerCount, 2);`,
  types: { values: ['FlowDiagram', 'layoutFlow'], types: ['FlowDiagramProps', 'FlowNode', 'FlowEdge', 'FlowLayout'] },
};
