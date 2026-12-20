import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import * as core from '../src/index.js';
import { Canopy, Combobox } from '../src/index.js';

const options = [
  { id: 'lisbon', label: 'Lisbon' },
  { id: 'london', label: 'London' },
  { id: 'lyon', label: 'Lyon', disabled: true },
];

describe('Combobox SSR', () => {
  it('is a public core export', () => {
    expect(typeof core.Combobox).toBe('function');
  });

  it('server renders a labelled closed combobox input with the chosen label, hidden form value and no popup', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const html = renderToString(
        h(Canopy, {
          brand: { name: 'Example', accent: '#1A7F53' },
          children: h(Combobox, {
            label: 'City',
            options,
            defaultValue: 'london',
            name: 'city',
            form: 'trip-form',
            description: 'Where the trip starts.',
            error: 'Choose a city we fly from.',
            required: true,
          }),
        }),
      );
      expect(html).toContain('City');
      expect(html).toContain('role="combobox"');
      expect(html).toContain('aria-expanded="false"');
      expect(html).toContain('aria-autocomplete="list"');
      expect(html).toContain('value="London"');
      expect(html).toContain('type="hidden"');
      expect(html).toContain('name="city"');
      expect(html).toContain('value="london"');
      expect(html).toContain('form="trip-form"');
      expect(html).toContain('Where the trip starts.');
      expect(html).toContain('Choose a city we fly from.');
      expect(html).toContain('aria-invalid="true"');
      expect(html).toContain('aria-required="true"');
      expect(html).not.toContain('role="listbox"');
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('server renders disabled and read-only fields', () => {
    const disabled = renderToString(h(Combobox, { label: 'Disabled city', options, defaultValue: 'lisbon', disabled: true, name: 'a' }));
    expect(disabled).toMatch(/<input(?=[^>]*role="combobox")(?=[^>]*disabled="")[^>]*>/);
    expect(disabled).toContain('data-disabled="true"');
    const readOnly = renderToString(h(Combobox, { label: 'Read-only city', options, defaultValue: 'lisbon', readOnly: true }));
    expect(readOnly).toMatch(/<input(?=[^>]*role="combobox")(?=[^>]*readOnly="")[^>]*>/);
    expect(readOnly).toContain('data-readonly="true"');
  });
});
