// Preflights GitHub Actions OIDC trusted publishing against registry.npmjs.org across all
// workspace packages (surfacing registry errors that npm publish hides behind ENEEDAUTH),
// packs each package with pnpm so workspace:^ peer ranges resolve, skips already-published
// versions on retry, and uses --dry-run on release/* branches and when workflow_dispatch runs on
// a feature/* branch. `--dry-run` packs and dry-runs without the preflight, so it needs no OIDC.
// `--pending` prints `version=` and `pending=` lines for $GITHUB_OUTPUT, so a push to main
// releases only when its version is not on npm yet.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DEFAULT_REGISTRY = 'https://registry.npmjs.org/';

export const PACKAGES = [
  { name: '@canopy-design/react', dir: '.', tarballPrefix: 'canopy-design-react' },
  { name: '@canopy-design/rich-text', dir: 'packages/rich-text', tarballPrefix: 'canopy-design-rich-text' },
  { name: '@canopy-design/blocks', dir: 'packages/blocks', tarballPrefix: 'canopy-design-blocks' },
];

const SAFE_CLAIM_KEYS = [
  'iss',
  'aud',
  'repository',
  'repository_owner',
  'repository_visibility',
  'workflow_ref',
  'job_workflow_ref',
  'ref',
  'ref_type',
  'environment',
  'runner_environment',
];

export function escapePackageName(packageName) {
  return packageName.startsWith('@')
    ? `@${encodeURIComponent(packageName.slice(1)).replace(/%2F/gi, '%2f')}`
    : encodeURIComponent(packageName);
}

export function decodeJwtPayload(token) {
  const parts = String(token).split('.');
  if (parts.length < 2 || !parts[1]) return {};
  try {
    const raw = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    const safe = {};
    for (const key of SAFE_CLAIM_KEYS) {
      if (raw[key] !== undefined) safe[key] = raw[key];
    }
    return safe;
  } catch {
    return {};
  }
}

