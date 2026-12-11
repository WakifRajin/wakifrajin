// Builds the animated SVG art used in README.md.  Run:  node assets/build.mjs
// GitHub renders README SVGs as <img>: CSS + SMIL animations work, scripts and web fonts do not.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = dirname(fileURLToPath(import.meta.url));
const SANS = "'Segoe UI', Inter, -apple-system, 'Helvetica Neue', Arial, sans-serif";
const MONO = "'JetBrains Mono', 'Cascadia Code', Consolas, 'SF Mono', Menlo, monospace";
const C = { bg0: '#07081a', bg1: '#11102e', violet: '#8b5cf6', cyan: '#22d3ee', mars: '#ff6b35', pink: '#f472b6', ink: '#e8e6ff', dim: '#a5a3c9' };

// Deterministic random so rebuilds don't churn the diff.
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const f = (n) => +n.toFixed(1);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const REDUCED = `@media (prefers-reduced-motion: reduce){*{animation:none!important}}`;

function frame(w, h, defs, body, css = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.bg1}"/><stop offset="1" stop-color="${C.bg0}"/></linearGradient>
<linearGradient id="edge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.cyan}" stop-opacity=".55"/><stop offset=".5" stop-color="${C.violet}" stop-opacity=".25"/><stop offset="1" stop-color="${C.mars}" stop-opacity=".5"/></linearGradient>
<clipPath id="card"><rect width="${w}" height="${h}" rx="28"/></clipPath>
<filter id="soft" x="-120%" y="-120%" width="340%" height="340%"><feGaussianBlur stdDeviation="55"/></filter>
<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
${defs}
</defs>
<style>${css}${REDUCED}</style>
<g clip-path="url(#card)">
<rect width="${w}" height="${h}" fill="url(#bg)"/>
${body}
</g>
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="27" fill="none" stroke="url(#edge)" stroke-width="2"/>
</svg>
`;
}

// Drifting aurora blobs: the "fluid" layer behind every card.
function aurora(w, h, blobs) {
  return blobs.map(([x, y, r, col, dx, dy, dur], i) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" opacity=".38" filter="url(#soft)" style="animation:drift${i} ${dur}s ease-in-out infinite alternate"/>`
  ).join('\n') + '\n';
}
function auroraCss(blobs) {
  return blobs.map(([, , , , dx, dy], i) =>
    `@keyframes drift${i}{0%{transform:translate(0,0) scale(1)}50%{transform:translate(${f(dx * .4)}px,${f(-dy * .6)}px) scale(1.15)}100%{transform:translate(${dx}px,${dy}px) scale(.92)}}`
  ).join('') + `circle[style*=drift]{transform-box:fill-box;transform-origin:center}`;
}

function stars(w, h, n, maxY = h) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = f(rnd() * w), y = f(rnd() * maxY), r = f(.6 + rnd() * 1.4), d = f(2 + rnd() * 4), b = f(-rnd() * 6);
    s += `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" class="tw" style="animation-duration:${d}s;animation-delay:${b}s"/>`;
  }
  return s + '\n';
}
const STAR_CSS = `.tw{animation:tw 3s ease-in-out infinite}@keyframes tw{0%,100%{opacity:.15}50%{opacity:.95}}`;

