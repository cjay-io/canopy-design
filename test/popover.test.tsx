import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { expect, it } from 'vitest';
import { Button, Canopy, Popover } from '../src/index.js';

it('server renders only the trigger button even when defaultOpen, without portal markup or orphan aria-controls', () => {
  const html = renderToString(
    h(Canopy, {
      brand: { name: 'Example', accent: '#1A7F53' },
      children: h(Popover<HTMLButtonElement>, {
        defaultOpen: true,
        title: 'Filter items',
        trigger: (props, ref) => h(Button, { ...props, ref }, 'Filters'),
        children: h('p', null, 'Panel body'),
      }),
    }),
  );
  expect(html).toContain('Filters');
  expect(html).toContain('aria-haspopup="dialog"');
  expect(html).toContain('aria-expanded="false"');
  expect(html).not.toContain('aria-controls');
  expect(html).not.toContain('Panel body');
  expect(html).not.toContain('role="dialog"');
});
