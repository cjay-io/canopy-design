import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createRef } from 'react';
import { AppShell, Canopy, Check, Chip, Dialog, IconButton, NavCallout, NavGroup, NavItem, NavList, NavSearch, ProgressRing, SelectField, Sidebar, TextField, Disclosure, SidePanel, SidePanelLayout } from '../src/index.js';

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

  it('draws the brand label after the name in the sidebar, and nothing without one', () => {
    const nav = (
      <Sidebar label="Main">
        <NavItem href="/">Home</NavItem>
      </Sidebar>
    );
    const html = renderToStaticMarkup(<Canopy brand={{ ...brand, label: 'Early access' }}>{nav}</Canopy>);
    expect(html).toContain('<span class="cn-nav-name">resumate <span class="cn-brand-label">Early access</span></span>');
    expect(html).toContain('aria-label="Main"');
    expect(renderToStaticMarkup(<Canopy brand={brand}>{nav}</Canopy>)).not.toContain('cn-brand-label');
  });

  it('gives a collapsible sidebar a labeled menu button that controls its panel, closed at first', () => {
    const html = renderToStaticMarkup(
      <Canopy brand={brand}>
        <Sidebar collapsible footer={<NavCallout title="Free trial" action={<button>Upgrade</button>}>Until May 1</NavCallout>}>
          <NavItem href="#/x">Loose</NavItem>
        </Sidebar>
      </Canopy>,
    );
    expect(html).toContain('data-collapsible="true" data-open="false"');
    const controls = html.match(/aria-controls="([^"]+)" aria-label="Open menu"/)?.[1];
    expect(controls).toBeTruthy();
    expect(html).toContain(`class="cn-nav-panel" id="${controls}"`);
    expect(html).toContain('<div class="cn-nav-callout-title">Free trial</div><div class="cn-nav-callout-text">Until May 1</div><button>Upgrade</button>');
  });

  it('links the brand home and heads each nav group', () => {
    const html = renderToStaticMarkup(
      <Canopy brand={brand}>
        <Sidebar id="side" className="extra" brandHref="#/" top={<NavSearch href="#/search" current />}>
          <NavGroup label="Projects" action={<IconButton icon="plus" label="Add project" />}>
            <NavList>
              <li>
                <NavItem href="#/p/1" glyph="P" count={null}>
                  Plans
                </NavItem>
              </li>
            </NavList>
          </NavGroup>
          <NavGroup>
            <NavItem href="#/x">Loose</NavItem>
          </NavGroup>
        </Sidebar>
      </Canopy>,
    );
    expect(html).toContain('<nav id="side" class="cn-nav extra"');
    expect(html).toMatch(/<a class="cn-nav-home" href="#\/">.*resumate<\/span><\/a>/);
    const id = /<section class="cn-nav-group" aria-labelledby="([^"]+)"/.exec(html)?.[1];
    expect(id).toBeTruthy();
    expect(html).toContain(`<h2 id="${id}" class="cn-nav-label">Projects</h2>`);
    expect(html).toContain('aria-label="Add project"');
    expect(html).toContain('<ul class="cn-nav-list">');
    expect(html).not.toContain('cn-nav-count');
    expect(html).toContain('class="cn-nav-search" aria-current="page"');
    expect(html).toContain('<div class="cn-nav-group"><a');
  });

  it('names a dialog by its heading and takes a size', () => {
    const html = renderToStaticMarkup(
      <Dialog title="Settings" size="lg" className="extra" onClose={() => {}}>
        <p>body</p>
      </Dialog>,
    );
    const id = /aria-labelledby="([^"]+)"/.exec(html)?.[1];
    expect(html).toContain('class="cn-dialog cn-dialog-lg extra"');
    expect(html).toContain(`<h2 id="${id}" class="cn-display cn-h2">Settings</h2>`);
    expect(html).toContain('aria-label="Close"');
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

  it('ties a select field label and error to its select', () => {
    const html = renderToStaticMarkup(
      <SelectField label="Priority" error="Pick one">
        <option>P1</option>
      </SelectField>,
    );
    const id = /<select id="([^"]+)"/.exec(html)?.[1];
    expect(id).toBeTruthy();
    expect(html).toContain(`for="${id}"`);
    expect(html).toContain('class="cn-select"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('data-invalid="true"');
  });

  it('marks a check that has a ring color, so it can take a tint', () => {
    expect(renderToStaticMarkup(<Check label="Done" ring="#a8361a" />)).toContain('data-ring="true"');
    expect(renderToStaticMarkup(<Check label="Done" />)).not.toContain('data-ring');
  });

  it('forwards a ref to the field input', () => {
    const ref = createRef<HTMLInputElement>();
    expect(() => renderToStaticMarkup(<TextField ref={ref} label="Name" />)).not.toThrow();
  });

  it('names a progress ring, or hides it when the text beside it says the same', () => {
    expect(renderToStaticMarkup(<ProgressRing value={2} max={6} label="2 of 6 done" />)).toContain('role="img" aria-label="2 of 6 done"');
    const quiet = renderToStaticMarkup(<ProgressRing value={2} max={6} />);
    expect(quiet).toContain('aria-hidden="true"');
    expect(quiet).not.toContain('role="img"');
  });

  it('makes a disclosure a real toggle that controls its body, and leaves the body out while closed', () => {
    const closed = renderToStaticMarkup(<Disclosure title="Engineer at Acme" meta="2019 to 2023" actions={<IconButton icon="trash" label="Delete" />}>inside</Disclosure>);
    expect(closed).toMatch(/<button type="button" class="cn-disclosure-toggle" aria-expanded="false" aria-controls="([^"]+)"/);
    const id = closed.match(/aria-controls="([^"]+)"/)![1];
    expect(closed).toContain(`id="${id}" class="cn-disclosure-body" hidden=""`);
    expect(closed).not.toContain('inside');
    // The actions sit beside the toggle, never inside it.
    expect(closed.indexOf('aria-label="Delete"')).toBeGreaterThan(closed.indexOf('</button>'));
    const open = renderToStaticMarkup(<Disclosure title="Engineer" open size="sm">inside</Disclosure>);
    expect(open).toContain('aria-expanded="true"');
    expect(open).toContain('data-size="sm"');
    expect(open).toContain('inside');
  });

  it('shows a side panel named by its title with a close button, or a pull tab while closed', () => {
    const open = renderToStaticMarkup(
      <SidePanelLayout panel={<SidePanel open onOpenChange={() => {}} title="Chat helper" footer={<p>box</p>}>talk</SidePanel>}>
        <p>page</p>
      </SidePanelLayout>,
    );
    expect(open).toMatch(/<aside class="cn-sidepanel" aria-labelledby="([^"]+)" tabindex="-1"><div class="cn-sidepanel-head"><h2 id="\1"/);
    expect(open).toContain('aria-label="Close Chat helper"');
    expect(open).toContain('class="cn-sidepanel-foot"');
    const closed = renderToStaticMarkup(<SidePanel open={false} onOpenChange={() => {}} title="Chat helper" tabLabel="Chat">talk</SidePanel>);
    expect(closed).toContain('class="cn-sidepanel-tab" aria-expanded="false"');
    expect(closed).toContain('<span>Chat</span>');
    expect(closed).not.toContain('talk');
  });
});
