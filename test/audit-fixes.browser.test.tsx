import '../styles/canopy.css';
import axe from 'axe-core';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import {
  BottomSheet,
  Button,
  Canopy,
  Check,
  ColorField,
  CountTile,
  Dialog,
  List,
  Notice,
  Panel,
  RadioGroup,
  Row,
  SelectField,
  Stack,
  Stat,
  Switch,
  Table,
  TextField,
  Tile,
  Tiles,
  TriSwitch,
  type AppBrand,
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

function resolveColor(rootEl: Element, expr: string): string {
  const probe = document.createElement('span');
  probe.style.color = expr;
  rootEl.append(probe);
  const rgb = getComputedStyle(probe).color;
  probe.remove();
  return rgb;
}

describe.each(['light', 'dark'] as const)('Audit fixes 1-8 in %s theme (browser)', (theme: Theme) => {
  it('renders warm --cn-focus outline on focused text fields without accent border swap', async () => {
    await page.viewport(1024, 768);
    root.render(
      <Canopy brand={brand} theme={theme} style={{ padding: 24 }}>
        <Panel>
          <Stack gap={4}>
            <TextField label="Editable" defaultValue="Hello" />
            <TextField label="Read only" readOnly defaultValue="Shown only" />
            <TextField label="Disabled" disabled defaultValue="Locked" />
            <SelectField label="Choice" defaultValue="a">
              <option value="a">Alpha</option>
            </SelectField>
            <SelectField label="Disabled choice" disabled defaultValue="a">
              <option value="a">Alpha</option>
            </SelectField>
            <ColorField label="Tint" value="#1A7F53" onChange={() => {}} />
          </Stack>
        </Panel>
      </Canopy>,
    );
    await nextFrame();

    const cnRoot = host.querySelector('.cn-root')!;
    const focusRgb = resolveColor(cnRoot, 'var(--cn-focus)');
    const accentRgb = resolveColor(cnRoot, 'var(--cn-accent)');
    const edgeRgb = resolveColor(cnRoot, 'var(--cn-edge)');
    const surfaceRgb = resolveColor(cnRoot, 'var(--cn-surface)');
    const sunkRgb = resolveColor(cnRoot, 'var(--cn-surface-sunk)');

    const editable = host.querySelector<HTMLInputElement>('input[value="Hello"]')!;
    const readOnly = host.querySelector<HTMLInputElement>('input[value="Shown only"]')!;
    const disabled = host.querySelector<HTMLInputElement>('input[value="Locked"]')!;
    const select = host.querySelectorAll<HTMLSelectElement>('select')[0]!;
    const disabledSelect = host.querySelectorAll<HTMLSelectElement>('select')[1]!;

    // Editable vs read-only vs disabled appearance
    expect(getComputedStyle(editable).borderTopColor).toBe(edgeRgb);
    expect(getComputedStyle(editable).backgroundColor).toBe(surfaceRgb);
    expect(getComputedStyle(readOnly).backgroundColor).toBe(sunkRgb);
    expect(getComputedStyle(disabled).backgroundColor).toBe(sunkRgb);
    expect(getComputedStyle(disabled).cursor).toBe('not-allowed');
    expect(getComputedStyle(select).borderTopColor).toBe(edgeRgb);
    expect(getComputedStyle(disabledSelect).backgroundColor).toBe(sunkRgb);
    expect(getComputedStyle(disabledSelect).cursor).toBe('not-allowed');

    // Click/focus the editable field: gets warm --cn-focus outline and keeps edge border (no accent swap)
    await userEvent.click(editable);
    await nextFrame();
    const focusedStyle = getComputedStyle(editable);
    expect(focusedStyle.outlineStyle).not.toBe('none');
    expect(parseFloat(focusedStyle.outlineWidth)).toBeGreaterThanOrEqual(2);
    expect(focusedStyle.outlineColor).toBe(focusRgb);
    expect(focusedStyle.borderTopColor).not.toBe(accentRgb);
    expect(focusedStyle.boxShadow).toBe('none');

    // Keyboard-focus the SelectField and ColorField swatch: both get the warm --cn-focus outline
    await userEvent.tab(); // -> Read only
    await userEvent.tab(); // -> Choice (select)
    await nextFrame();
    expect(document.activeElement).toBe(select);
    const selectFocus = getComputedStyle(select);
    expect(selectFocus.outlineStyle).not.toBe('none');
    expect(selectFocus.outlineColor).toBe(focusRgb);
    expect(selectFocus.borderTopColor).not.toBe(accentRgb);

    await userEvent.tab(); // -> Color swatch
    await nextFrame();
    const swatch = host.querySelector<HTMLInputElement>('.cn-color-swatch')!;
    expect(document.activeElement).toBe(swatch);
    const swatchFocus = getComputedStyle(swatch);
    expect(swatchFocus.outlineStyle).not.toBe('none');
    expect(swatchFocus.outlineColor).toBe(focusRgb);
    expect(swatchFocus.borderTopColor).not.toBe(accentRgb);
    expect(swatchFocus.boxShadow).toBe('none');
  });

  it('uses sentence-case 12px labels, tabular numerals, not-allowed disabled checks/radios, and passes axe on done rows and switches', async () => {
    await page.viewport(1024, 768);
    root.render(
      <Canopy brand={brand} theme={theme} style={{ padding: 24 }}>
        <main>
          <Panel>
            <Stack gap={5}>
              <span className="cn-eyebrow">Section label</span>
              <CountTile label="12 items">12</CountTile>
              <Tiles>
                <Stat label="Done this week" value={23} />
                <Tile label="Open" value={8} />
              </Tiles>
              <Table>
                <thead>
                  <tr>
                    <th scope="col">Item</th>
                    <th scope="col" data-numeric>Count</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Tasks</td>
                    <td data-numeric>14</td>
                  </tr>
                </tbody>
              </Table>
              <List label="Tasks">
                <Row lead={<Check label="Complete Send invoice" defaultChecked />} title="Send the invoice" done />
                <Row lead={<Check label="Locked item" disabled />} title="Locked item" />
              </List>
              <RadioGroup
                label="Reminder"
                value="now"
                onChange={() => {}}
                options={[
                  { value: 'now', label: 'At the time' },
                  { value: 'never', label: 'Never', disabled: true },
                ]}
              />
              <Switch label="Compact rows" />
              <TriSwitch
                label="Email digests"
                value="off"
                onChange={() => {}}
                options={[
                  { value: 'off', label: 'Off' },
                  { value: 'weekly', label: 'Weekly' },
                  { value: 'daily', label: 'Daily' },
                ]}
              />
              <Notice tone="danger">Something went wrong.</Notice>
              <Button variant="danger">Delete</Button>
            </Stack>
          </Panel>
        </main>
      </Canopy>,
    );
    await nextFrame();

    // Sentence-case 12px labels
    for (const sel of ['.cn-eyebrow', '.cn-stat-label', '.cn-tile-label', '.cn-table thead th']) {
      const el = host.querySelector(sel)!;
      const st = getComputedStyle(el);
      expect(st.textTransform, sel).toBe('none');
      expect(st.fontSize, sel).toBe('12px');
    }

    // Tabular figures
    for (const sel of ['.cn-stat-value', '.cn-tile-value', '.cn-count-tile']) {
      const el = host.querySelector(sel)!;
      expect(getComputedStyle(el).fontVariantNumeric, sel).toContain('tabular-nums');
    }

    // Disabled check & radio cursor
    const disabledCheck = host.querySelector<HTMLInputElement>('.cn-check input:disabled')!;
    const disabledRadio = host.querySelector<HTMLInputElement>('.cn-radio input:disabled')!;
    expect(getComputedStyle(disabledCheck).cursor).toBe('not-allowed');
    expect(getComputedStyle(disabledRadio).cursor).toBe('not-allowed');

    // Switch and TriSwitch off tracks use --cn-track-off
    const cnRoot = host.querySelector('.cn-root')!;
    const trackOffRgb = resolveColor(cnRoot, 'var(--cn-track-off)');
    const switchInput = host.querySelector<HTMLInputElement>('.cn-switch input')!;
    const triTrack = host.querySelector<HTMLElement>('.cn-tri-track')!;
    expect(getComputedStyle(switchInput).backgroundColor).toBe(trackOffRgb);
    expect(getComputedStyle(triTrack).backgroundColor).toBe(trackOffRgb);

    // axe accessibility check (includes done row contrast!)
    const results = await axe.run(host);
    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
  });

  it('keeps overlays within viewport width without 100vw overflow at phone width (375px)', async () => {
    await page.viewport(375, 667);
    root.render(
      <Canopy brand={brand} theme={theme}>
        <Dialog open onClose={() => {}} title="Confirm">
          <p>Inside dialog</p>
        </Dialog>
      </Canopy>,
    );
    await nextFrame();
    const dialog = host.querySelector<HTMLDialogElement>('dialog.cn-dialog')!;
    expect(dialog.getBoundingClientRect().width).toBeLessThanOrEqual(375);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(375);

    root.render(
      <Canopy brand={brand} theme={theme}>
        <BottomSheet open onClose={() => {}} title="Options">
          <p>Inside sheet</p>
        </BottomSheet>
      </Canopy>,
    );
    await nextFrame();
    const sheet = host.querySelector<HTMLDialogElement>('dialog.cn-sheet')!;
    expect(sheet.getBoundingClientRect().width).toBeLessThanOrEqual(375);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(375);
  });
});
