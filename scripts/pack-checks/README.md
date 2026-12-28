# Pack checks

`scripts/pack-check.mjs` discovers every `*.mjs` file here, so a new component adds
its own file and never edits the shared script (parallel PRs do not collide).

A file default-exports:

- `package`: `'core'`, `'blocks'` or `'rich-text'`, the packed package it checks.
- `ssr` (optional): a code snippet run in an ESM file after the tarball is installed.
  In scope: `assert`, `h` (createElement), `renderToString`, `core` (the core package
  namespace) and `pkg` (the namespace of `package`). Each snippet has its own block
  scope, so names do not clash.
- `types` (optional): `{ values: [...], types: [...] }`, exports that must resolve
  under NodeNext and Bundler module resolution.

Name the file after the component.
