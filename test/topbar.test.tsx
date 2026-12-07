import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AccountMenu, AppShell, Canopy, TopBar, TopBarItem, TopBarLabel } from '../src/index.js';

const brand = { name: 'demo', accent: '#1F64B5', glyph: 'D' };

function render(node: React.ReactNode) {
  return renderToStaticMarkup(<Canopy brand={brand}>{node}</Canopy>);
}

describe('TopBar', () => {
  const bar = (
    <TopBar homeHref="/" label="Main" actions={<button type="button">Act</button>}>
      <TopBarItem href="/a" current>Alpha</TopBarItem>
      <TopBarItem href="/b">Beta</TopBarItem>
    </TopBar>
  );

  it('links the mark and name home, and names the home link', () => {
    const html = render(bar);
    expect(html).toMatch(/<a class="cn-topbar-home"[^>]*href="\/"/);
    expect(html).toContain('cn-topbar-name');
    expect(html).toContain('<span class="cn-visually-hidden">demo home</span>');
  });

  it('wraps items in a labelled nav and marks the current one', () => {
    const html = render(bar);
    expect(html).toMatch(/<nav[^>]*aria-label="Main"/);
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toContain('cn-topbar-actions');
  });

  it('leaves out the actions area when there are none', () => {
    const html = render(<TopBar homeHref="/"><TopBarItem href="/a">A</TopBarItem></TopBar>);
    expect(html).not.toContain('cn-topbar-actions');
  });

  it('gives a short and a long label', () => {
    const html = render(<TopBarLabel short="Helper" long="Ask the helper" />);
    expect(html).toContain('cn-topbar-long');
    expect(html).toContain('cn-topbar-short');
    expect(html).toContain('Ask the helper');
  });

  it('lets AppShell take a top bar without a sidebar', () => {
    const html = render(<AppShell top={bar}><p>body</p></AppShell>);
    expect(html).toContain('data-top="true"');
    expect(html).toContain('cn-shell-column');
    expect(html).toContain('body');
  });

  it('draws the account menu as an avatar-only button in the bar', () => {
    const html = render(<AccountMenu variant="bar" name="Ada Lovelace" sync="synced" items={[]} />);
    expect(html).toContain('data-variant="bar"');
    expect(html).toContain('<span class="cn-visually-hidden">Account: Ada Lovelace, Synced</span>');
  });

  it('omits sync ring and status from bar AccountMenu when sync is omitted', () => {
    const html = render(<AccountMenu variant="bar" name="Ada Lovelace" items={[]} />);
    expect(html).toContain('data-variant="bar"');
    expect(html).not.toContain('aria-label="Account');
    expect(html).toContain('<span class="cn-visually-hidden">Account: Ada Lovelace</span>');
    expect(html).not.toContain('cn-avatar-ring');
    expect(html).not.toContain('data-sync');
    expect(html).not.toContain('undefined');
  });
});