// ───────────────────────────── hero ─────────────────────────────
function hero() {
  const W = 1200, H = 440, HZ = 318; // horizon
  const blobs = [
    [180, 90, 170, C.violet, 120, 60, 11],
    [520, 380, 150, C.cyan, -90, -50, 13],
    [960, 110, 190, C.mars, -110, 70, 15],
    [760, 260, 120, C.pink, 80, -60, 9],
  ];

  // Synthwave floor: rays to the vanishing point + lines that rush toward the viewer.
  let floor = '';
  const vx = 600;
  for (let x = -1800; x <= 3000; x += 150)
    floor += `<line x1="${vx}" y1="${HZ}" x2="${x}" y2="${H}" />`;
  const N = 9, T = 3.6;
  for (let i = 0; i < N; i++)
    floor += `<line x1="0" x2="${W}" y1="${HZ}" y2="${HZ}"><animate attributeName="y1" values="${HZ};${H + 4}" dur="${T}s" begin="${f(-i * T / N)}s" repeatCount="indefinite" calcMode="spline" keyTimes="0;1" keySplines=".55 0 1 1"/><animate attributeName="y2" values="${HZ};${H + 4}" dur="${T}s" begin="${f(-i * T / N)}s" repeatCount="indefinite" calcMode="spline" keyTimes="0;1" keySplines=".55 0 1 1"/></line>`;

  // Wireframe Mars: shaded sphere + spinning meridians + tilted orbit with a rover-sat.
  const cx = 945, cy = 190, R = 118;
  const cosv = Array.from({ length: 13 }, (_, k) => f(R * Math.abs(Math.cos((k / 12) * Math.PI)))).join(';');
  let meridians = '';
  for (let k = 0; k < 6; k++)
    meridians += `<ellipse cx="${cx}" cy="${cy}" rx="${R}" ry="${R}"><animate attributeName="rx" values="${cosv}" dur="16s" begin="${f(-k * 16 / 6)}s" repeatCount="indefinite"/></ellipse>`;
  let lats = '';
  for (const lat of [-60, -30, 0, 30, 60]) {
    const a = (lat * Math.PI) / 180, rx = R * Math.cos(a);
    lats += `<ellipse cx="${cx}" cy="${f(cy + R * Math.sin(a))}" rx="${f(rx)}" ry="${f(rx * .18)}"/>`;
  }
  let craters = '';
  for (const [dx, dy, r] of [[-40, -30, 16], [25, 40, 22], [50, -55, 10], [-62, 38, 11], [10, -8, 8], [-15, 75, 9]])
    craters += `<ellipse cx="${cx + dx}" cy="${cy + dy}" rx="${r}" ry="${f(r * .8)}"/>`;

  const ORB = 'M -205 0 A 205 50 0 1 1 205 0 A 205 50 0 1 1 -205 0';
  const sat = (id) => `<g filter="url(#glow)"><circle r="7" fill="${C.cyan}"/><rect x="-16" y="-3" width="9" height="6" fill="${C.ink}" opacity=".8"/><rect x="7" y="-3" width="9" height="6" fill="${C.ink}" opacity=".8"/><animateMotion dur="9s" repeatCount="indefinite" path="${ORB}"/></g>`;

  const defs = `
<radialGradient id="mars" cx=".36" cy=".32" r=".75"><stop offset="0" stop-color="#ffc59e"/><stop offset=".35" stop-color="#ff7a45"/><stop offset=".75" stop-color="#9c2a10"/><stop offset="1" stop-color="#2b0905"/></radialGradient>
<radialGradient id="atmo" cx=".5" cy=".5" r=".5"><stop offset=".78" stop-color="${C.mars}" stop-opacity="0"/><stop offset=".86" stop-color="${C.pink}" stop-opacity=".45"/><stop offset="1" stop-color="${C.violet}" stop-opacity="0"/></radialGradient>
<clipPath id="ball"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath>
<clipPath id="front" clipPathUnits="userSpaceOnUse"><rect x="-260" y="0" width="520" height="120"/></clipPath>
<linearGradient id="floorFade" x1="0" y1="${HZ}" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".35" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff"/></linearGradient>
<mask id="floorMask"><rect x="0" y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#floorFade)"/></mask>
<linearGradient id="gridCol" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.cyan}"/><stop offset=".5" stop-color="${C.violet}"/><stop offset="1" stop-color="${C.mars}"/></linearGradient>
<linearGradient id="hz" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.cyan}" stop-opacity="0"/><stop offset=".5" stop-color="${C.pink}"/><stop offset="1" stop-color="${C.mars}" stop-opacity="0"/></linearGradient>
<linearGradient id="name" x1="70" y1="0" x2="700" y2="0" gradientUnits="userSpaceOnUse" spreadMethod="repeat"><stop offset="0" stop-color="${C.cyan}"/><stop offset=".33" stop-color="${C.violet}"/><stop offset=".66" stop-color="${C.mars}"/><stop offset="1" stop-color="${C.cyan}"/><animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="630 0" dur="6s" repeatCount="indefinite"/></linearGradient>
<clipPath id="typed"><rect x="70" y="212" width="0" height="40"><animate attributeName="width" from="0" to="568" begin=".5s" dur="2.4s" fill="freeze"/></rect></clipPath>`;

  const body = `
${aurora(W, H, blobs)}${stars(W, H, 70, HZ)}
<g mask="url(#floorMask)" stroke="url(#gridCol)" stroke-width="1.4" opacity=".75">${floor}</g>
<rect x="0" y="${HZ - 1.5}" width="${W}" height="3" fill="url(#hz)" filter="url(#glow)"/>

<g transform="translate(${cx} ${cy}) rotate(-16)">
  <path d="${ORB}" fill="none" stroke="${C.cyan}" stroke-opacity=".25" stroke-width="1.5" stroke-dasharray="3 7"/>
  ${sat('back')}
</g>
<circle cx="${cx}" cy="${cy}" r="${R + 26}" fill="url(#atmo)"/>
<g class="bob">
<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#mars)"/>
<g clip-path="url(#ball)" fill="#2b0905" opacity=".28">${craters}</g>
<g clip-path="url(#ball)" fill="none" stroke="#ffd6bd" stroke-opacity=".35" stroke-width="1.2">${meridians}${lats}</g>
<circle cx="${cx - 38}" cy="${cy - 46}" r="34" fill="#fff" opacity=".12" filter="url(#glow)"/>
</g>
<g transform="translate(${cx} ${cy}) rotate(-16)" clip-path="url(#front)">
  <path d="${ORB}" fill="none" stroke="${C.cyan}" stroke-opacity=".7" stroke-width="2"/>
  ${sat('front')}
</g>

<text x="72" y="118" font-family="${MONO}" font-size="20" fill="${C.cyan}" opacity=".9" class="fade" style="animation-delay:.1s">// hello, world — I'm</text>
<text x="68" y="190" font-family="${SANS}" font-size="66" font-weight="800" letter-spacing="-1.5" fill="url(#name)" class="fade" style="animation-delay:.25s">Azwad Wakif Rajin</text>
<g clip-path="url(#typed)"><text x="72" y="240" font-family="${MONO}" font-size="21" fill="${C.ink}" textLength="560" lengthAdjust="spacingAndGlyphs">Software &amp; Autonomy Lead · Team Interplanetar</text></g>
<rect y="221" width="11" height="24" fill="${C.mars}" class="caret"><animate attributeName="x" from="72" to="642" begin=".5s" dur="2.4s" fill="freeze"/></rect>
<text x="72" y="282" font-family="${SANS}" font-size="19" fill="${C.dim}" class="fade" style="animation-delay:3s">building brains for Mars rovers, drones &amp; robots — ME @ BUET</text>
`;
  const css = auroraCss(blobs) + STAR_CSS +
    `.fade{opacity:0;animation:fade 1s ease-out forwards}@keyframes fade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}` +
    `.caret{animation:blink 1s steps(1) infinite}@keyframes blink{50%{opacity:0}}` +
    `.bob{animation:bob 7s ease-in-out infinite}@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}`;
  return frame(W, H, defs, body, css);
}

