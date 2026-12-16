// Difficulty bot, run from the in-game lab: plays the real game through window.__game like a person
// (reaction time, aim error on the chair and the tray, a hold error that grows with the distance)
// and counts where it falls. Loaded only when the lab starts it.
import { LIVE_NAMES } from './vivas.js';
import { NAMES } from './props.js';

const nameOf = k => LIVE_NAMES[k] || NAMES[k] || k;
const LIVE_KINDS = new Set(Object.keys(LIVE_NAMES));
// react: seconds before pressing; aim: timing error on the chair and the tray (s);
// abs + rel * hold: how far off the hold is (s); short: tendency to fall a little short.
export const SKILLS = {
  bueno: { name: 'Bueno', react: .28, aim: .045, abs: .02, rel: .035, short: 0 },
  normal: { name: 'Normal', react: .42, aim: .075, abs: .03, rel: .065, short: -.01 },
  novato: { name: 'Novato', react: .6, aim: .12, abs: .05, rel: .11, short: -.03 },
};
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const RIDE = new Set(['idle', 'land', 'teeter', 'charge']);
const FAIL = new Set(['slip', 'fall', 'floor', 'sink', 'doomed']);

// Runs `total` games; onProgress(run) after each one, onDone(run) at the end. Returns { stop }.
// Where a piece is now: the train's wagon and the yarn ball carry their deck away from the piece's middle.
const at = p => { if (!(p.move && p.deck)) return p.g.position; p.deck.updateWorldMatrix(true, false); const e = p.deck.matrixWorld.elements; return { x: e[12], z: e[14] }; };
export function startBot(G, { skill, total, piece, from, speed }, { onProgress, onDone }) {
  const sk = SKILLS[skill];
  const r = { skill, total, piece, played: 0, games: [], seen: {} };
  const newGame = () => { Object.assign(r, { fail: null, done: false, jumps: 0, gameT: 0, idleFor: undefined, prev: null, miss: 0, lastPlat: null }); G.restart(); };
  const stop = () => { G.onStep = null; G.speed = 1; onDone(r); };

  function step(dt) {
    const state = G.state, plats = G.plats, cur = G.cur;
    r.gameT += dt;
    // Every piece the cat gets to stand on.
    if (plats[cur] !== r.lastPlat) { r.lastPlat = plats[cur]; if (state !== 'drop') r.seen[plats[cur].kind] = (r.seen[plats[cur].kind] || 0) + 1; }
    // The first state that leads to losing, and why.
    if (!r.fail && FAIL.has(state)) {
      const on = RIDE.has(r.prev);
      const why = state === 'sink' ? 'La caja se abrió' : state === 'doomed' ? 'Reventaron los globos'
        : state === 'fall' && on ? 'El libro lo aventó' : state === 'slip' && on ? 'Se resbaló del hielo'
        : state === 'slip' ? 'Orilla, casi la libra' : state === 'fall' ? 'Chocó de lado' : r.miss > 0 ? 'Se pasó' : 'No llegó';
      r.fail = { why, on, at: on ? plats[cur].kind : r.jumpTo, from: on ? null : r.jumpFrom };
    }
    r.prev = state;
    if (state === 'over') {
      if (!r.done) { r.done = true; r.games.push({ score: G.score, jumps: r.jumps, time: r.gameT, ...(r.fail || { why: 'Otra', at: '?' }) }); r.played++; onProgress(r); }
      if (G.st > .5) { if (r.played >= r.total) return stop(); newGame(); }
      return;
    }
    if (G.bounce) { r.jumpFrom = plats[cur].kind; r.jumpTo = plats[cur + 1].kind; r.miss = 0; } // the jelly jumps by itself
    if (state === 'idle' && !G.glide && !G.bounce) {
      const pc = plats[cur], nx = plats[cur + 1], P = G.cat.root.position, N = at(nx), tx = N.x - P.x, tz = N.z - P.z;
      if (r.idleFor === undefined) { r.idleFor = 0; r.think = sk.react * (.7 + Math.random() * .6); r.aimErr = gauss() * sk.aim; r.lastYaw = G.yaw; }
      r.idleFor += dt;
      if (r.idleFor < r.think) { r.lastYaw = G.yaw; return; }
      if (pc.aim) {
        // Press when the cat will face the next piece, a little early or late.
        const w = (G.yaw - r.lastYaw) / dt; r.lastYaw = G.yaw;
        const diff = wrap(Math.atan2(tx, tz) - G.yaw);
        // A person waits for the fast first spin to calm down, then presses as the cat comes round to face it
        // (only at that moment: once it has gone past, they wait for the next turn).
        if (Math.abs(w) > 3.2) return;
        if (Math.abs(w) > .2) { const lap = Math.PI / Math.abs(w); let t = diff / w; t = ((t + lap) % (2 * lap) + 2 * lap) % (2 * lap) - lap; if (t > r.aimErr || t < r.aimErr - 3 * dt) return; }
        else if (Math.abs(diff) > .25) return;
      }
      G.press();
      if (G.state === 'charge') { r.holdErr = gauss() * sk.abs + sk.short; r.holdRel = gauss() * sk.rel; r.idleFor = undefined; r.jumpFrom = pc.kind; r.jumpTo = nx.kind; }
      return;
    }
    if (state !== 'idle') r.idleFor = undefined;
    if (state === 'charge') {
      // Release when the hold matches the distance to the centre (it sees the ice slide, like a person would).
      const pc = plats[cur], nx = plats[cur + 1], P = G.cat.root.position, N = at(nx), tx = N.x - P.x, tz = N.z - P.z;
      let dist;
      if (pc.aim) dist = Math.max(0, tx * Math.sin(G.yaw) + tz * Math.cos(G.yaw));
      else { const C = at(pc), dx = N.x - C.x, dz = N.z - C.z; dist = (tx * dx + tz * dz) / Math.hypot(dx, dz); }
      const ideal = dist / (G.SPEED * (pc.boost?.() ?? 1)), want = ideal * (1 + r.holdRel) + r.holdErr;
      if (G.hold >= Math.min(want, G.MAXHOLD - .001)) { r.miss = Math.sign(G.hold - ideal); G.release(); r.jumps++; }
    }
  }
  G.lab = { piece, from }; G.speed = speed; G.onStep = step;
  newGame();
  return { stop };
}

