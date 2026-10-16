// Keeps Storybook behind Cloudflare Access.
//
//   node scripts/cloudflare-access.mjs ensure   Create the Access app and allow policy if they are missing.
//   node scripts/cloudflare-access.mjs verify   Fail unless an anonymous request is sent to the Access sign-in.
//
// Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID for `ensure`. The deploy workflow runs
// `ensure` before every deploy, so the site is never live without Access, and `verify` after it.

const HOST = 'canopy-design.cjay.io';
const APP_NAME = 'Canopy Storybook';
const POLICY_NAME = 'Canopy Storybook: allowed people';
const ALLOWED_EMAILS = ['cjay.martin@gmail.com'];

const api = async (method, path, body) => {
  const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account } = process.env;
  if (!token || !account) throw new Error('Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID.');
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}${path}`, {
    method,
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!json.success) throw new Error(`${method} ${path} failed: ${JSON.stringify(json.errors)}`);
  return json.result;
};

const include = ALLOWED_EMAILS.map((email) => ({ email: { email } }));

async function ensure() {
  const policies = await api('GET', '/access/policies?per_page=100');
  let policy = policies.find((p) => p.name === POLICY_NAME);
  if (!policy) {
    policy = await api('POST', '/access/policies', { name: POLICY_NAME, decision: 'allow', include });
    console.log(`Created Access policy ${policy.id}`);
  } else {
    // Keep the allow list in step with this file.
    policy = await api('PUT', `/access/policies/${policy.id}`, { name: POLICY_NAME, decision: 'allow', include });
  }

  const apps = await api('GET', '/access/apps?per_page=100');
  const app = apps.find((a) => a.domain === HOST || a.destinations?.some((d) => d.uri === HOST));
  const body = {
    name: APP_NAME,
    type: 'self_hosted',
    domain: HOST,
    destinations: [{ type: 'public', uri: HOST }],
    session_duration: '720h',
    app_launcher_visible: false,
    policies: [{ id: policy.id, precedence: 1 }],
  };
  if (!app) {
    const created = await api('POST', '/access/apps', body);
    console.log(`Created Access app ${created.id} for ${HOST}`);
  } else {
    await api('PUT', `/access/apps/${app.id}`, { ...body, name: app.name });
    console.log(`Access app ${app.id} protects ${HOST}`);
  }
}

async function verify() {
  // Fresh hostnames can take a minute to get a certificate, so retry for a while.
  for (let attempt = 1; attempt <= 12; attempt++) {
    try {
      const res = await fetch(`https://${HOST}/`, { redirect: 'manual' });
      const location = res.headers.get('location') ?? '';
      if (res.status >= 300 && res.status < 400 && /\.cloudflareaccess\.com\//.test(location)) {
        console.log(`${HOST} sends anonymous visitors to Access sign-in.`);
        return;
      }
      if (res.status === 200) throw new Error(`${HOST} is publicly readable. Access is not in front of it.`);
      console.log(`Attempt ${attempt}: got ${res.status}, waiting.`);
    } catch (err) {
      if (err instanceof Error && err.message.includes('publicly readable')) throw err;
      console.log(`Attempt ${attempt}: ${err instanceof Error ? err.message : err}`);
    }
    await new Promise((r) => setTimeout(r, 10_000));
  }
  throw new Error(`Could not confirm Access in front of ${HOST}.`);
}

const command = process.argv[2];
if (command === 'ensure') await ensure();
else if (command === 'verify') await verify();
else {
  console.error('Usage: node scripts/cloudflare-access.mjs ensure|verify');
  process.exit(2);
}
