import '../styles/canopy.css';
import axe from 'axe-core';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import {
  Button,
  Canopy,
  ColorField,
  CopyField,
  HoldButton,
  Inline,
  Panel,
  SearchField,
  Segmented,
  Select,
  SelectField,
  Stack,
  TextField,
  type AppBrand,
  type ControlSize,
} from '../src/index.js';

type Theme = 'light' | 'dark';
const brand: AppBrand = { name: 'demo', accent: '#1A7F53', glyph: 'D' };

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  document.documentElement.style.margin = '0';
  document.documentElement.style.padding = '0';
  document.body.style.margin = '0';
  document.body.style.padding = '0';
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  root.unmount();
  host.remove();
});

async function nextFrame() {
  await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
}

function MixedControls({ size }: { size: ControlSize }) {
  return (
    <Stack gap={5}>
      <Inline align="end" data-testid={`form-row-${size}`}>
        <TextField label="Title" size={size} defaultValue="Quarterly plan" />
        <SelectField label="Status" size={size} defaultValue="open">
          <option value="open">Open</option>
          <option value="done">Done</option>
        </SelectField>
        <Button variant="primary" size={size}>
          Save
        </Button>
      </Inline>
      <Inline data-testid={`toolbar-row-${size}`}>
        <SearchField label="Search items" size={size} value="plan" onChange={() => {}} onClear={() => {}} />
        <Select aria-label="Sort by" size={size} defaultValue="due">
          <option value="due">Due date</option>
          <option value="name">Name</option>
        </Select>
        <Segmented
          label="Layout"
          size={size}
          value="list"
          onChange={() => {}}
          options={[
            { value: 'list', label: 'List' },
            { value: 'board', label: 'Board' },
          ]}
        />
        <Button size={size}>Export</Button>
        <HoldButton size={size} question="Delete items?" onConfirm={() => {}}>
          Delete
        </HoldButton>
      </Inline>
      <Inline align="end" data-testid={`extra-row-${size}`}>
        <ColorField label="Accent" size={size} value="#1A7F53" onChange={() => {}} />
        <CopyField label="Link" size={size} value="https://example.com/share" />
      </Inline>
    </Stack>
  );
}

describe.each(['light', 'dark'] as const)('Audit 12: two control heights in %s theme (browser)', (theme: Theme) => {
  it.each([
    ['md', 40],
    ['sm', 32],
  ] as const)('gives all controls exact %s height (%ipx), aligns mixed rows, and passes axe', async (size, expectedHeight) => {
    await page.viewport(1024, 768);
    root.render(
      <Canopy brand={brand} theme={theme} style={{ padding: 24 }}>
        <main>
          <Panel>
            <MixedControls size={size} />
          </Panel>
        </main>
      </Canopy>,
    );
    await nextFrame();

    // Form row: TextField input, SelectField select, and Button share exact height, top and bottom
    const formRow = host.querySelector(`[data-testid="form-row-${size}"]`)!;
    const formInput = formRow.querySelector<HTMLInputElement>('input.cn-input')!;
    const formSelect = formRow.querySelector<HTMLSelectElement>('select.cn-select')!;
    const formButton = formRow.querySelector<HTMLButtonElement>('button.cn-btn')!;

    for (const [name, el] of [
      ['TextField', formInput],
      ['SelectField', formSelect],
      ['Button', formButton],
    ] as const) {
      expect(Math.round(el.getBoundingClientRect().height), `${size} ${name} height`).toBe(expectedHeight);
    }
    const inputRect = formInput.getBoundingClientRect();
    const selectRect = formSelect.getBoundingClientRect();
    const buttonRect = formButton.getBoundingClientRect();
    expect(Math.abs(inputRect.top - selectRect.top)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(inputRect.top - buttonRect.top)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(inputRect.bottom - buttonRect.bottom)).toBeLessThanOrEqual(0.5);

    // Toolbar row: SearchField, Select, Segmented, Button, HoldButton all share exact height
    const toolbar = host.querySelector(`[data-testid="toolbar-row-${size}"]`)!;
    const searchWrap = toolbar.querySelector<HTMLElement>('.cn-search')!;
    const searchInput = toolbar.querySelector<HTMLInputElement>('.cn-search input.cn-input')!;
    const bareSelect = toolbar.querySelector<HTMLSelectElement>('select.cn-select')!;
    const segmented = toolbar.querySelector<HTMLElement>('.cn-seg')!;
    const button = toolbar.querySelector<HTMLButtonElement>('button.cn-btn')!;
    const hold = toolbar.querySelector<HTMLButtonElement>('button.cn-hold')!;

    for (const [name, el] of [
      ['SearchField wrapper', searchWrap],
      ['SearchField input', searchInput],
      ['Select', bareSelect],
      ['Segmented', segmented],
      ['Button', button],
      ['HoldButton', hold],
    ] as const) {
      expect(Math.round(el.getBoundingClientRect().height), `${size} ${name} height`).toBe(expectedHeight);
    }

    // ColorField swatch + hex input and CopyField input + button also match
    const extra = host.querySelector(`[data-testid="extra-row-${size}"]`)!;
    const swatch = extra.querySelector<HTMLInputElement>('.cn-color-swatch')!;
    const hexInput = extra.querySelector<HTMLInputElement>('.cn-color-hex')!;
    const copyInput = extra.querySelector<HTMLInputElement>('.cn-copy .cn-input')!;
    const copyButton = extra.querySelector<HTMLButtonElement>('.cn-copy .cn-btn')!;
    for (const [name, el] of [
      ['ColorField swatch', swatch],
      ['ColorField hex', hexInput],
      ['CopyField input', copyInput],
      ['CopyField button', copyButton],
    ] as const) {
      expect(Math.round(el.getBoundingClientRect().height), `${size} ${name} height`).toBe(expectedHeight);
    }

    const results = await axe.run(host);
    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
  });
});

