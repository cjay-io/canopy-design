import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Canopy, DatePicker, fromIsoDate, toIsoDate } from '../src/index.js';

const brand = { name: 'Example', accent: '#1A7F53' };
const originalTz = process.env.TZ;

afterEach(() => {
  process.env.TZ = originalTz;
});

function segmentText(html: string): string[] {
  // Literal separators are left out; only editable segments are compared.
  return [...html.matchAll(/data-segment="(\w+)"[^>]*>([^<]*)</g)]
    .filter(([, type]) => type !== 'literal')
    .map(([, type, text]) => `${type}:${text}`);
}

describe('DatePicker SSR', () => {
  it('server renders a labelled group of real segments and a hidden ISO input without the popup, browser globals or warnings', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const html = renderToString(
        h(Canopy, {
          brand,
          children: h(DatePicker, {
            label: 'Start date',
            defaultValue: '2024-02-29',
            name: 'start',
            form: 'plan-form',
            locale: 'en-US',
            description: 'First day of the plan.',
            error: 'Pick a weekday.',
            required: true,
          }),
        }),
      );
      expect(html).toContain('Start date');
      expect(html).toContain('role="group"');
      expect(html).toContain('role="spinbutton"');
      expect(html).toContain('type="hidden"');
      expect(html).toContain('name="start"');
      expect(html).toContain('value="2024-02-29"');
      expect(html).toContain('First day of the plan.');
      expect(html).toContain('Pick a weekday.');
      expect(html).toContain('aria-invalid="true"');
      expect(html).toContain('aria-required="true"');
      expect(html).toContain('aria-haspopup="dialog"');
      expect(html).not.toContain('role="dialog"');
      expect(html).not.toContain('role="grid"');
      expect(segmentText(html)).toEqual(['month:2', 'day:29', 'year:2024']);
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('orders segments by locale', () => {
    const render = (locale: string) =>
      segmentText(renderToString(h(DatePicker, { label: 'Due', defaultValue: '2025-12-31', locale })))
        .map((s) => s.split(':')[0])
        .filter((type) => type !== 'literal');
    expect(render('en-US')).toEqual(['month', 'day', 'year']);
    expect(render('en-GB')).toEqual(['day', 'month', 'year']);
    expect(render('ja-JP')).toEqual(['year', 'month', 'day']);
  });

  it('renders empty placeholders and an empty hidden value when value is null, malformed or impossible', () => {
    for (const value of [null, 'tomorrow', '2023-02-30', '2024-13-01']) {
      const html = renderToString(h(DatePicker, { label: 'Due', value, name: 'due', locale: 'en-US' }));
      expect(html).toContain('data-placeholder="true"');
      expect(html).not.toMatch(/name="due"[^>]*value="\d/);
    }
  });

  it('marks disabled and read-only fields', () => {
    const disabled = renderToString(h(DatePicker, { label: 'Due', defaultValue: '2025-01-01', disabled: true }));
    expect(disabled).toContain('data-disabled="true"');
    expect(disabled).toMatch(/aria-disabled="true"/);
    const readOnly = renderToString(h(DatePicker, { label: 'Due', defaultValue: '2025-01-01', readOnly: true }));
    expect(readOnly).toContain('data-readonly="true"');
    expect(readOnly).toContain('aria-readonly="true"');
  });
});

describe('ISO date helpers', () => {
  const zones = ['UTC', 'Pacific/Kiritimati', 'Pacific/Pago_Pago', 'America/Los_Angeles', 'Asia/Kolkata', 'Australia/Lord_Howe'];

  it.each(zones)('round trips local calendar days without a UTC shift in %s', (zone) => {
    process.env.TZ = zone;
    for (const iso of ['2024-02-29', '2024-12-31', '2025-01-01', '2024-03-10', '2024-11-03', '0999-06-15']) {
      const date = fromIsoDate(iso)!;
      expect(date.getHours()).toBe(0);
      expect(toIsoDate(date)).toBe(iso);
    }
    // Late evening and early morning local times keep their own local day.
    expect(toIsoDate(new Date(2024, 0, 31, 23, 59))).toBe('2024-01-31');
    expect(toIsoDate(new Date(2024, 1, 1, 0, 1))).toBe('2024-02-01');
  });

  it('rejects malformed and impossible strings', () => {
    for (const bad of ['', '2023-02-29', '2024-02-30', '2024-1-1', 'next friday', '2024-00-10', '2024-04-31']) {
      expect(fromIsoDate(bad)).toBeNull();
    }
    expect(toIsoDate(new Date(Number.NaN))).toBeNull();
  });
});
