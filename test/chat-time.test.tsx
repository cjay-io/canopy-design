// @vitest-environment happy-dom
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ChatMessage } from '../src/index.js';

const at = new Date(Date.UTC(2026, 0, 5, 15, 7));
const html = (props: object) => renderToString(<ChatMessage from="person" author="You" time={at} {...props}>Hi</ChatMessage>);

describe('ChatMessage time', () => {
  it('defaults to en-US, whatever the machine locale', () => {
    expect(html({ timeZone: 'UTC' })).toContain('3:07');
    expect(html({ timeZone: 'UTC' })).toContain('PM');
  });
  it('defaults to UTC, whatever the machine zone', () => {
    const saved = process.env.TZ;
    try {
      process.env.TZ = 'America/Los_Angeles';
      const a = html({});
      process.env.TZ = 'Asia/Tokyo';
      expect(html({})).toBe(a);
      expect(a).toContain('3:07');
    } finally {
      process.env.TZ = saved;
    }
  });
  it('takes a locale and a formatTime', () => {
    expect(html({ timeZone: 'UTC', locale: 'de-DE' })).toContain('15:07');
    expect(html({ formatTime: () => 'noon-ish' })).toContain('noon-ish');
  });
});
