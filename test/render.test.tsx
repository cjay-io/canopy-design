import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AppShell, Canopy, Check, Chip, IconButton, NavItem, Sidebar, TextField } from '../src/index.js';

const brand = { name: 'resumate', accent: '#1F64B5', glyph: 'R' };

describe('components', () => {
  it('sets the accent once on the root', () => {
    const html = renderToStaticMarkup(
      <Canopy brand={brand}>
        <p>hi</p>
      </Canopy>,
    );
    expect(html).toContain('--cn-accent:#1F64B5');
  });

  it('renders the shell with the app name and mark glyph', () => {
    const html = renderToStaticMarkup(
      <Canopy brand={brand}>
        <AppShell
          nav={
            <Sidebar>
              <NavItem href="/" current glyph="M" count={3}>
                Master resume
              </NavItem>
            </Sidebar>
          }
        >
          <p>work</p>
        </AppShell>
      </Canopy>,
    );
    expect(html).toContain('resumate');
    expect(html).toContain('>R<');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('<main class="cn-shell-main">');
  });

  it('gives controls accessible names', () => {
    const html = renderToStaticMarkup(
      <>
        <IconButton icon="close" label="Close" />
        <Check label="Include this bullet" defaultChecked />
        <Chip pressed>All</Chip>
      </>,
    );
    expect(html).toContain('aria-label="Close"');
    expect(html).toContain('aria-label="Include this bullet"');
    expect(html).toContain('aria-pressed="true"');
  });

  it('ties a field label and hint to its input', () => {
    const html = renderToStaticMarkup(<TextField label="Job title" hint="As it appears on the offer" />);
    const id = /<input id="([^"]+)"/.exec(html)?.[1];
    expect(id).toBeTruthy();
    expect(html).toContain(`for="${id}"`);
    expect(html).toContain(`aria-describedby="${id}-hint"`);
  });
});
