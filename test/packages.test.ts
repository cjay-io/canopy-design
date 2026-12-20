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

  it('keeps publish.yml ready for OIDC trusted publishing on release tags and exports agent chat', async () => {
    const workflow = read('.github/workflows/publish.yml');
    expect(workflow).toContain('id-token: write');
    expect(workflow).not.toMatch(/^\s*registry-url:/m);
    expect(workflow).toContain('"[0-9]*"');
    expect(workflow).toContain('"v*"');
    expect(workflow).toContain('"${GITHUB_REF_NAME}" != "${version}"');
    expect(workflow).toContain('"${GITHUB_REF_NAME}" != "v${version}"');

    const core = manifest('package.json');
    expect(core.version).toBe('0.5.0');
    expect(manifest('packages/rich-text/package.json').version).toBe(core.version);
    expect(manifest('packages/blocks/package.json').version).toBe(core.version);

    expect(read('src/index.ts')).toContain("export * from './chat.js';");
    const chat = await import('../src/chat.js');
    expect(typeof chat.ChatPanel).toBe('function');
    expect(typeof chat.ToolCallCard).toBe('function');
    expect(typeof chat.ChatComposer).toBe('function');
    expect(typeof chat.useDictation).toBe('function');
  });
});