export function isDryRunRef(env = process.env) {
  if (env.NPM_PUBLISH_DRY_RUN === '1' || env.NPM_PUBLISH_DRY_RUN === 'true') return true;
  if (env.GITHUB_REF_TYPE !== 'tag' && /^release\//.test(env.GITHUB_REF_NAME || '')) return true;
  return env.GITHUB_EVENT_NAME === 'workflow_dispatch' && /^feature\//.test(env.GITHUB_REF_NAME || '');
}

export async function isVersionPublished(
  packageName,
  version,
  { registry = DEFAULT_REGISTRY, fetchImpl = fetch } = {},
) {
  const base = registry.endsWith('/') ? registry : `${registry}/`;
  const escaped = escapePackageName(packageName);
  const versionUrl = `${base}${escaped}/${encodeURIComponent(version)}`;
  const res = await fetchImpl(versionUrl, {
    headers: { Accept: 'application/json', 'User-Agent': 'canopy-design-npm-publish/1.0' },
  });
  if (res.status === 200) return true;
  if (res.status === 404) return false;
  if (res.status === 405) {
    const packumentRes = await fetchImpl(`${base}${escaped}`, {
      headers: { Accept: 'application/json', 'User-Agent': 'canopy-design-npm-publish/1.0' },
    });
    if (packumentRes.status === 404) return false;
    if (!packumentRes.ok) {
      throw new Error(`Failed checking npm versions for ${packageName} (HTTP ${packumentRes.status})`);
    }
    const packument = await packumentRes.json();
    return Boolean(packument?.versions?.[version]);
  }
  throw new Error(`Failed checking npm version ${packageName}@${version} (HTTP ${res.status})`);
}

export async function preflightNpmOidc({
  packages = PACKAGES,
  version,
  registry = DEFAULT_REGISTRY,
  env = process.env,
  fetchImpl = fetch,
  log = console.log,
}) {
  assert(version, 'version is required for preflightNpmOidc');
  const pendingPackages = [];
  for (const pkg of packages) {
    const published = await isVersionPublished(pkg.name, version, { registry, fetchImpl });
    if (published) {
      log(`Already published on npm: ${pkg.name}@${version}`);
    } else {
      pendingPackages.push(pkg);
    }
  }

  if (pendingPackages.length === 0) {
    log(`All ${packages.length} workspace packages are already published at ${version}.`);
    return { pendingPackages: [], allPublished: true, claims: null };
  }

  if (!env.ACTIONS_ID_TOKEN_REQUEST_URL || !env.ACTIONS_ID_TOKEN_REQUEST_TOKEN) {
    throw new Error(
      'GitHub Actions OIDC environment variables (ACTIONS_ID_TOKEN_REQUEST_URL / ACTIONS_ID_TOKEN_REQUEST_TOKEN) are missing. Ensure publish.yml sets `permissions: id-token: write`.',
    );
  }

  const audience = `npm:${new URL(registry).hostname}`;
  const tokenUrl = new URL(env.ACTIONS_ID_TOKEN_REQUEST_URL);
  tokenUrl.searchParams.append('audience', audience);

  const tokenRes = await fetchImpl(tokenUrl.href, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}`,
    },
  });
  if (!tokenRes.ok) {
    throw new Error(`Failed requesting GitHub Actions OIDC ID token (HTTP ${tokenRes.status}).`);
  }
  const tokenJson = await tokenRes.json();
  const idToken = tokenJson?.value;
  if (typeof idToken !== 'string' || !idToken) {
    throw new Error('GitHub Actions OIDC response did not contain a valid `value` JWT.');
  }

  const claims = decodeJwtPayload(idToken);
  log(`GitHub OIDC claims: ${JSON.stringify(claims)}`);

  const base = registry.endsWith('/') ? registry : `${registry}/`;
  const failures = [];
  for (const pkg of pendingPackages) {
    const exchangeUrl = `${base}-/npm/v1/oidc/token/exchange/package/${escapePackageName(pkg.name)}`;
    const res = await fetchImpl(exchangeUrl, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${idToken}`,
        'User-Agent': 'canopy-design-npm-publish/1.0',
      },
    });
    const text = await res.text();
    let body = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = null;
    }

    if (res.ok && typeof body?.token === 'string' && body.token.length > 0) {
      log(`npm OIDC trusted-publisher preflight succeeded for ${pkg.name} (HTTP ${res.status})`);
    } else {
      const reason =
        (typeof body?.message === 'string' && body.message) ||
        (typeof body?.error === 'string' && body.error) ||
        `OIDC token exchange rejected without message`;
      failures.push({ packageName: pkg.name, status: res.status, message: reason });
    }
  }

  if (failures.length > 0) {
    const has404 = failures.some((f) => f.status === 404);
    const lines = [
      `npm OIDC trusted-publishing token exchange failed for ${failures.length} package(s):`,
      ...failures.map((f) => `  - ${f.packageName} (HTTP ${f.status}): ${f.message}`),
      ...(has404
        ? [
            `Note: registry.npmjs.org returns HTTP 404 ('package not found') on OIDC exchange even when the package exists if no matching Trusted Publisher is configured.`,
          ]
        : []),
      `Workflow GitHub OIDC claims: ${JSON.stringify(claims)}`,
      `Verify each package on npmjs.com configures Trusted Publisher (GitHub Actions) for repository '${claims.repository || 'cjay-io/canopy-design'}', workflow filename 'publish.yml', and matching environment (${claims.environment ? `'${claims.environment}'` : 'none'}).`,
    ];
    throw new Error(lines.join('\n'));
  }

  return { pendingPackages, allPublished: false, claims };
}

export function readWorkspaceVersion(rootDir = fileURLToPath(new URL('..', import.meta.url))) {
  const versions = PACKAGES.map((pkg) => ({
    name: pkg.name,
    version: JSON.parse(readFileSync(join(rootDir, pkg.dir, 'package.json'), 'utf8')).version,
  }));
  const version = versions[0].version;
  for (const entry of versions) {
    if (entry.version !== version) {
      throw new Error(`${entry.name} version (${entry.version}) differs from core (${version})`);
    }
  }
  return version;
}

export async function findUnpublished({
  version,
  packages = PACKAGES,
  registry = DEFAULT_REGISTRY,
  fetchImpl = fetch,
}) {
  const pending = [];
  for (const pkg of packages) {
    if (!(await isVersionPublished(pkg.name, version, { registry, fetchImpl }))) pending.push(pkg.name);
  }
  return pending;
}