// ───────────────────────────── about (terminal) ─────────────────────────────
function about() {
  const W = 1200, H = 470;
  const blobs = [[1050, 380, 170, C.violet, -100, -40, 12], [140, 420, 140, C.cyan, 90, -50, 14]];
  const lines = [
    ['$', 'whoami'],
    ['→', 'Mechanical Engineering undergrad @ BUET'],
    ['→', 'Software & Autonomy Division Lead @ Team Interplanetar — Mars rover'],
    ['$', 'cat focus.txt'],
    ['→', 'ROS 2 · PX4 / ArduPilot · Unity simulation · embedded firmware'],
    ['→', 'control systems, autonomy, and the web/desktop tools around them'],
    ['$', 'ls ~/flagship'],
    ['', 'VENTRA · ssh-portal · localShare · drone_sim_unity · px4_ulog_analyzer'],
  ];
  let t = 0.4, body = '', clips = '';
  lines.forEach(([p, s], i) => {
    const y = 128 + i * 40, cmd = p === '$';
    const width = (s.length + 3) * 13.2 + 20, dur = cmd ? Math.max(.5, s.length * .055) : .45;
    clips += `<clipPath id="l${i}"><rect x="60" y="${y - 28}" width="0" height="38"><animate attributeName="width" from="0" to="${f(width)}" begin="${f(t)}s" dur="${f(dur)}s" fill="freeze"/></rect></clipPath>`;
    const pc = cmd ? C.cyan : C.mars, sc = cmd ? C.ink : p ? C.dim : C.pink;
    body += `<g clip-path="url(#l${i})" font-family="${MONO}" font-size="22"><text x="64" y="${y}" fill="${pc}">${p}</text><text x="${p ? 96 : 64}" y="${y}" fill="${sc}"${cmd ? ' font-weight="700"' : ''}>${esc(s)}</text></g>`;
    t += dur + (cmd ? .25 : .12);
  });
  const yEnd = 128 + lines.length * 40;
  body += `<text x="64" y="${yEnd}" font-family="${MONO}" font-size="22" fill="${C.cyan}" opacity="0">$<set attributeName="opacity" to="1" begin="${f(t)}s" fill="freeze"/></text><rect x="96" y="${yEnd - 19}" width="12" height="24" fill="${C.mars}" opacity="0" class="caret"><set attributeName="opacity" to="1" begin="${f(t)}s" fill="freeze"/></rect>`;
  const chrome = `<rect x="0" y="0" width="${W}" height="56" fill="#ffffff" opacity=".04"/>` +
    [['#ff5f57', 36], ['#febc2e', 62], ['#28c840', 88]].map(([c, x]) => `<circle cx="${x}" cy="28" r="7" fill="${c}"/>`).join('') +
    `<text x="${W / 2}" y="35" text-anchor="middle" font-family="${MONO}" font-size="16" fill="${C.dim}">wakif@interplanetar: ~</text>`;
  return frame(W, H, clips, aurora(W, H, blobs) + chrome + body, auroraCss(blobs) + `.caret{animation:blink 1s steps(1) infinite}@keyframes blink{50%{opacity:0}}`);
}

