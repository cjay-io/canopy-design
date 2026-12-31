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
    expect(workflow).toContain('node scripts/npm-publish.mjs --preflight');
    expect(workflow).toContain('node scripts/npm-publish.mjs');
    // Merging into main releases automatically, but only a version that is not on npm yet.
    expect(workflow).toContain('branches: [main, "release/**"]');
    expect(workflow).toContain('node scripts/npm-publish.mjs --pending >> "$GITHUB_OUTPUT"');
    expect(workflow).toContain("if: needs.check.outputs.pending == 'true'");
    expect(workflow).toContain('gh release create "$tag"');

    const core = manifest('package.json');
    expect(core.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(manifest('packages/rich-text/package.json').version).toBe(core.version);
    expect(manifest('packages/blocks/package.json').version).toBe(core.version);

    expect(read('src/index.ts')).toContain("export * from './chat.js';");
    const chat = await import('../src/chat.js');
    expect(typeof chat.ChatPanel).toBe('function');
    expect(typeof chat.ToolCallCard).toBe('function');
    expect(typeof chat.ChatComposer).toBe('function');
    expect(typeof chat.useDictation).toBe('function');
  });

  it('keeps staged release branches away from live publishing, write access and the publish queue', () => {
    const workflow = read('.github/workflows/publish.yml');
    const job = (name: string) => workflow.split(`\n  ${name}:\n`)[1]!.split(/\n {2}[\w-]+:\n/)[0]!;
    const staged = "startsWith(github.ref, 'refs/heads/release/')";

    expect(workflow).toContain(`group: \${{ ${staged} && format('publish-{0}', github.ref) || 'publish' }}`);
    expect(workflow.split('\njobs:')[0]).not.toContain('id-token: write');
    expect(job('publish')).toContain(`&& !${staged}`);

    const preflight = job('staged-preflight');
    expect(preflight).toContain(`&& ${staged}`);
    expect(preflight).toContain('id-token: write');
    expect(preflight).not.toContain('contents: write');
    expect(preflight).not.toMatch(/pnpm|npm install/);
    expect(preflight).toContain('ref: develop');
    expect(preflight.indexOf('cp trusted/scripts/npm-publish.mjs scripts/npm-publish.mjs')).toBeGreaterThan(-1);
    expect(preflight.indexOf('cp trusted/')).toBeLessThan(preflight.indexOf('--preflight'));

    const dryRun = job('staged-dry-run');
    expect(dryRun).toContain(`&& ${staged}`);
    expect(dryRun).not.toMatch(/id-token|contents: write/);
    expect(dryRun).toContain('node scripts/npm-publish.mjs --dry-run');
  });

  it('runs every OIDC job in the npm-publish environment so only release refs can publish', () => {
    // npm trusts publish.yml on any ref unless its trusted publisher names an environment. The
    // npm-publish environment admits only main, release/* and release tags.
    const workflow = read('.github/workflows/publish.yml');
    const jobs = workflow.split('\njobs:\n')[1]!.split(/\n(?= {2}[\w-]+:\n)/).filter((j) => j.trim());
    const oidcJobs = jobs.filter((j) => j.includes('id-token: write'));

    expect(oidcJobs.map((j) => j.trim().split(':')[0])).toEqual(['staged-preflight', 'publish']);
    for (const job of oidcJobs) expect(job).toMatch(/^ {4}environment: npm-publish$/m);
    for (const job of jobs.filter((j) => !j.includes('id-token: write'))) expect(job).not.toContain('environment:');
  });

  it('reports which packages still need publishing so pushes to main release only new versions', async () => {
    const scriptUrl = new URL('../scripts/npm-publish.mjs', import.meta.url).href;
    const mod = (await import(scriptUrl)) as {
      readWorkspaceVersion: () => string;
      findUnpublished: (opts: { version: string; fetchImpl: typeof fetch }) => Promise<string[]>;
    };
    expect(mod.readWorkspaceVersion()).toBe(manifest('package.json').version);

    const onNpm = new Set(['@canopy-design/react']);
    const fetchImpl = (async (url: string) => {
      const name = decodeURIComponent(String(url).replace('https://registry.npmjs.org/', '').replace(/\/[^/]+$/, ''));
      return new Response('{}', { status: onNpm.has(name) ? 200 : 404 });
    }) as unknown as typeof fetch;
    expect(await mod.findUnpublished({ version: '9.9.9', fetchImpl })).toEqual([
      '@canopy-design/rich-text',
      '@canopy-design/blocks',
    ]);
    onNpm.add('@canopy-design/rich-text').add('@canopy-design/blocks');
    expect(await mod.findUnpublished({ version: '9.9.9', fetchImpl })).toEqual([]);
  });

  it('preflights npm OIDC across all workspace packages without leaking tokens, skips published versions, and dry-runs feature dispatches', async () => {
    interface NpmPublishMod {
      PACKAGES: Array<{ name: string; dir: string; tarballPrefix: string }>;
      isDryRunRef: (env: Record<string, string | undefined>) => boolean;
      preflightNpmOidc: (opts: {
        packages?: Array<{ name: string; dir: string; tarballPrefix: string }>;
        version: string;
        registry?: string;
        env: Record<string, string | undefined>;
        fetchImpl: typeof fetch;
        log?: (line: string) => void;
      }) => Promise<{ pendingPackages: Array<{ name: string }>; allPublished: boolean; claims: Record<string, unknown> | null }>;
      publishWorkspace: (opts: {
        rootDir?: string;
        mode?: 'preflight' | 'publish' | 'dry-run';
        registry?: string;
        env: Record<string, string | undefined>;
        fetchImpl: typeof fetch;
        packPkg?: (pkg: { name: string; dir: string; tarballPrefix: string }, packDir: string) => string;
        publishTarball?: (tarball: string, opts: { dryRun: boolean; env: Record<string, string | undefined> }) => void;
        log?: (line: string) => void;
      }) => Promise<void>;
    }

    const scriptUrl = new URL('../scripts/npm-publish.mjs', import.meta.url).href;
    const mod = (await import(/* @vite-ignore */ scriptUrl)) as NpmPublishMod;
    expect(mod.PACKAGES.map((p) => p.name)).toEqual([
      '@canopy-design/react',
      '@canopy-design/rich-text',
      '@canopy-design/blocks',
    ]);

    expect(mod.isDryRunRef({ GITHUB_EVENT_NAME: 'workflow_dispatch', GITHUB_REF_NAME: 'feature/CANDES-75-test' })).toBe(true);
    expect(mod.isDryRunRef({ GITHUB_EVENT_NAME: 'workflow_dispatch', GITHUB_REF_NAME: 'main' })).toBe(false);
    expect(mod.isDryRunRef({ GITHUB_EVENT_NAME: 'push', GITHUB_REF_NAME: '0.5.0' })).toBe(false);
    expect(mod.isDryRunRef({ GITHUB_EVENT_NAME: 'push', GITHUB_REF_TYPE: 'branch', GITHUB_REF_NAME: 'release/0.6.0' })).toBe(true);
    expect(mod.isDryRunRef({ GITHUB_EVENT_NAME: 'push', GITHUB_REF_TYPE: 'branch', GITHUB_REF_NAME: 'main' })).toBe(false);
    expect(mod.isDryRunRef({ GITHUB_EVENT_NAME: 'workflow_dispatch', GITHUB_REF_TYPE: 'branch', GITHUB_REF_NAME: 'release/0.6.0' })).toBe(true);

    // A staged dry run needs no OIDC token and can never publish for real.
    const dryRuns: boolean[] = [];
    await mod.publishWorkspace({
      mode: 'dry-run',
      env: {},
      fetchImpl: (async () => new Response('{}', { status: 404 })) as typeof fetch,
      packPkg: (pkg, packDir) => `${packDir}/${pkg.tarballPrefix}.tgz`,
      publishTarball: (_tarball, opts) => dryRuns.push(opts.dryRun),
      log: () => {},
    });
    expect(dryRuns).toEqual([true, true, true]);

    const jwtPayload = Buffer.from(
      JSON.stringify({
        iss: 'https://token.actions.githubusercontent.com',
        aud: 'npm:registry.npmjs.org',
        repository: 'cjay-io/canopy-design',
        repository_visibility: 'public',
        workflow_ref: 'cjay-io/canopy-design/.github/workflows/publish.yml@refs/tags/0.5.0',
        job_workflow_ref: 'cjay-io/canopy-design/.github/workflows/publish.yml@refs/tags/0.5.0',
        ref: 'refs/tags/0.5.0',
        ref_type: 'tag',
        runner_environment: 'github-hosted',
        jti: 'SUPER_SECRET_JWT_JTI',
      }),
    ).toString('base64url');
    const fakeJwt = `eyJhbGciOiJSUzI1NiJ9.${jwtPayload}.SECRET_SIGNATURE_VALUE`;

    const logs: string[] = [];
    const failingFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.startsWith('https://oidc.example/token')) {
        return new Response(JSON.stringify({ value: fakeJwt }), { status: 200 });
      }
      if (url.includes('/-/npm/v1/oidc/token/exchange/package/')) {
        if (url.endsWith('@canopy-design%2freact')) {
          return new Response(JSON.stringify({ token: 'npm_SUPER_SECRET_EXCHANGED_TOKEN' }), { status: 201 });
        }
        return new Response(JSON.stringify({ message: 'OIDC token exchange error - package not found' }), { status: 404 });
      }
      return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
    };

    let caughtError = '';
    try {
      await mod.preflightNpmOidc({
        version: '0.5.0',
        env: {
          ACTIONS_ID_TOKEN_REQUEST_URL: 'https://oidc.example/token',
          ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'ACTIONS_BEARER_SECRET_VALUE',
        },
        fetchImpl: failingFetch,
        log: (line) => logs.push(line),
      });
    } catch (err) {
      caughtError = err instanceof Error ? err.message : String(err);
    }

    expect(caughtError).toContain('@canopy-design/rich-text');
    expect(caughtError).toContain('@canopy-design/blocks');
    expect(caughtError).toContain('404');
    expect(caughtError).toContain('OIDC token exchange error - package not found');
    expect(caughtError).toContain('no matching Trusted Publisher is configured');
    expect(caughtError).toContain('cjay-io/canopy-design/.github/workflows/publish.yml@refs/tags/0.5.0');

    const combinedOutput = [...logs, caughtError].join('\n');
    expect(combinedOutput).not.toContain(fakeJwt);
    expect(combinedOutput).not.toContain('SECRET_SIGNATURE_VALUE');
    expect(combinedOutput).not.toContain('SUPER_SECRET_JWT_JTI');
    expect(combinedOutput).not.toContain('ACTIONS_BEARER_SECRET_VALUE');
    expect(combinedOutput).not.toContain('npm_SUPER_SECRET_EXCHANGED_TOKEN');

    // Verify idempotent skipping of already-published react@0.5.0 while publishing remaining siblings.
    const publishedCalls: Array<{ tarball: string; dryRun: boolean; hasAuthToken: boolean; hasUserConfig: boolean }> = [];
    const partialFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.startsWith('https://oidc.example/token')) {
        return new Response(JSON.stringify({ value: fakeJwt }), { status: 200 });
      }
      if (url === 'https://registry.npmjs.org/@canopy-design%2freact/0.5.0') {
        return new Response(JSON.stringify({ version: '0.5.0' }), { status: 200 });
      }
      if (url.includes('/-/npm/v1/oidc/token/exchange/package/')) {
        return new Response(JSON.stringify({ token: 'npm_SUPER_SECRET_EXCHANGED_TOKEN' }), { status: 201 });
      }
      return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
    };

    await mod.publishWorkspace({
      mode: 'publish',
      env: {
        ACTIONS_ID_TOKEN_REQUEST_URL: 'https://oidc.example/token',
        ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'ACTIONS_BEARER_SECRET_VALUE',
        GITHUB_EVENT_NAME: 'push',
        GITHUB_REF_NAME: '0.5.0',
        NODE_AUTH_TOKEN: 'placeholder-should-be-removed',
        NPM_CONFIG_USERCONFIG: '/tmp/placeholder.npmrc',
      },
      fetchImpl: partialFetch,
      packPkg: (pkg, packDir) => `${packDir}/${pkg.tarballPrefix}-0.5.0.tgz`,
      publishTarball: (tarball, opts) => {
        publishedCalls.push({
          tarball,
          dryRun: opts.dryRun,
          hasAuthToken: 'NODE_AUTH_TOKEN' in opts.env,
          hasUserConfig: 'NPM_CONFIG_USERCONFIG' in opts.env,
        });
      },
      log: (line) => logs.push(line),
    });

    expect(publishedCalls).toHaveLength(2);
    expect(publishedCalls[0]?.tarball).toContain('canopy-design-rich-text-0.5.0.tgz');
    expect(publishedCalls[1]?.tarball).toContain('canopy-design-blocks-0.5.0.tgz');
    expect(publishedCalls.every((c) => !c.dryRun && !c.hasAuthToken && !c.hasUserConfig)).toBe(true);
  });
});