function defaultPackPkg(rootDir, version) {
  return (pkg, packDir) => {
    const cwd = join(rootDir, pkg.dir);
    execFileSync('pnpm', ['pack', '--pack-destination', packDir], {
      cwd,
      stdio: ['ignore', 'ignore', 'inherit'],
    });
    const tarball = join(packDir, `${pkg.tarballPrefix}-${version}.tgz`);
    assert(existsSync(tarball), `Expected packed tarball at ${tarball}`);
    return tarball;
  };
}

function defaultPublishTarball(tarball, { dryRun, env }) {
  const args = ['publish', tarball, '--access', 'public'];
  if (dryRun) args.push('--dry-run');
  execFileSync('npm', args, { stdio: 'inherit', env });
}

export async function publishWorkspace({
  rootDir = fileURLToPath(new URL('..', import.meta.url)),
  mode = 'publish',
  registry = DEFAULT_REGISTRY,
  env = process.env,
  fetchImpl = fetch,
  packPkg,
  publishTarball = defaultPublishTarball,
  log = console.log,
} = {}) {
  const manifests = PACKAGES.map((pkg) => ({
    ...pkg,
    manifest: JSON.parse(readFileSync(join(rootDir, pkg.dir, 'package.json'), 'utf8')),
  }));
  const version = manifests[0].manifest.version;
  for (const entry of manifests) {
    if (entry.manifest.version !== version) {
      throw new Error(`${entry.name} version (${entry.manifest.version}) differs from core (${version})`);
    }
  }

  let pendingPackages;
  let allPublished;
  if (mode === 'dry-run') {
    const names = await findUnpublished({ version, registry, fetchImpl });
    pendingPackages = PACKAGES.filter((pkg) => names.includes(pkg.name));
    allPublished = pendingPackages.length === 0;
  } else {
    ({ pendingPackages, allPublished } = await preflightNpmOidc({
      packages: PACKAGES,
      version,
      registry,
      env,
      fetchImpl,
      log,
    }));
  }

  if (mode === 'preflight' || allPublished) return;

  const dryRun = mode === 'dry-run' || isDryRunRef(env);
  if (dryRun) {
    log(`Running npm publish with --dry-run (ref: ${env.GITHUB_REF_NAME || 'local'})`);
  }

  const cleanEnv = { ...env };
  delete cleanEnv.NODE_AUTH_TOKEN;
  delete cleanEnv.NPM_CONFIG_USERCONFIG;

  const packBase = env.RUNNER_TEMP ? join(env.RUNNER_TEMP, 'packs-') : join(tmpdir(), 'canopy-packs-');
  const packDir = mkdtempSync(packBase);
  const runPack = packPkg || defaultPackPkg(rootDir, version);
  const pendingNames = new Set(pendingPackages.map((p) => p.name));

  try {
    const tarballs = new Map();
    for (const pkg of PACKAGES) {
      tarballs.set(pkg.name, runPack(pkg, packDir));
    }
    for (const pkg of PACKAGES) {
      if (!pendingNames.has(pkg.name)) {
        log(`Skipping ${pkg.name}@${version}: already published on npm`);
        continue;
      }
      log(`${dryRun ? 'Dry-run publishing' : 'Publishing'} ${pkg.name}@${version}...`);
      publishTarball(tarballs.get(pkg.name), { dryRun, env: cleanEnv });
    }
  } finally {
    rmSync(packDir, { recursive: true, force: true });
  }
}

const isCliEntry = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isCliEntry) {
  const args = new Set(process.argv.slice(2));
  const mode = args.has('--preflight') ? 'preflight' : args.has('--dry-run') ? 'dry-run' : 'publish';
  const run = args.has('--pending')
    ? (async () => {
        const version = readWorkspaceVersion();
        const pending = await findUnpublished({ version });
        console.error(
          pending.length > 0
            ? `Not on npm yet at ${version}: ${pending.join(', ')}`
            : `All packages are already on npm at ${version}; nothing to release.`,
        );
        console.log(`version=${version}`);
        console.log(`pending=${pending.length > 0}`);
      })()
    : publishWorkspace({ mode });
  run.catch((err) => {
    const message = err instanceof Error ? err.message : String(err);
    if (process.env.GITHUB_ACTIONS === 'true') {
      console.error(`::error::${message.replace(/\r?\n/g, '%0A')}`);
    }
    console.error(message);
    process.exit(1);
  });
}
