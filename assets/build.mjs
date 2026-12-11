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

// ───────────────────────────── section header ─────────────────────────────
function header(text) {
  const W = 1200, H = 90;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img">
<defs><linearGradient id="u" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.cyan}"/><stop offset=".5" stop-color="${C.violet}"/><stop offset="1" stop-color="${C.mars}" stop-opacity="0"/></linearGradient></defs>
<style>.d{animation:p 2.4s ease-in-out infinite}@keyframes p{0%,100%{opacity:.35}50%{opacity:1}}${REDUCED}</style>
<circle cx="14" cy="46" r="7" fill="${C.mars}" class="d"/>
<text x="38" y="58" font-family="${SANS}" font-size="34" font-weight="800" fill="${C.violet}">${esc(text)}</text>
<rect x="38" y="72" width="0" height="4" rx="2" fill="url(#u)"><animate attributeName="width" from="0" to="${W - 60}" dur="1.6s" fill="freeze"/></rect>
</svg>
`;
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

const files = { 'hero.svg': hero(), 'about.svg': about(), 'stack.svg': stack(), 'footer.svg': footer(), 'h-stats.svg': header('stats') };
for (const [n, s] of Object.entries(files)) { writeFileSync(join(OUT, n), s); console.log(n, s.length, 'bytes'); }
