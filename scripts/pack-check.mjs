// Checks the package as a stranger gets it: packs the tarball, installs it
// into an empty project with npm, then renders components with plain Node
// (no TypeScript, no bundler) and checks the CSS and tokens resolve.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const work = mkdtempSync(join(tmpdir(), 'canopy-pack-'));
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' });

try {
  const tarball = run('pnpm', ['pack', '--pack-destination', work], root).trim().split('\n').pop();
  const files = run('tar', ['-tzf', tarball], work).split('\n').filter(Boolean);
  const stray = files.filter((f) => !/^package\/(dist\/|package\.json$|README\.md$|LICENSE)/.test(f));
  if (stray.length) throw new Error(`Unexpected files in the tarball:\n${stray.join('\n')}`);

  writeFileSync(join(work, 'package.json'), JSON.stringify({ name: 'canopy-pack-check', private: true, type: 'module' }));
  run('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error', tarball, 'react@19', 'react-dom@19'], work);

  // React Server Component frameworks need the directive on every module, nested ones included.
  const installed = join(work, 'node_modules', pkg.name, 'dist');
  const modules = readdirSync(installed, { recursive: true }).filter((f) => f.endsWith('.js'));
  const bare = modules.filter((f) => !readFileSync(join(installed, f), 'utf8').startsWith("'use client';"));
  if (!modules.length) throw new Error('No modules in dist/');
  if (bare.length) throw new Error(`Modules without 'use client':\n${bare.join('\n')}`);
  console.log(`'use client' leads all ${modules.length} modules`);

  writeFileSync(
    join(work, 'check.mjs'),
    `import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import * as canopy from '${pkg.name}';
const { Canopy, Button, TextField, Dialog } = canopy;
const html = renderToString(
  h(Canopy, { brand: { name: 'Check', accent: '#1A7F53' } },
    h(Button, null, 'Save'),
    h(TextField, { label: 'Name' }),
  ),
);
if (!html.includes('Save') || !html.includes('cn-root')) throw new Error('Render failed: ' + html);
if (typeof Dialog !== 'function') throw new Error('Dialog missing');
const require = createRequire(import.meta.url);
for (const sub of ['canopy.css', 'tokens.css', 'tokens.json']) {
  const path = require.resolve('${pkg.name}/' + sub);
  if (!readFileSync(path, 'utf8').length) throw new Error(sub + ' is empty');
}
console.log('Rendered ' + Object.keys(canopy).length + ' exports from the packed tarball');
`,
  );
  process.stdout.write(run('node', ['check.mjs'], work));

  writeFileSync(
    join(work, 'types.ts'),
    `import { Button, Canopy, type AppBrand } from '${pkg.name}';\nconst brand: AppBrand = { name: 'Check', accent: '#1A7F53' };\nexport const ok = [Button, Canopy, brand];\n`,
  );
  writeFileSync(
    join(work, 'tsconfig.json'),
    JSON.stringify({ compilerOptions: { module: 'NodeNext', moduleResolution: 'NodeNext', strict: true, noEmit: true, skipLibCheck: false, jsx: 'react-jsx', types: [] }, files: ['types.ts'] }),
  );
  run('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error', '@types/react@19', '@types/react-dom@19'], work);
  run(join(root, 'node_modules/.bin/tsc'), ['-p', work], work);
  console.log('Types resolve under NodeNext');
} finally {
  rmSync(work, { recursive: true, force: true });
}