describe('Audit 12: token overrides and 44px touch targets (browser)', () => {
  it('drives every control height through --cn-control-h and --cn-control-h-sm', async () => {
    await page.viewport(1024, 768);
    root.render(
      <Canopy
        brand={brand}
        theme="light"
        style={{ padding: 24, '--cn-control-h': '36px', '--cn-control-h-sm': '28px' } as React.CSSProperties}
      >
        <Panel>
          <Stack gap={4}>
            <MixedControls size="md" />
            <MixedControls size="sm" />
          </Stack>
        </Panel>
      </Canopy>,
    );
    await nextFrame();

    for (const [size, expected] of [
      ['md', 36],
      ['sm', 28],
    ] as const) {
      const toolbar = host.querySelector(`[data-testid="toolbar-row-${size}"]`)!;
      for (const sel of ['.cn-search', 'select.cn-select', '.cn-seg', 'button.cn-btn', 'button.cn-hold']) {
        const el = toolbar.querySelector<HTMLElement>(sel)!;
        expect(Math.round(el.getBoundingClientRect().height), `override ${size} ${sel}`).toBe(expected);
      }
    }
  });

  it('keeps 44px touch hit areas at phone width (375px) while preserving visual control heights', async () => {
    await page.viewport(375, 667);
    root.render(
      <Canopy brand={brand} theme="light" style={{ padding: 16 }}>
        <Panel>
          <Stack gap={5}>
            <MixedControls size="md" />
            <MixedControls size="sm" />
          </Stack>
        </Panel>
      </Canopy>,
    );
    await nextFrame();

    for (const [size, visualHeight] of [
      ['md', 40],
      ['sm', 32],
    ] as const) {
      const toolbar = host.querySelector(`[data-testid="toolbar-row-${size}"]`)!;
      const btn = toolbar.querySelector<HTMLButtonElement>('button.cn-btn')!;
      const hold = toolbar.querySelector<HTMLButtonElement>('button.cn-hold')!;
      const segBtn = toolbar.querySelector<HTMLButtonElement>('.cn-seg > button')!;
      const clearBtn = toolbar.querySelector<HTMLButtonElement>('.cn-search-clear')!;

      expect(Math.round(btn.getBoundingClientRect().height), `phone ${size} btn visual`).toBe(visualHeight);
      expect(Math.round(hold.getBoundingClientRect().height), `phone ${size} hold visual`).toBe(visualHeight);
      expect(getComputedStyle(hold).overflow).not.toBe('hidden');

      for (const [name, el] of [
        ['Button', btn],
        ['HoldButton', hold],
        ['Segmented button', segBtn],
        ['Search clear', clearBtn],
      ] as const) {
        const after = getComputedStyle(el, '::after');
        expect(after.content, `phone ${size} ${name} ::after`).not.toBe('none');
        expect(parseFloat(after.height), `phone ${size} ${name} hit height`).toBeGreaterThanOrEqual(44);
      }
    }
  });
});
