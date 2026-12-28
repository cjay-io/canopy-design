export default {
  package: 'core',
  ssr: `assert.equal(typeof core.DatePicker, 'function');
const dateHtml = renderToString(h(core.DatePicker, { label: 'Start date', defaultValue: '2024-02-29', name: 'start', locale: 'en-GB' }));
assert(dateHtml.includes('Start date') && dateHtml.includes('role="spinbutton"') && dateHtml.includes('value="2024-02-29"') && dateHtml.includes('aria-haspopup="dialog"') && !dateHtml.includes('role="dialog"'));
assert.equal(core.toIsoDate(new Date(2024, 1, 29, 23, 30)), '2024-02-29');
assert.equal(core.fromIsoDate('2023-02-29'), null);`,
};
