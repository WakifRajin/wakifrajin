// Rewrites the statistics line in README.md.  Run:  GITHUB_TOKEN=... node scripts/stats.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const README = new URL('../README.md', import.meta.url);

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
    repositories(ownerAffiliations:OWNER,isFork:false,first:100){nodes{stargazerCount}}}}`, TOKEN);
  const year = await gql(`{user(login:"${LOGIN}"){contributionsCollection{contributionCalendar{totalContributions}}}}`, CAL);

  // contributionsCollection spans at most one year, so sum commits year by year.
  let commits = 0;
  for (let y = new Date(user.createdAt).getUTCFullYear(); y <= new Date().getUTCFullYear(); y++)
    commits += (await gql(`{user(login:"${LOGIN}"){contributionsCollection(from:"${y}-01-01T00:00:00Z",to:"${y}-12-31T23:59:59Z"){totalCommitContributions}}}`, CAL)).contributionsCollection.totalCommitContributions;

  return {
    contributions: year.contributionsCollection.contributionCalendar.totalContributions,
    commits,
    stars: user.repositories.nodes.reduce((t, r) => t + r.stargazerCount, 0),
  };
}

function render(s) {
  const n = (v) => v.toLocaleString('en-US');
  return `**GitHub:** ${n(s.contributions)} contributions in the last 12 months, ${n(s.commits)} commits, ${n(s.stars)} stars`;
}

if (!TOKEN) throw new Error('GITHUB_TOKEN is not set');
const md = readFileSync(README, 'utf8');
const block = /(<!-- stats:start -->)[\s\S]*?(<!-- stats:end -->)/;
if (!block.test(md)) throw new Error('stats markers not found in README.md');
const text = render(await fetchStats());
writeFileSync(README, md.replace(block, (_, a, b) => `${a}\n${text}\n${b}`));
console.log(text);
