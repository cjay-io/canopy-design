export default {
  package: 'core',
  ssr: `assert.equal(typeof core.Slider, 'function');
const sliderHtml = renderToString(h(core.Slider, { label: 'Volume', min: 10, max: 90, step: 5, defaultValue: 45, name: 'volume', formatValue: (v) => v + '%' }));
assert(sliderHtml.includes('Volume') && sliderHtml.includes('type="range"') && sliderHtml.includes('value="45"') && sliderHtml.includes('45%</output>'));`,
  types: { values: ['Slider'], types: ['SliderProps'] },
};