// ───────────────────────────── stack (3D keycaps) ─────────────────────────────
function stack() {
  const W = 1200;
  const groups = [
    ['robotics', C.mars, ['ROS 2', 'PX4', 'ArduPilot', 'Embedded C', 'Controls']],
    ['languages', C.violet, ['Python', 'C++', 'C#', 'C', 'JavaScript']],
    ['sim & tools', C.cyan, ['Unity', 'Linux', 'Git', 'Firebase', 'CAD']],
  ];
  let y = 120, body = '', k = 0;
  for (const [label, col, items] of groups) {
    body += `<text x="64" y="${y + 36}" font-family="${MONO}" font-size="17" fill="${col}" letter-spacing="1">${esc(label)}</text>`;
    let x = 230;
    for (const name of items) {
      const w = name.length * 12.5 + 52, d = f(-k * .37);
      body += `<g class="cap" style="animation-delay:${d}s">
<rect x="${x}" y="${y + 12}" width="${f(w)}" height="54" rx="14" fill="${col}" opacity=".35"/>
<rect x="${x}" y="${y}" width="${f(w)}" height="54" rx="14" fill="url(#cap)" stroke="${col}" stroke-opacity=".8" stroke-width="1.5"/>
<rect x="${x + 6}" y="${y + 5}" width="${f(w - 12)}" height="20" rx="9" fill="#fff" opacity=".07"/>
<text x="${f(x + w / 2)}" y="${y + 35}" text-anchor="middle" font-family="${SANS}" font-size="20" font-weight="600" fill="${C.ink}">${esc(name)}</text></g>`;
      x += w + 22; k++;
    }
    y += 96;
  }
  const H = y + 30;
  const blobs = [[200, 60, 150, C.cyan, 120, 60, 12], [1000, H - 40, 170, C.mars, -120, -40, 14], [640, H / 2, 120, C.violet, 60, 50, 10]];
  const defs = `<linearGradient id="cap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2850"/><stop offset="1" stop-color="#15142f"/></linearGradient>`;
  const title = `<text x="64" y="72" font-family="${SANS}" font-size="30" font-weight="800" fill="${C.ink}">toolbox</text><rect x="64" y="86" width="0" height="4" rx="2" fill="url(#edge)"><animate attributeName="width" from="0" to="120" dur="1.2s" fill="freeze"/></rect>`;
  const css = auroraCss(blobs) + `.cap{animation:float 4s ease-in-out infinite}@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}`;
  return frame(W, H, defs, aurora(W, H, blobs) + stars(W, H, 25) + title + body, css + STAR_CSS);
}

