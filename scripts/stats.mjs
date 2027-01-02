// Rewrites the statistics block in README.md.  Run:  GITHUB_TOKEN=... node scripts/stats.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const README = new URL('../README.md', import.meta.url);
// Markup/build languages that say little about what I write.
const SKIP_LANG = new Set(['HTML', 'CSS', 'SCSS', 'ShaderLab', 'HLSL', 'GLSL', 'CMake', 'Makefile', 'Jupyter Notebook', 'Dockerfile', 'Batchfile', 'PowerShell', 'Procfile', 'TeX']);
const TOP_LANGS = 6;

// Query the user by login: with the Actions token, `viewer` would be the github-actions bot.
const LOGIN = process.env.GITHUB_REPOSITORY_OWNER || 'WakifRajin';
const TOKEN = process.env.GITHUB_TOKEN;
// Contribution calendar: the token that sees what the public profile shows, where private work
// (org repos included) appears as anonymous counts. A fine-grained PAT drops org private work.
const CAL = process.env.CALENDAR_TOKEN || TOKEN;

async function gql(query, token, tries = 4) {
  for (let i = 1; ; i++) {
    try { return await gql1(query, token); } catch (e) {
      if (i >= tries) throw e;
      console.log(`GraphQL attempt ${i} failed, retrying: ${e.message.slice(0, 120)}`);
      await new Promise((r) => setTimeout(r, 3000 * i));
    }
  }
}

async function gql1(query, token) {
  const r = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'profile-stats' },
    body: JSON.stringify({ query }),
  });
  const j = await r.json();
  if (!r.ok || j.errors) throw new Error(JSON.stringify(j.errors || j));
  return j.data.user;
}

async function fetchStats() {
  const user = await gql(`{user(login:"${LOGIN}"){createdAt
    repositories(ownerAffiliations:OWNER,isFork:false,first:100){totalCount nodes{stargazerCount languages(first:10,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}}}}`, TOKEN);
  const year = await gql(`{user(login:"${LOGIN}"){contributionsCollection{contributionCalendar{totalContributions}}}}`, CAL);

  // contributionsCollection spans at most one year, so sum commits year by year.
  let commits = 0;
  for (let y = new Date(user.createdAt).getUTCFullYear(); y <= new Date().getUTCFullYear(); y++)
    commits += (await gql(`{user(login:"${LOGIN}"){contributionsCollection(from:"${y}-01-01T00:00:00Z",to:"${y}-12-31T23:59:59Z"){totalCommitContributions}}}`, CAL)).contributionsCollection.totalCommitContributions;

  const langs = new Map();
  let stars = 0;
  for (const r of user.repositories.nodes) {
    stars += r.stargazerCount;
    for (const { size, node } of r.languages.edges)
      if (!SKIP_LANG.has(node.name)) langs.set(node.name, (langs.get(node.name) || 0) + size);
  }
  return {
    contributions: year.contributionsCollection.contributionCalendar.totalContributions,
    commits, stars, repos: user.repositories.totalCount,
    langs: [...langs].sort((a, b) => b[1] - a[1]),
  };
}

function render(s) {
  const total = s.langs.reduce((t, [, n]) => t + n, 0) || 1;
  const top = s.langs.slice(0, TOP_LANGS);
  const rest = total - top.reduce((t, [, n]) => t + n, 0);
  if (rest > 0) top.push(['Other', rest]);

  const counts = [
    ['Contributions (last 12 months)', s.contributions],
    ['Commits (all time)', s.commits],
    ['Repositories', s.repos],
    ['Stars', s.stars],
  ].map(([k, v]) => [k, v.toLocaleString('en-US')]);
  const langs = top.map(([k, n]) => [k, `${(100 * n / total).toFixed(1)}%`]);

  const rows = [...counts, ...langs];
  const kw = Math.max(...rows.map(([k]) => k.length)), vw = Math.max(...rows.map(([, v]) => v.length));
  const line = ([k, v]) => `${k.padEnd(kw)}  ${v.padStart(vw)}`;
  return ['```text', ...counts.map(line), '', 'Languages (by code size)', '-'.repeat(kw + vw + 2), ...langs.map(line), '```'].join('\n');
}

if (!TOKEN) throw new Error('GITHUB_TOKEN is not set');
const md = readFileSync(README, 'utf8');
const block = /(<!-- stats:start -->)[\s\S]*?(<!-- stats:end -->)/;
if (!block.test(md)) throw new Error('stats markers not found in README.md');
const text = render(await fetchStats());
writeFileSync(README, md.replace(block, (_, a, b) => `${a}\n${text}\n${b}`));
console.log(text);
