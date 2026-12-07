import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  Button,
  Canopy,
  ColorField,
  CopyField,
  HoldButton,
  SearchField,
  Segmented,
  Select,
  SelectField,
  TextField,
} from '../src/index.js';

const canopyCss = readFileSync(new URL('../styles/canopy.css', import.meta.url), 'utf8');
const brand = { name: 'demo', accent: '#1A7F53', glyph: 'D' };
const html = (node: React.ReactNode) => renderToStaticMarkup(<Canopy brand={brand}>{node}</Canopy>);

function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = canopyCss.match(new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`, 'm'));
  expect(match, `missing CSS rule for ${selector}`).not.toBeNull();
  return match![1]!;
}

describe('Audit 12: control height tokens in styles/canopy.css', () => {
  it.each(['.cn-btn', '.cn-input', '.cn-select', '.cn-hold', '.cn-seg', '.cn-color-swatch'])('%s uses --cn-control-h', (selector) => {
    expect(ruleBody(selector)).toContain('var(--cn-control-h)');
  });

  it.each(['.cn-btn-sm', '.cn-input-sm', '.cn-select-sm', '.cn-hold-sm', '.cn-seg-sm'])('%s uses --cn-control-h-sm', (selector) => {
    expect(ruleBody(selector)).toContain('var(--cn-control-h-sm)');
  });

  it('removes legacy mismatched literal heights from field selects and search inputs', () => {
    expect(ruleBody('.cn-field .cn-select')).not.toMatch(/height\s*:/);
    expect(ruleBody('.cn-search .cn-input')).not.toMatch(/height\s*:/);
  });

  it('keeps 44px touch targets on buttons, hold buttons and segmented controls without clipping .cn-hold', () => {
    expect(ruleBody('.cn-hold')).not.toContain('overflow: hidden');
    const touchBlock = canopyCss.match(/\/\* Touch targets[\s\S]*?\n\}\n/)?.[0] ?? '';
    for (const sel of ['.cn-btn::after', '.cn-btn-sm::after', '.cn-hold::after', '.cn-seg > button::after', '.cn-icon-btn::after']) {
      expect(touchBlock, sel).toContain(sel);
    }
  });
});

describe('Audit 12: compact size="sm" SSR markup across controls', () => {
  it('renders default and compact classes on every control', () => {
    expect(html(<Button size="sm">Save</Button>)).toContain('cn-btn-sm');
    expect(html(<TextField label="Name" size="sm" />)).toContain('cn-input-sm');
    expect(
      html(
        <Select aria-label="Sort" size="sm" defaultValue="a">
          <option value="a">A</option>
        </Select>,
      ),
    ).toContain('cn-select-sm');
    expect(
      html(
        <SelectField label="Sort" size="sm" defaultValue="a">
          <option value="a">A</option>
        </SelectField>,
      ),
    ).toContain('cn-select-sm');
    const search = html(<SearchField label="Search" size="sm" value="hi" onChange={() => {}} onClear={() => {}} />);
    expect(search).toContain('cn-search-sm');
    expect(search).toContain('cn-input-sm');
    expect(
      html(
        <HoldButton size="sm" question="Delete?" onConfirm={() => {}}>
          Delete
        </HoldButton>,
      ),
    ).toContain('cn-hold-sm');
    expect(
      html(
        <HoldButton size="sm" confirm="dialog" question="Delete?" onConfirm={() => {}}>
          Delete
        </HoldButton>,
      ),
    ).toContain('cn-hold-sm');
    expect(
      html(
        <Segmented
          label="View"
          size="sm"
          value="list"
          onChange={() => {}}
          options={[
            { value: 'list', label: 'List' },
            { value: 'board', label: 'Board' },
          ]}
        />,
      ),
    ).toContain('cn-seg-sm');
    const color = html(<ColorField label="Accent" size="sm" value="#1A7F53" onChange={() => {}} />);
    expect(color).toContain('data-size="sm"');
    expect(color).toContain('cn-input-sm');
    const copy = html(<CopyField label="Token" size="sm" value="tok_123" />);
    expect(copy).toContain('cn-input-sm');
    expect(copy).toContain('cn-btn-sm');
  });
});