// ───────────────────────────── footer (waves) ─────────────────────────────
function footer() {
  const W = 1200, H = 200;
  const wave = (y, amp, len) => {
    let d = `M0 ${y}`;
    for (let x = 0; x < W * 2; x += len) d += ` q ${len / 4} ${-amp} ${len / 2} 0 t ${len / 2} 0`;
    return d + ` V ${H} H 0 Z`;
  };
  const layers = [[C.violet, .45, 118, 22, 300, 14], [C.cyan, .35, 138, 16, 240, 10], [C.mars, .5, 158, 18, 400, 18]];
  let body = '<g mask="url(#wfade)">';
  layers.forEach(([col, op, y, amp, len, dur], i) => {
    body += `<path d="${wave(y, amp, len)}" fill="${col}" opacity="${op}" style="animation:slide${i % 2} ${dur}s linear infinite"/>`;
  });
  body += '</g>';
  body += `<text x="${W / 2}" y="72" text-anchor="middle" font-family="${MONO}" font-size="22" fill="${C.ink}">ad astra per aspera <tspan fill="${C.mars}">✦</tspan> thanks for dropping by</text>`;
  const defs = `<linearGradient id="wf" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity=".25"/></linearGradient><mask id="wfade"><rect width="${W}" height="${H}" fill="url(#wf)"/></mask>`;
  const css = `@keyframes slide0{from{transform:translateX(0)}to{transform:translateX(-${W}px)}}@keyframes slide1{from{transform:translateX(-${W}px)}to{transform:translateX(0)}}` + STAR_CSS;
  return frame(W, H, defs, stars(W, H, 30, 110) + body, css);
}

// ───────────────────────────── stats (needs GITHUB_TOKEN) ─────────────────────────────
// Markup/build languages that say little about what I write.
const SKIP_LANG = new Set(['HTML', 'CSS', 'SCSS', 'ShaderLab', 'HLSL', 'GLSL', 'CMake', 'Makefile', 'Jupyter Notebook', 'Dockerfile', 'Batchfile', 'PowerShell', 'Procfile', 'TeX']);

async function gql(query, token = process.env.GITHUB_TOKEN, tries = 4) {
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
    headers: { authorization: `bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'profile-art' },
    body: JSON.stringify({ query }),
  });
  const j = await r.json();
  if (!r.ok || j.errors) throw new Error(JSON.stringify(j.errors || j));
  return j.data;
}

// Query the user by login: with the Actions token, `viewer` would be the github-actions bot.
const LOGIN = process.env.GITHUB_REPOSITORY_OWNER || 'WakifRajin';
// Contribution calendar: the token that sees what the public profile shows, where private work
// (org repos included) appears as anonymous counts. A fine-grained PAT drops org private work.
const CAL = process.env.CALENDAR_TOKEN || process.env.GITHUB_TOKEN;

async function fetchStats() {
  const coll = `contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}} totalCommitContributions restrictedContributionsCount`;
  const base = await gql(`{user(login:"${LOGIN}"){login createdAt followers{totalCount}
    repositories(ownerAffiliations:OWNER,isFork:false,first:100){totalCount nodes{stargazerCount languages(first:10,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}}
    contributionsCollection{${coll}}}}`);
  const yearCal = (await gql(`{user(login:"${LOGIN}"){contributionsCollection{${coll}}}}`, CAL)).user.contributionsCollection.contributionCalendar;
  const v = base.user, now = new Date();
  // All-time totals and streaks: one contributionsCollection per calendar year.
  const hist = {};
  for (let y = new Date(v.createdAt).getUTCFullYear(); y <= now.getUTCFullYear(); y++)
    hist[y] = (await gql(`{user(login:"${LOGIN}"){contributionsCollection(from:"${y}-01-01T00:00:00Z",to:"${y}-12-31T23:59:59Z"){${coll}}}}`, CAL)).user.contributionsCollection;

  const days = new Map();
  let allContrib = 0, allCommits = 0;
  for (const c of Object.values(hist)) {
    allContrib += c.contributionCalendar.totalContributions;
    allCommits += c.totalCommitContributions;
    for (const w of c.contributionCalendar.weeks) for (const d of w.contributionDays) days.set(d.date, d.contributionCount);
  }
  const sorted = [...days.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).filter(([d]) => d <= new Date(now.getTime() + 14 * 3600e3).toISOString().slice(0, 10)); // calendar dates are local; UTC+14 is the latest "today" anywhere
  let longest = 0, run = 0;
  for (const [, n] of sorted) { run = n ? run + 1 : 0; longest = Math.max(longest, run); }
  let i = sorted.length - 1, current = 0;
  if (i >= 0 && !sorted[i][1]) i--; // today not counted yet is not a break
  for (; i >= 0 && sorted[i][1]; i--) current++;

  const lang = new Map();
  let stars = 0;
  for (const r of v.repositories.nodes) {
    stars += r.stargazerCount;
    for (const e of r.languages.edges) if (!SKIP_LANG.has(e.node.name)) lang.set(e.node.name, (lang.get(e.node.name) || 0) + e.size);
  }
  return {
    weeks: yearCal.weeks.map((w) => w.contributionDays.map((d) => d.contributionCount)),
    yearContrib: yearCal.totalContributions, allContrib, allCommits, current, longest,
    repos: v.repositories.totalCount, stars, followers: v.followers.totalCount,
    langs: [...lang.entries()].sort((a, b) => b[1] - a[1]),
    updated: now.toISOString().slice(0, 10),
  };
}

function shade(hex, k) { // k<0 darker, k>0 lighter
  const n = parseInt(hex.slice(1), 16), ch = [n >> 16, (n >> 8) & 255, n & 255];
  return '#' + ch.map((c) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k).toString(16).padStart(2, '0')).join('');
}

function stats(s) {
  const W = 1200, H = 640;
  const fmt = (n) => n.toLocaleString('en-US');
  const blobs = [[1000, 120, 170, C.violet, -90, 60, 13], [160, 520, 150, C.cyan, 100, -40, 15], [760, 470, 130, C.mars, -70, -50, 11]];
  const defs = `<linearGradient id="num" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.cyan}"/><stop offset="1" stop-color="${C.violet}"/></linearGradient>
