export default {
  package: 'core',
  ssr: `assert.equal(typeof core.Combobox, 'function');
const comboHtml = renderToString(h(core.Combobox, { label: 'City', options: [{ id: 'lis', label: 'Lisbon' }, { id: 'lon', label: 'London' }], defaultValue: 'lon', name: 'city' }));
assert(comboHtml.includes('City') && comboHtml.includes('role="combobox"') && comboHtml.includes('value="London"') && comboHtml.includes('value="lon"') && !comboHtml.includes('role="listbox"'));`,
};
