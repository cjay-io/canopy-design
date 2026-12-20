// Test registry-shaped tarballs outside the workspace, with no source aliases.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('..', import.meta.url));
const work = mkdtempSync(join(tmpdir(), 'canopy-pack-'));
const dirs = [root, join(root, 'packages/blocks'), join(root, 'packages/rich-text')];
const packages = dirs.map((dir) => JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')));
const run = (cmd, args, cwd = work) => execFileSync(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' });
const pnpm = (args, cwd) => run(process.execPath, [process.env.npm_execpath, ...args], cwd);
// Windows cannot exec a .cmd shim directly. Invoke npm's JS entry point there.
const npm = (args) => process.platform === 'win32'
  ? run(process.execPath, [join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js'), ...args])
  : run('npm', args);
const install = (...args) => npm(['install', '--ignore-scripts', '--no-audit', '--no-fund', '--loglevel=error', ...args]);
const check = (source) => {
  writeFileSync(join(work, 'check.mjs'), source);
  process.stdout.write(run(process.execPath, ['check.mjs']));
};

try {
  assert(packages.every((pkg) => pkg.version === packages[0].version), 'Workspace package versions differ');
  const tarballs = packages.map((pkg, i) => {
    process.stdout.write(pnpm(['pack', '--pack-destination', work], dirs[i]));
    const tarball = join(work, `${pkg.name.replace('@', '').replace('/', '-')}-${pkg.version}.tgz`);
    const files = run('tar', ['-tzf', tarball]).split(/\r?\n/).filter(Boolean);
    assert.equal(files.filter((f) => !/^package\/(dist\/|package\.json$|README\.md$|LICENSE$)/.test(f)).length, 0, 'Unexpected tarball files');
    const packed = JSON.parse(run('tar', ['-xOf', tarball, 'package/package.json']));
    assert(!JSON.stringify(packed).includes('workspace:'), 'Packed manifest contains workspace links');
    if (i) assert.equal(packed.peerDependencies[packages[0].name], `^${packages[0].version}`);
    else {
      assert(packed.dependencies?.['react-aria'], 'React Aria must be a core runtime dependency');
      assert(packed.dependencies?.['react-stately'], 'React Stately must be a core runtime dependency');
      assert(packed.dependencies?.['@internationalized/date'], '@internationalized/date must be a core runtime dependency');
    }
    return tarball;
  });
  writeFileSync(join(work, 'package.json'), JSON.stringify({ name: 'canopy-pack-check', private: true, type: 'module' }));
  install(tarballs[0], 'react@19', 'react-dom@19', '@types/react@19', '@types/react-dom@19');
  const assertNoTiptap = () => assert(!existsSync(join(work, 'node_modules/@tiptap')), 'Optional editor leaked into install');
  assertNoTiptap();
  check(`import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import * as core from '${packages[0].name}';
assert(!('RichTextField' in core) && !('Hero' in core));
const html = renderToString(h(core.Canopy, { brand: { name: 'Pack check', accent: '#1A7F53' } }, h(core.Button, null, 'Save'), h(core.TextField, { label: 'Name' }), h(core.Breadcrumbs, { items: [{ key: 'home', label: 'Home', href: '/' }, { key: 'page', label: 'Current' }] }), h(core.Banner, { tone: 'success', heading: 'Success: ready' }, 'Packed banner body'), h(core.Pagination, { page: 2, pageCount: 5, onPageChange() {} }), h(core.AttributionLink, { href: 'https://example.com/?ref=widget', label: 'Powered by Example', external: true }), h(core.FlowDiagram, { label: 'Pack flow', nodes: [{ id: 'a', title: 'Start step' }, { id: 'b', title: 'Next step', problems: ['Check target'] }], edges: [{ from: 'a', to: 'b', label: 'Go' }], start: 'a', selected: 'b' })));
assert.equal(typeof core.Tooltip, 'function');
assert.equal(typeof core.Popover, 'function');
assert.equal(typeof core.PopoverSurface, 'function');
const tooltipHtml = renderToString(h(core.Tooltip, { defaultOpen: true, content: 'Optional help', trigger: (props, ref) => h(core.Button, { ...props, ref }, 'Named trigger') }));
assert(tooltipHtml.includes('Named trigger') && !tooltipHtml.includes('role="tooltip"') && !tooltipHtml.includes('aria-describedby'));
assert.equal(typeof core.Slider, 'function');
const sliderHtml = renderToString(h(core.Slider, { label: 'Volume', min: 10, max: 90, step: 5, defaultValue: 45, name: 'volume', formatValue: (v) => v + '%' }));
assert(sliderHtml.includes('Volume') && sliderHtml.includes('type="range"') && sliderHtml.includes('value="45"') && sliderHtml.includes('45%</output>'));
assert.equal(typeof core.Combobox, 'function');
const comboHtml = renderToString(h(core.Combobox, { label: 'City', options: [{ id: 'lis', label: 'Lisbon' }, { id: 'lon', label: 'London' }], defaultValue: 'lon', name: 'city' }));
assert(comboHtml.includes('City') && comboHtml.includes('role="combobox"') && comboHtml.includes('value="London"') && comboHtml.includes('value="lon"') && !comboHtml.includes('role="listbox"'));
assert.equal(typeof core.DatePicker, 'function');
const dateHtml = renderToString(h(core.DatePicker, { label: 'Start date', defaultValue: '2024-02-29', name: 'start', locale: 'en-GB' }));
assert(dateHtml.includes('Start date') && dateHtml.includes('role="spinbutton"') && dateHtml.includes('value="2024-02-29"') && dateHtml.includes('aria-haspopup="dialog"') && !dateHtml.includes('role="dialog"'));
assert.equal(core.toIsoDate(new Date(2024, 1, 29, 23, 30)), '2024-02-29');
assert.equal(core.fromIsoDate('2023-02-29'), null);
const popoverHtml = renderToString(h(core.Popover, { defaultOpen: true, title: 'Filters', trigger: (props, ref) => h(core.Button, { ...props, ref }, 'Open filters') }, h('p', null, 'Body')));
assert(popoverHtml.includes('Open filters') && popoverHtml.includes('aria-haspopup="dialog"') && popoverHtml.includes('aria-expanded="false"') && !popoverHtml.includes('aria-controls') && !popoverHtml.includes('role="dialog"'));
const sortableHtml = renderToString(h(core.SortableTable, { label: 'Packed rows', columns: [{ key: 'n', label: 'Name', sortable: true, value: (r) => r.n }], rows: [{ n: 'Item 10' }, { n: 'Item 2' }], getRowKey: (r) => r.n, defaultSortDescriptor: { column: 'n', direction: 'ascending' } }));
assert(sortableHtml.includes('role="grid"') && sortableHtml.includes('aria-sort="ascending"') && sortableHtml.indexOf('Item 2') < sortableHtml.indexOf('Item 10'));
assert.deepEqual(core.sortRows([{ v: 2 }, { v: 1 }], [{ key: 'v', label: 'V', value: (r) => r.v }], { column: 'v', direction: 'ascending' }).map((r) => r.v), [1, 2]);
assert.equal(typeof core.ChatPanel, 'function');
assert.equal(typeof core.ToolCallCard, 'function');
assert.equal(typeof core.ChatComposer, 'function');
assert.equal(typeof core.useDictation, 'function');
const chatHtml = renderToString(h(core.Canopy, { brand: { name: 'Pack chat', accent: '#1A7F53' } }, h(core.ChatPanel, { label: 'Conversation', composer: h(core.ChatComposer, { value: '', onChange() {}, onSend() {}, dictation: true }) }, h(core.ToolCallCard, { name: 'Search ledger', status: 'done' }))));
assert(chatHtml.includes('cn-chat') && chatHtml.includes('Search ledger') && chatHtml.includes('cn-chat-composer'));
assert(import.meta.resolve('react-aria') && import.meta.resolve('react-stately'));
assert(html.includes('Save') && html.includes('cn-root') && html.includes('cn-breadcrumbs') && html.includes('cn-pagination') && html.includes('cn-banner') && html.includes('Packed banner body') && html.includes('aria-current="page"') && html.includes('cn-attribution') && html.includes('Powered by Example') && html.includes('cn-flow') && html.includes('Start step') && html.includes('Check target'));
assert.equal(core.layoutFlow([{ id: 'a', title: 'Start' }, { id: 'b', title: 'End' }], [{ from: 'a', to: 'b' }], 'a').layerCount, 2);
assert(core.attributionLinkHtml({ href: 'https://example.com/?ref=email', label: 'Powered by Example', inlineStyles: true }).includes('cn-attribution'));
console.log('Core alone renders without Tiptap');`);

  install(tarballs[1]);
  assertNoTiptap();
  check(`import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { Canopy } from '${packages[0].name}';
import { Hero, SiteHeader } from '${packages[1].name}';
const html = renderToString(h(Canopy, { brand: { name: 'Shared brand', accent: '#1A7F53' } }, h(SiteHeader), h(Hero, { title: 'Hello' })));
assert(html.includes('Shared brand') && html.includes('Hello'));
console.log('Blocks render with the core brand, without Tiptap');`);

  install(tarballs[2]);
  check(`import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { RichText, RichTextField, AttachedFiles, safeImageUrl } from '${packages[2].name}';
assert.equal(typeof RichTextField, 'function');
assert.equal(safeImageUrl('javascript:alert(1)'), null);
// Tiptap mounts its editor on the client; its existing SSR output is an empty host.
assert.equal(renderToString(h(RichText, { value: '**Hello**' })), '<div></div>');
assert(renderToString(h(AttachedFiles, { files: [{ key: '1', name: 'notes.txt', size: 42 }], onRemove() {} })).includes('notes.txt'));
console.log('Rich text imports and renders on the server');`);

  for (const pkg of packages) {
    const installed = join(work, 'node_modules', pkg.name, 'dist');
    const modules = readdirSync(installed, { recursive: true }).filter((f) => f.endsWith('.js'));
    assert(modules.length > 0, `${pkg.name} has no JS`);
    for (const file of modules) assert(readFileSync(join(installed, file), 'utf8').startsWith("'use client';"), `${pkg.name}/${file} is missing use client`);
    const cssExports = Object.keys(pkg.exports).filter((key) => /\.(css|json)$/.test(key));
    check(`import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
for (const key of ${JSON.stringify(cssExports)}) assert(readFileSync(require.resolve('${pkg.name}/' + key.slice(2)), 'utf8').length > 0);`);
  }
  writeFileSync(join(work, 'types.ts'), `import { Canopy, Button, Breadcrumbs, Pagination, Banner, Tooltip, Slider, Popover, PopoverSurface, ChatPanel, ToolCallCard, ChatComposer, useDictation, type TooltipProps, type SliderProps, type BannerProps, type PopoverProps, type PopoverSurfaceProps, type PaginationProps, type ChatPanelProps, type ToolCallCardProps, type ChatComposerProps, type DictationControls, AttributionLink, attributionLinkHtml, FlowDiagram, layoutFlow, type AppBrand, type BreadcrumbsProps, type BreadcrumbItem, type AttributionLinkProps, type AttributionLinkHtmlOptions, type FlowDiagramProps, type FlowNode, type FlowEdge, type FlowLayout } from '${packages[0].name}';
import { Hero, type HeroProps } from '${packages[1].name}';
import { RichTextField, type RichTextFieldProps } from '${packages[2].name}';
const brand: AppBrand = { name: 'Types', accent: '#1A7F53' };
export const ok = [Canopy, Button, Breadcrumbs, Pagination, Banner, Tooltip, Slider, Popover, PopoverSurface, ChatPanel, ToolCallCard, ChatComposer, useDictation, AttributionLink, attributionLinkHtml, FlowDiagram, layoutFlow, Hero, RichTextField, brand];
export type Props = BannerProps | TooltipProps | SliderProps | PopoverProps | PopoverSurfaceProps | PaginationProps | ChatPanelProps | ToolCallCardProps | ChatComposerProps | DictationControls | BreadcrumbsProps | BreadcrumbItem | AttributionLinkProps | AttributionLinkHtmlOptions | FlowDiagramProps | FlowNode | FlowEdge | FlowLayout | HeroProps | RichTextFieldProps;`);
  for (const resolution of ['NodeNext', 'Bundler']) {
    writeFileSync(join(work, 'tsconfig.json'), JSON.stringify({ compilerOptions: {
      target: 'ES2022', module: resolution === 'NodeNext' ? 'NodeNext' : 'ESNext', moduleResolution: resolution,
      strict: true, noEmit: true, skipLibCheck: false, jsx: 'react-jsx', types: [],
    }, files: ['types.ts'] }));
    run(process.execPath, [require.resolve('typescript/bin/tsc'), '-p', work]);
    console.log(`All package types resolve under ${resolution}`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