<linearGradient id="fire" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbbf24"/><stop offset="1" stop-color="${C.mars}"/></linearGradient>`;
  let body = `<text x="64" y="72" font-family="${SANS}" font-size="30" font-weight="800" fill="${C.ink}">stats</text><rect x="64" y="86" width="0" height="4" rx="2" fill="url(#edge)"><animate attributeName="width" from="0" to="90" dur="1.2s" fill="freeze"/></rect>`;

  // Tiles: 2 × 3.
  const tiles = [
    [fmt(s.yearContrib), 'contributions', 'num'], [fmt(s.allCommits), 'total commits', 'num'],
    [`${s.current}d`, 'current streak', 'fire'], [`${s.longest}d`, 'longest streak', 'fire'],
    [fmt(s.repos), 'repositories', 'num'], [fmt(s.stars), 'stars', 'num'],
  ];
  tiles.forEach(([n, label, g], i) => {
    const x = 64 + (i % 2) * 196, y = 122 + Math.floor(i / 2) * 124;
    body += `<g class="pop" style="animation-delay:${f(.15 + i * .1)}s">
<rect x="${x}" y="${y}" width="180" height="108" rx="18" fill="#fff" fill-opacity=".045" stroke="#fff" stroke-opacity=".09"/>
<text x="${x + 20}" y="${y + 58}" font-family="${SANS}" font-size="40" font-weight="800" fill="url(#${g})" letter-spacing="-1">${n}</text>
<text x="${x + 20}" y="${y + 86}" font-family="${MONO}" font-size="14" fill="${C.dim}">${label}</text></g>`;
  });

  // 3D contribution skyline: weeks run left→right, weekdays recede up-right; one prism per day.
  const wk = s.weeks, max = Math.max(1, ...wk.flat());
  const WV = [11.3, -1.6], DV = [5, -5], ox = 486, oy = 462, gap = .84, levels = ['#8b5cf6', '#c06cf0', C.pink, C.mars, '#fbbf24'];
  const pt = (w, d, h = 0) => [ox + w * WV[0] + (6 - d) * DV[0], oy + w * WV[1] + (6 - d) * DV[1] - h];
  const poly = (ps, fill) => `<path d="M${ps.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z" fill="${fill}"/>`;
  let sky = '';
  for (let d = 0; d < 7; d++) for (let w = 0; w < wk.length; w++) { // back row (d=0, Sunday) first
    const n = wk[w][d];
    if (n === undefined) continue;
    const g = (1 - gap) / 2, c = (ww, dd, h) => pt(w + g + ww * gap, d - g - dd * gap, h);
    if (!n) { sky += `<g class="rise" style="animation-delay:${f(.3 + w * .02)}s">${poly([c(0, 0, 0), c(1, 0, 0), c(1, 1, 0), c(0, 1, 0)], '#ffffff12')}</g>`; continue; }
    const r = Math.sqrt(n / max), h = 4 + 150 * r, col = levels[Math.min(4, Math.floor(r * 5))];
    sky += `<g class="rise" style="animation-delay:${f(.3 + w * .02)}s">` +
      poly([c(0, 1, 0), c(1, 1, 0), c(1, 1, h), c(0, 1, h)], shade(col, -.3)) +   // front
      poly([c(1, 1, 0), c(1, 0, 0), c(1, 0, h), c(1, 1, h)], shade(col, -.55)) + // right
      poly([c(0, 0, h), c(1, 0, h), c(1, 1, h), c(0, 1, h)], shade(col, .2)) + '</g>'; // top
  }
  body += sky;
  body += `<text x="1136" y="150" text-anchor="end" font-family="${MONO}" font-size="15" fill="${C.dim}">last 12 months <tspan fill="${C.ink}">${fmt(s.yearContrib)}</tspan> contributions</text>`;

  // Language bar.
  const top = s.langs.slice(0, 6), total = s.langs.reduce((t, [, n]) => t + n, 0) || 1;
  const rest = total - top.reduce((t, [, n]) => t + n, 0);
  if (rest > 0) top.push(['other', rest]);
  const pal = [C.mars, C.violet, C.cyan, C.pink, '#fbbf24', '#34d399', '#64748b'];
  const bx = 64, bw = 1072, by = 532;
  body += `<text x="64" y="${by - 18}" font-family="${MONO}" font-size="15" fill="${C.dim}">languages · by code size</text><clipPath id="bar"><rect x="${bx}" y="${by}" width="${bw}" height="14" rx="7"/></clipPath><g clip-path="url(#bar)"><rect x="${bx}" y="${by}" width="${bw}" height="14" fill="#fff" fill-opacity=".06"/>`;
  let x = bx, lx = 64, legend = '';
  top.forEach(([name, n], i) => {
    const w = (n / total) * bw, pct = (100 * n / total).toFixed(1);
    body += `<rect x="${f(x)}" y="${by}" width="0" height="14" fill="${pal[i]}"><animate attributeName="width" from="0" to="${f(w + .5)}" begin="${f(.6 + i * .12)}s" dur=".7s" fill="freeze"/></rect>`;
    legend += `<circle cx="${lx + 6}" cy="${by + 45}" r="6" fill="${pal[i]}"/><text x="${lx + 20}" y="${by + 51}" font-family="${SANS}" font-size="17" fill="${C.ink}">${esc(name)} <tspan fill="${C.dim}" font-family="${MONO}" font-size="14">${pct}%</tspan></text>`;
    x += w; lx += 28 + (name.length + pct.length + 2) * 9.6;
  });
  body += `</g>${legend}`;
  body += `<text x="1136" y="${H - 22}" text-anchor="end" font-family="${MONO}" font-size="12" fill="${C.dim}" opacity=".6">updated ${s.updated}</text>`;

  const css = auroraCss(blobs) +
    `.pop{opacity:0;animation:pop .7s cubic-bezier(.2,.9,.3,1.2) forwards}@keyframes pop{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}` +
    `.rise{opacity:0;animation:rise .9s cubic-bezier(.2,.8,.2,1) forwards}@keyframes rise{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:none}}`;
  return frame(W, H, defs, aurora(W, H, blobs) + body, css);
}

const files = { 'hero.svg': hero(), 'about.svg': about(), 'stack.svg': stack(), 'footer.svg': footer() };
if (process.env.GITHUB_TOKEN) files['stats.svg'] = stats(await fetchStats());
else console.log('GITHUB_TOKEN not set: keeping the existing stats.svg');
for (const [n, s] of Object.entries(files)) { writeFileSync(join(OUT, n), s); console.log(n, s.length, 'bytes'); }
