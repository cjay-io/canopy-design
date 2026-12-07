import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const manifest = (path: string) => JSON.parse(read(path));

describe('optional package boundaries', () => {
  it('keeps Tiptap and optional exports out of core', () => {
    const core = manifest('package.json');
    const runtime = { ...core.dependencies, ...core.peerDependencies, ...core.optionalDependencies };
    expect(Object.keys(runtime).filter((name) => name.startsWith('@tiptap/'))).toEqual([]);
    expect(read('src/index.ts')).not.toMatch(/richtext|site\.js/);
  });

  it('gives each optional package its own build and public CSS', () => {
    for (const [folder, css] of [['rich-text', 'rich-text.css'], ['blocks', 'blocks.css']]) {
      const pkg = manifest(`packages/${folder}/package.json`);
      expect(pkg.name).toBe(`@canopy-design/${folder}`);
      expect(pkg.private).not.toBe(true);
      expect(pkg.peerDependencies['@canopy-design/react']).toBe('workspace:^');
      expect(pkg.exports['.'].default).toBe('./dist/index.js');
      expect(pkg.exports[`./${css}`]).toBe(`./dist/${css}`);
      expect(pkg.scripts.build).toBeTruthy();
      expect(pkg.publishConfig).toEqual({ access: 'public', registry: 'https://registry.npmjs.org/' });
    }
    expect(Object.keys(manifest('packages/rich-text/package.json').dependencies)).toHaveLength(7);
  });
});
