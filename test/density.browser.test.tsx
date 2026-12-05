import '../styles/canopy.css';
import type { CDPSession } from '@vitest/browser-playwright';
import { createRoot } from 'react-dom/client';
import { expect, it } from 'vitest';
import { cdp, page } from 'vitest/browser';
import { Button, Canopy, List, NavItem, Row, SearchField, Segmented, Select, Table, TextField, TopBarItem } from '../src/index.js';

const brand = { name: 'Demo', accent: '#1A7F53' };

function Samples() {
  return (
    <>
      <List label="Tasks"><Row title="Review plan" /></List>
      <Table><caption>Tasks</caption><tbody><tr><td>Review plan</td></tr></tbody></Table>
      <NavItem href="#tasks">Tasks</NavItem>
      <TopBarItem href="#tasks">Tasks</TopBarItem>
      <TextField label="Title" />
      <Button>Save</Button>
      <Button size="sm">Edit</Button>
    </>
  );
}

it('switches rows, table cells, navigation and controls through the provider or root', async () => {
  await page.viewport(1024, 768);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const height = (scope: string, selector: string) =>
    host.querySelector(`${scope} ${selector}`)!.getBoundingClientRect().height;

  try {
    root.render(
      <>
        <Canopy brand={brand} className="default"><Samples /></Canopy>
        <Canopy brand={brand} density="compact" theme="light" className="compact">
          <Samples />
          <Canopy brand={brand} density="comfortable" className="reset"><Samples /></Canopy>
        </Canopy>
        <div className="cn-root" data-density="compact"><Canopy brand={brand} theme="light" className="inherited"><Samples /></Canopy></div>
      </>,
    );
    await expect.poll(() => host.querySelectorAll('.cn-row').length).toBe(4);
    expect(host.querySelector('.compact')?.getAttribute('data-density')).toBe('compact');
    for (const selector of ['.cn-row', 'td', '.cn-nav-item', '.cn-topbar-item', '.cn-input', '.cn-btn']) {
      expect(height('.compact', selector), selector).toBeLessThan(height('.default', selector));
      expect(height('.inherited', selector), selector).toBe(height('.compact', selector));
      expect(height('.reset', selector), selector).toBe(height('.default', selector));
    }
    expect(height('.compact', '.cn-btn')).toBe(32);
    expect(height('.default', '.cn-btn')).toBe(40);
    expect(height('.default', '.cn-btn-sm')).toBe(32);

    document.documentElement.dataset.density = 'compact';
    expect(height('.default', '.cn-btn')).toBe(32);
    expect(height('.reset', '.cn-btn')).toBe(40);
  } finally {
    delete document.documentElement.dataset.density;
    root.unmount();
    host.remove();
  }
});

it('gives compact controls and navigation 44px targets on a wide coarse-pointer screen', async () => {
  await page.viewport(1024, 768);
  const session = cdp() as CDPSession;
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  try {
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await expect.poll(() => matchMedia('(pointer: coarse)').matches).toBe(true);
    root.render(
      <Canopy brand={brand} density="compact">
        <Samples />
        <SearchField label="Search" value="Plan" onChange={() => {}} onClear={() => {}} />
        <Select aria-label="Sort"><option>Title</option></Select>
        <Segmented label="View" value="a" onChange={() => {}} options={[
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ]} />
      </Canopy>,
    );
    await expect.poll(() => host.querySelectorAll('.cn-seg > button').length).toBe(2);
    for (const selector of ['.cn-btn', '.cn-input', '.cn-select', '.cn-nav-item', '.cn-topbar-item', '.cn-seg > button', '.cn-search-clear']) {
      const targets = host.querySelectorAll(selector);
      expect(targets.length, selector).toBeGreaterThan(0);
      for (const target of targets) {
        const rect = target.getBoundingClientRect();
        expect(rect.height, selector).toBeGreaterThanOrEqual(44);
        expect(rect.width, selector).toBeGreaterThanOrEqual(44);
      }
    }
    expect(getComputedStyle(host.querySelector('.cn-input')!).fontSize).toBe('16px');
  } finally {
    root.unmount();
    host.remove();
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  }
});