/* ---------- the report: HTML for the lab, and plain text to copy ---------- */
const pct = (a, b) => (b ? Math.round(100 * a / b) : 0) + ' %';
const q = (arr, p) => { const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0; };
const fmt = n => n.toLocaleString('es-MX');
export function report(r) {
  const g = r.games, n = g.length;
  if (!n) return { html: '<p class="lead">Sin partidas todavía.</p>', text: '' };
  const scores = g.map(x => x.score), avg = scores.reduce((a, b) => a + b, 0) / n, mins = g.reduce((a, x) => a + x.time, 0) / n / 60;
  const marks = [20, 50, 100, 150, 200, 300], firstLive = -1;
  const reach = at => g.filter(x => x.score >= at).length;
  const causes = {}; for (const x of g) causes[x.why] = (causes[x.why] || 0) + 1;
  const died = {}, how = {}, fromLive = {};
  for (const x of g) {
    died[x.at] = (died[x.at] || 0) + 1; (how[x.at] ??= {})[x.why] = (how[x.at][x.why] || 0) + 1;
    if (x.from && LIVE_KINDS.has(x.from)) fromLive[x.from] = (fromLive[x.from] || 0) + 1;
  }
  const rows = [...new Set([...Object.keys(r.seen), ...Object.keys(died)])].filter(k => k !== '?' && k !== 'undefined').map(k => {
    const tries = (r.seen[k] || 0) + g.filter(x => x.at === k && !x.on).length, d = died[k] || 0;
    return { k, tries, d, rate: tries ? d / tries : 0, from: fromLive[k] || 0, why: Object.entries(how[k] || {}).sort((a, b) => b[1] - a[1]).map(([w, c]) => `${w} ${c}`).join(', ') };
  }).sort((a, b) => b.rate - a.rate || b.from - a.from);
  const top = Math.max(100, Math.ceil(q(scores, .95) / 10) * 10), bins = Array(Math.min(30, top / 10 + 1)).fill(0), w = top / (bins.length - 1);
  for (const s of scores) bins[Math.min(bins.length - 1, Math.floor(s / w))]++;
  const bmax = Math.max(...bins), title = `${n} partidas · ${SKILLS[r.skill].name}${r.piece ? ' · ' + LIVE_NAMES[r.piece] : ''}`;
  const card = (b, s) => `<div class="bcard"><b>${b}</b><span>${s}</span></div>`;
  const html = `
    <p class="lead">${title}</p>
    <div class="bcards">
      ${card(fmt(q(scores, .5)), 'puntos, la mitad saca menos')}${card(fmt(Math.round(avg)), 'promedio')}
      ${card(`${fmt(q(scores, .25))}–${fmt(q(scores, .75))}`, 'la mitad de en medio')}${card(fmt(Math.max(...scores)), 'la mejor')}
      ${card((g.reduce((a, x) => a + x.jumps, 0) / n).toFixed(1), 'saltos por partida')}${card(mins < 1 ? Math.round(mins * 60) + ' s' : mins.toFixed(1) + ' min', 'dura una partida')}
    </div>
    <p class="lead">Cuántos llegan</p>
    <div class="bcards">${marks.map(a => card(pct(reach(a), n), `a ${a}${a === firstLive ? ', primer objeto con vida' : ''}`)).join('')}</div>
    <p class="lead">Puntos al perder</p>
    <div class="bhist">${bins.map((c, i) => `<i style="height:${Math.max(1, 100 * c / bmax)}%"><span>${i % 3 ? '' : Math.round(i * w)}</span></i>`).join('')}</div>
    <p class="lead">Por qué pierde</p>
    <table class="btab"><tr><th>Causa</th><th>%</th></tr>${Object.entries(causes).sort((a, b) => b[1] - a[1]).map(([k, c]) => `<tr><td>${k}</td><td>${pct(c, n)}</td></tr>`).join('')}</table>
    <p class="lead">Qué pieza tira más</p>
    <table class="btab"><tr><th>Pieza</th><th>Llegó</th><th>Perdió</th><th>Tasa</th><th>Desde</th></tr>
      ${rows.map(x => `<tr${x.why ? ` title="${x.why}"` : ''}><td>${nameOf(x.k)}${LIVE_KINDS.has(x.k) ? ' *' : ''}</td><td>${x.tries}</td><td>${x.d}</td><td class="${x.rate > .15 ? 'bad' : ''}">${pct(x.d, x.tries)}</td><td>${x.from || ''}</td></tr>`).join('')}</table>
    <p class="note">* pieza con vida. Perdió: al saltar hacia ella o encima de ella. Desde: perdió en el salto que salió de ella. En rojo, más de 15 %.</p>`;
  const text = [`Bot ${title}`,
    `Mediana ${q(scores, .5)}, promedio ${Math.round(avg)}, mitad de en medio ${q(scores, .25)}-${q(scores, .75)}, mejor ${Math.max(...scores)}, ${mins.toFixed(1)} min por partida`,
    `Llegan: ${marks.map(a => `${a}: ${pct(reach(a), n)}`).join(', ')}`,
    `Causas: ${Object.entries(causes).sort((a, b) => b[1] - a[1]).map(([k, c]) => `${k} ${pct(c, n)}`).join(', ')}`,
    'Piezas (llegó / perdió / tasa / desde):', ...rows.map(x => `  ${nameOf(x.k)}: ${x.tries} / ${x.d} / ${pct(x.d, x.tries)} / ${x.from}`)].join('\n');
  return { html, text };
}
