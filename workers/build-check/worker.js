// innerverse-build-check: starts the site build's check every 10 minutes (see wrangler.toml).
// It only asks GitHub to run .github/workflows/build.yml with check=true; the workflow decides
// whether anything changed and whether to publish. No visitor ever reaches this Worker.

const DISPATCH = 'https://api.github.com/repos/chance-garton/innerverse-site/actions/workflows/build.yml/dispatches';

async function check(env) {
  if (!env.GITHUB_TOKEN) { console.log('build-check: no GITHUB_TOKEN secret'); return; }
  const r = await fetch(DISPATCH, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + env.GITHUB_TOKEN,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'innerverse-build-check',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ ref: 'main', inputs: { check: 'true' } }),
  });
  if (r.status !== 204) console.log('build-check: GitHub answered ' + r.status + ' ' + (await r.text()).slice(0, 300));
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(check(env));
  },
  async fetch() {
    return new Response('Not found', { status: 404 });
  },
};
