import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { expect, it } from 'vitest';
import { Button, Canopy, Tooltip } from '../src/index.js';

it('server renders the named trigger even when defaultOpen, without browser globals or an orphan description', () => {
  const html = renderToString(h(Canopy, { brand: { name: 'Example', accent: '#1A7F53' }, children: h(Tooltip<HTMLButtonElement>, { defaultOpen: true, content: 'Extra help', trigger: (props, ref) => h(Button, { ...props, ref }, 'Save') }) }));
  expect(html).toContain('Save');
  expect(html).not.toContain('role="tooltip"');
  expect(html).not.toContain('aria-describedby');
});
