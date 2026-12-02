// Build one package. Core builds before its dependants.
import { execFileSync } from 'node:child_process';
import { copyFileSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('..', import.meta.url));
const packageRoot = process.argv[2] ? resolve(process.argv[2]) : root;
const pkg = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8'));
const dist = join(packageRoot, 'dist');
rmSync(dist, { recursive: true, force: true });
execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'), '-p', join(packageRoot, 'tsconfig.build.json')], { stdio: 'inherit' });

const directive = "'use client';\n";
for (const file of readdirSync(dist, { recursive: true })) {
  if (!file.endsWith('.js')) continue;
  const path = join(dist, file);
  const code = readFileSync(path, 'utf8');
  if (!code.startsWith(directive)) writeFileSync(path, directive + code);
}

const assets = packageRoot === root
  ? ['styles/canopy.css', 'styles/tokens.css', 'tokens.json']
  : [`styles/${pkg.name.endsWith('rich-text') ? 'rich-text' : 'blocks'}.css`];
for (const file of assets) copyFileSync(join(packageRoot, file), join(dist, file.split('/').pop()));
console.log(`Built ${pkg.name}`);
