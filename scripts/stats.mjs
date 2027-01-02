// Rewrites the statistics card in README.md.  Run:  GITHUB_TOKEN=... node scripts/stats.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const README = new URL('../README.md', import.meta.url);

// Query the user by login: with the Actions token, `viewer` would be the github-actions bot.
const LOGIN = process.env.GITHUB_REPOSITORY_OWNER || 'WakifRajin';
const TOKEN = process.env.GITHUB_TOKEN;
// Contribution calendar: the token that sees what the public profile shows, where private work
// (org repos included) appears as anonymous counts. A fine-grained PAT drops org private work.
const CAL = process.env.CALENDAR_TOKEN || TOKEN;
// Same counter as the hidden komarev pixel in the README. Reading it adds one view.
const VIEWS = 'https://komarev.com/ghpvc/?username=wakifrajin&base=2304';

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
    repositories(ownerAffiliations:OWNER,isFork:false,first:100){totalCount nodes{stargazerCount}}}}`, TOKEN);
  const year = await gql(`{user(login:"${LOGIN}"){contributionsCollection{contributionCalendar{totalContributions}}}}`, CAL);

  // contributionsCollection spans at most one year, so sum commits year by year.
  let commits = 0;
  for (let y = new Date(user.createdAt).getUTCFullYear(); y <= new Date().getUTCFullYear(); y++)
    commits += (await gql(`{user(login:"${LOGIN}"){contributionsCollection(from:"${y}-01-01T00:00:00Z",to:"${y}-12-31T23:59:59Z"){totalCommitContributions}}}`, CAL)).contributionsCollection.totalCommitContributions;

  return {
    contributions: year.contributionsCollection.contributionCalendar.totalContributions,
    commits,
    repos: user.repositories.totalCount,
    stars: user.repositories.nodes.reduce((t, r) => t + r.stargazerCount, 0),
  };
}

// The count is the last number in the badge's text. If the service is down, keep the previous value.
async function fetchViews(previous) {
  try {
    const r = await fetch(VIEWS, { signal: AbortSignal.timeout(15000) });
    const n = [...(await r.text()).matchAll(/>\s*([\d,]+)\s*</g)].at(-1)?.[1];
    if (!r.ok || !n) throw new Error(`unexpected response (${r.status})`);
    return Number(n.replaceAll(',', ''));
  } catch (e) {
    console.log(`Profile views not updated: ${e.message}`);
    return previous;
  }
}

function render(s) {
  const rows = [
    ['Contributions (last 12 months)', s.contributions],
    ['Commits (all time)', s.commits],
    ['Repositories', s.repos],
    ['Stars', s.stars],
    ['Profile views', s.views],
  ].filter(([, v]) => v !== undefined).map(([k, v]) => [k, v.toLocaleString('en-US')]);
  const kw = Math.max(...rows.map(([k]) => k.length)), vw = Math.max(...rows.map(([, v]) => v.length));
  const body = rows.map(([k, v]) => `${k.padEnd(kw)}  ${v.padStart(vw)}`).join('\n');
  return `<table align="center"><tr><td><pre>\n${body}\n</pre></td></tr></table>`;
}

if (!TOKEN) throw new Error('GITHUB_TOKEN is not set');
const md = readFileSync(README, 'utf8');
const block = /(<!-- stats:start -->)[\s\S]*?(<!-- stats:end -->)/;
if (!block.test(md)) throw new Error('stats markers not found in README.md');
const previous = md.match(/Profile views\s+([\d,]+)/)?.[1].replaceAll(',', '');
const text = render({ ...await fetchStats(), views: await fetchViews(previous && Number(previous)) });
writeFileSync(README, md.replace(block, (_, a, b) => `${a}\n${text}\n${b}`));
console.log(text);
