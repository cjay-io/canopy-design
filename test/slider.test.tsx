import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Canopy, Slider } from '../src/index.js';

describe('Slider SSR', () => {
  it('server renders a labelled native range input, synced output, and ARIA state without browser globals or warnings', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const html = renderToString(
        h(Canopy, {
          brand: { name: 'Example', accent: '#1A7F53' },
          children: h(Slider, {
            label: 'Playback volume',
            min: 10,
            max: 90,
            step: 5,
            defaultValue: 45,
            name: 'volume',
            form: 'audio-form',
            formatValue: (v: number) => `${v}%`,
            description: 'Adjusts output level.',
            error: 'Must be at most 80%.',
          }),
        }),
      );
      expect(html).toContain('Playback volume');
      expect(html).toContain('type="range"');
      expect(html).toContain('min="10"');
      expect(html).toContain('max="90"');
      expect(html).toContain('step="5"');
      expect(html).toContain('value="45"');
      expect(html).toContain('name="volume"');
      expect(html).toContain('form="audio-form"');
      expect(html).toContain('aria-valuetext="45%"');
      expect(html).toContain('<output');
      expect(html).toContain('45%</output>');
      expect(html).toContain('Adjusts output level.');
      expect(html).toContain('Must be at most 80%.');
      expect(html).toContain('aria-invalid="true"');
      expect(html).toContain('aria-describedby=');
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('clamps out-of-range initial values and honors showValue, disabled, and readOnly on the server', () => {
    const clampedHtml = renderToString(
      h(Canopy, {
        brand: { name: 'Example', accent: '#1A7F53' },
        children: h(Slider, {
          label: 'Zoom',
          min: 50,
          max: 200,
          step: 25,
          defaultValue: 999,
          showValue: false,
          readOnly: true,
        }),
      }),
    );
    expect(clampedHtml).toContain('value="200"');
    expect(clampedHtml).toContain('aria-readonly="true"');
    expect(clampedHtml).not.toContain('disabled=""');
    expect(clampedHtml).not.toContain('<output');

    const disabledHtml = renderToString(
      h(Canopy, {
        brand: { name: 'Example', accent: '#1A7F53' },
        children: h(Slider, {
          label: 'Quota',
          min: 0,
          max: 10,
          defaultValue: -5,
          disabled: true,
        }),
      }),
    );
    expect(disabledHtml).toContain('value="0"');
    expect(disabledHtml).toContain('disabled=""');

    const equalBoundsHtml = renderToString(
      h(Canopy, {
        brand: { name: 'Example', accent: '#1A7F53' },
        children: h(Slider, { label: 'Fixed', min: 10, max: 10, defaultValue: 10 }),
      }),
    );
    expect(equalBoundsHtml).not.toContain('NaN');
  });
});
