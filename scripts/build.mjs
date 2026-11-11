// Builds the published package into dist/: ES modules and type declarations
// from src/ (tsc), a 'use client' line on every module so React Server
// Component frameworks treat Canopy as client code, and the CSS and tokens.
import { execFileSync } from 'node:child_process';
import { copyFileSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');

rmSync(dist, { recursive: true, force: true });
execFileSync(join(root, 'node_modules/.bin/tsc'), ['-p', join(root, 'tsconfig.build.json')], { stdio: 'inherit' });

const directive = "'use client';\n";
// Nested modules too: tsc writes subfolders when src/ has them.
for (const file of readdirSync(dist, { recursive: true })) {
  if (!file.endsWith('.js')) continue;
  const path = join(dist, file);
  const code = readFileSync(path, 'utf8');
  if (!code.startsWith(directive)) writeFileSync(path, directive + code);
}

for (const file of ['styles/canopy.css', 'styles/tokens.css', 'tokens.json']) {
  copyFileSync(join(root, file), join(dist, file.split('/').pop()));
}

console.log('Built dist/');
