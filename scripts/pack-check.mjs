// Test registry-shaped tarballs outside the workspace, with no source aliases.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('..', import.meta.url));
const work = mkdtempSync(join(tmpdir(), 'canopy-pack-'));
// One file per component in scripts/pack-checks/, so parallel PRs do not edit the same lines.
const checkDir = join(root, 'scripts/pack-checks');
const components = [];
for (const file of readdirSync(checkDir).filter((f) => f.endsWith('.mjs')).sort()) {
  const spec = (await import(pathToFileURL(join(checkDir, file)).href)).default;
  assert(['core', 'blocks', 'rich-text'].includes(spec?.package), `${file}: package must be core, blocks or rich-text`);
  components.push({ file, ...spec });
}
// Wrap each snippet in its own block so components cannot clash on names.
const snippets = (pkgKey) => components.filter((c) => c.package === pkgKey && c.ssr)
  .map((c) => `{ // ${c.file}\n${c.ssr}\n}`).join('\n');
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
assert(import.meta.resolve('react-aria') && import.meta.resolve('react-stately'));
${snippets('core')}
console.log('Core alone renders without Tiptap');`);

  install(tarballs[1]);
  assertNoTiptap();
  check(`import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import * as core from '${packages[0].name}';
import * as pkg from '${packages[1].name}';
${snippets('blocks')}
console.log('Blocks render with the core brand, without Tiptap');`);

  install(tarballs[2]);
  check(`import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import * as core from '${packages[0].name}';
import * as pkg from '${packages[2].name}';
${snippets('rich-text')}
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
  const typeImports = ['core', 'blocks', 'rich-text'].map((key, i) => {
    const entries = components.filter((c) => c.package === key && c.types);
    const values = entries.flatMap((c) => c.types.values ?? []);
    const types = entries.flatMap((c) => c.types.types ?? []);
    return { values, types, line: values.length + types.length ? `import { ${[...values, ...types.map((t) => `type ${t}`)].join(', ')} } from '${packages[i].name}';` : '' };
  });
  const allValues = typeImports.flatMap((t) => t.values);
  const allTypes = typeImports.flatMap((t) => t.types).filter((t) => t !== 'AppBrand');
  writeFileSync(join(work, 'types.ts'), `${typeImports.map((t) => t.line).join('\n')}
const brand: AppBrand = { name: 'Types', accent: '#1A7F53' };
export const ok = [${[...allValues, 'brand'].join(', ')}];
export type Props = ${allTypes.join(' | ')};`);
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
