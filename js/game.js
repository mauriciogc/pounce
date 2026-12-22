// The game: hold to charge, release to jump onto the next piece. Same rules and feel as dev/gato.html
// (the lab), full screen, with sound, effects and the best score. Only Casa pieces for now.
import * as THREE from 'three';
import { look, CEL, free } from './look.js';
import { Cat, REST, idlePose, settlePose } from './cat.js';
import { PROPS, HOME_TIERS, NAMES, seeded, reach, noTinyShadows, onPropSound } from './props.js';
import { LIVE, LIVE_NAMES, LIVE_TIERS, SPIN } from './vivas.js';
import { ALIGN, onSound } from './nuevas.js';
import { unlock, sfx, chargeStart, chargeStop, setMuted, isMuted } from './sound.js';
import { POSES, wonPoses, waitPoses } from './cover.js';
import { COLORS, ACCS, wear, outfit, accById } from './wardrobe.js';
import { thumb } from './thumbs.js';
import { got, along, cardLine } from './unlock.js';

const FLOOR = 0x9fd6d6;
// Test mode keeps its own progress, like pipo's test career (Mau, 16 dic 2026: «si se reinicia todo o cualquier cosa
// NO tendría que afectar a su partida original»): in tests every progress key reads and writes a jump-test: copy,
// which starts as a copy of the real one. Turning tests on or off reloads, so everything is read from the right side.
const PROGRESS = ['jump-best', 'jump-best-x', 'jump-xp-seen', 'jump-centres', 'jump-pieces', 'jump-seen', 'jump-coat', 'jump-acc', 'jump-viewed', 'jump-played'];
const TESTING = (() => { try { return !!JSON.parse(localStorage.getItem('jump-dev')); } catch { return false; } })();
const keyOf = k => TESTING && PROGRESS.includes(k) ? 'jump-test:' + k.slice(5) : k;
const store = { get: (k, d) => { try { const v = localStorage.getItem(keyOf(k)); return v === null ? d : JSON.parse(v); } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(keyOf(k), JSON.stringify(v)); } catch {} } };
// The test progress: a copy of the real one (the first time, or «Copiar mi avance real»), or empty («Desde 0»).
function testProgress(how) {
  try {
    for (const k of PROGRESS) { const t = 'jump-test:' + k.slice(5), v = localStorage.getItem(k); localStorage.removeItem(t); if (how === 'copy' && v !== null) localStorage.setItem(t, v); }
    localStorage.setItem('jump-test:ready', '1');
  } catch {}
}
if (TESTING && !localStorage.getItem('jump-test:ready')) testProgress('copy');

/* ---------- page ---------- */
const stage = document.getElementById('game');
const scoreEl = document.getElementById('score'), bestEl = document.getElementById('best'), comboEl = document.getElementById('combo');
const hint = document.getElementById('hint'), muteBtn = document.getElementById('mute');
let best = store.get('jump-best', 0), startBest = best;
// Modo Experto (Mau, 16 dic 2026: «la idea es generar puntos y divertirse… si alguien quiere algo más avanzado, que lo
// active»): opens at record 500 in normal, chosen on the cover, with its own record. What changes is in XPSET; the
// normal game never gets harder. Prizes keep going by the normal record and the centres of any game.
const MODE = 'jump-mode', BESTX = 'jump-best-x', XPSEEN = 'jump-xp-seen', XP_OPEN = 500;
const XPSET = { size: .78, gap: 1.3, grow: 35, liveFrom: 10, liveGap: 2, centre: .13, pts: 10, rim: .3, pace: 1.3 };
let bestX = store.get(BESTX, 0);
let XP = store.get(MODE, 'normal') === 'experto' && best >= XP_OPEN ? XPSET : null;
startBest = XP ? bestX : best; let startNormal = best, startX = bestX; // prizes go by the normal record, the Experto ones by bestX
// Played at least once: until then the cover has only Jugar, no Álbum or Tu gato (Mau, 16 dic 2026).
const PLAYED = 'jump-played';
// Test mode (see the Lab corner below): { piece, from }. While it is on, records are not saved.
let lab = null;
// The cover (Mau, 15 dic 2026): the game opens on the first piece, close, with the cat in a pose won with the record
// (js/cover.js), at random. Not in test mode (the Lab shows any of them). Its first piece and the way to the next are set.
let coverId = null;
if (!store.get('jump-dev', 0)) { const won = wonPoses({ best, bestX: store.get('jump-best-x', 0), centres: store.get('jump-centres', 0), pieces: new Set(store.get('jump-pieces', [])) }); coverId = won[Math.floor(Math.random() * won.length)]; }
let firstKind = coverId ? POSES[coverId].piece : null, firstDir = coverId ? new THREE.Vector3(-1, 0, 0) : null;
// Points read the Mexican way: 12,345.
const fmt = n => n.toLocaleString('es-MX');
const say = text => { const el = document.getElementById('say'); el.textContent = ''; setTimeout(() => { el.textContent = text; }, 30); }; // screen readers
// The HUD shows the record from earlier games (startBest), not the live one: nothing on the very first game.
const showBest = () => { bestEl.textContent = lab ? 'Prueba' : startBest ? `Mejor ${fmt(startBest)}` : ''; bestEl.classList.remove('rec'); bestEl.classList.toggle('dev', !!lab); };
showBest();
// The HUD number keeps its size until it would reach the sound button (centred, so both sides keep room for it), then shrinks.
function fitHud() {
  scoreEl.style.fontSize = '';
  const room = innerWidth - 168, wide = scoreEl.scrollWidth; // the ink stroke draws past the measured box
  if (wide > room) scoreEl.style.fontSize = parseFloat(getComputedStyle(scoreEl).fontSize) * room / wide + 'px';
}
addEventListener('resize', () => fitHud());
setMuted(store.get('jump-muted', false));
const drawMute = () => { muteBtn.classList.toggle('off', isMuted()); muteBtn.setAttribute('aria-label', isMuted() ? 'Activar sonido' : 'Silenciar'); };
drawMute();
muteBtn.addEventListener('pointerdown', e => e.stopPropagation());
muteBtn.addEventListener('click', e => { e.stopPropagation(); unlock(); setMuted(!isMuted()); store.set('jump-muted', isMuted()); drawMute(); });

/* ---------- scene ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(FLOOR);
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 100);
const camOff = new THREE.Vector3(8, 9.5, 8), camAt = new THREE.Vector3(), camGoal = new THREE.Vector3();
let half = 3, aspect = 1, kick = 0;
let coverK = 0; const COVER_HALF = 2.5; // 1 = the close cover view, 0 = the game's
const frustum = () => { const h = (half + (COVER_HALF - half) * coverK) * (1 - kick * .045); Object.assign(cam, { left: -h * aspect, right: h * aspect, top: h, bottom: -h }); cam.updateProjectionMatrix(); };
// Narrow phones see a little more of the floor, so the next piece always fits.
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight, a = w / h;
  renderer.setSize(w, h, false);
  half = Math.min(4.3, Math.max(2.9, 1.95 / a)); aspect = a; frustum();
}
new ResizeObserver(resize).observe(stage);

const world = new THREE.Group(); scene.add(world);
// Cel light: lilac ambient is the shadow colour, a warm sun (Mau, 15 dic 2026: more light, more shadow).
world.add(new THREE.HemisphereLight(0xb9aef5, 0x8f82cf, 1.2));
const sun = new THREE.DirectionalLight(0xfff7ec, 2.7); CEL.uSunMax.value = sun.intensity;
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: .5, far: 40 }); sun.shadow.bias = -.002; sun.shadow.normalBias = .04;
world.add(sun, sun.target);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshBasicMaterial({ color: FLOOR })); floor.rotation.x = -Math.PI / 2; world.add(floor);
// Experto: open with the normal record (or always, in test mode); its floor is a late-afternoon tone, so you
// always know which game you're in.
const FLOOR_XP = 0x7aa9be;
const xpOpen = () => best >= XP_OPEN || !!lab; // in tests it is always there to try (Mau: «no me deja probar experto»)
function applyMode() {
  XP = store.get(MODE, 'normal') === 'experto' && xpOpen() ? XPSET : null;
  stage.classList.toggle('xp', !!XP);
  const c = XP ? FLOOR_XP : FLOOR; scene.background.setHex(c); floor.material.color.setHex(c);
}
applyMode();
const shade = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.ShadowMaterial({ color: 0x3a2f7a, opacity: .42 })); shade.rotation.x = -Math.PI / 2; shade.position.y = .002; shade.receiveShadow = true; world.add(shade);

/* ---------- pieces ---------- */
let plats = [], kinds = [], cur = 0, score = 0, combo = 0, landed = 0, maxCombo = 0, centres = 0;
// Soft pieces sink when the cat lands, never while it charges (Mau, 15 dic 2026): how much each one gives.
const SOFT = { puff: .22, cobijas: .13 };
// The sound of a landing, by what the piece is made of (Mau, 16 dic 2026: «que suene cuando cae en algo metálico…
// que los demás concuerden»; dev/nuevas.html). The new pieces say it themselves (mat); cardboard if nothing.
const MAT = { lavadora: 'metal', bascula: 'metal', bote: 'metal', microondas: 'metal', frigobar: 'metal', estufa: 'metal',
  libros: 'madera', huacal: 'madera', tele: 'madera', libro: 'madera', charola: 'madera',
  puff: 'suave', canasta: 'suave', costal: 'suave', chiles: 'suave', cobijas: 'suave', tapete: 'suave', bolsa: 'suave', almohada: 'suave', silla: 'suave',
  maleta: 'plastico', tambo: 'plastico', llantas: 'plastico', rejas: 'plastico', garrafon: 'plastico', sillas: 'plastico', sandia: 'plastico',
  olla: 'loza', jardinera: 'loza', hielo: 'loza', gelatina: 'pastel' };
onSound((name, arg) => sfx[name]?.(arg)); onPropSound(name => sfx[name]?.());
// Living pieces (js/vivas.js) talk to the game through this env: effects, sounds, and whether the cat rides them.
const RIDE = new Set(['idle', 'land', 'teeter', 'charge']);
const runs = [], temps = new Set();
const env = {
  run: g => { runs.push(g); },
  dust: (at, n = 6, col = 0xffffff, spread = 1, size = 1) => cloud(at.clone(), n, .07 * size, 1.6 * spread, .55 * spread, .5, [col]),
  ring: (at, size, col, delay = 0, life = .55) => ring(at, size, col, delay, life),
  add: m => { world.add(m); temps.add(m); },
  remove: m => { world.remove(m); temps.delete(m); m.traverse(o => { o.geometry?.dispose(); if (o.material && !o.material.userData?.shared) o.material.dispose(); }); }, // steam, crumbs, a popped balloon: all of it goes
  riding: p => p === plats[cur] && RIDE.has(state),
  holding: p => p === plats[cur] && state === 'charge',
  turn: dA => { yaw += dA; },
  carry: (p, dA) => { const c = p.g.position, P = cat.root.position, dx = P.x - c.x, dz = P.z - c.z, co = Math.cos(dA), si = Math.sin(dA); P.x = c.x + dx * co + dz * si; P.z = c.z - dx * si + dz * co; if (state !== 'charge') yaw += dA; },
  sfx: name => sfx[name]?.(),
};
const make = k => {
  const p = LIVE[k.kind] ? LIVE[k.kind](env) : PROPS[k.kind](seeded(k.seed)); noTinyShadows(p.g); p.g.position.copy(k.pos); p.soft ??= SOFT[k.kind]; p.kind = k.kind; p.mat ??= MAT[k.kind];
  // Train, yarn ball and hammock move you along a line: lay that line along the way here (the next piece keeps it).
  if (ALIGN[k.kind] && k.dir) {
    const d = k.dir, a = ALIGN[k.kind] === 'x' ? Math.atan2(-d.z, d.x) : Math.atan2(d.x, d.z); p.g.rotation.y = a;
    if (Math.abs(Math.sin(a)) > .5) for (const f of ['foot', 'space']) if (p[f]) p[f] = [p[f][1], p[f][0]];
    if (Math.abs(Math.sin(a)) > .5 && p.hit.box) p.hit = { box: [p.hit.box[1], p.hit.box[0]] };
  }
  if (XP && !k.cover) shrink(p, XP.size);
  return p;
};
// Experto's smaller pieces: the drawing goes into an inner group scaled down, and every size the game reads (top,
// footprint, height, the cushion's pull) is scaled the same. p.g keeps scale 1, which the game uses to grow pieces in
// and to sink the soft ones.
function shrink(p, s) {
  const inner = new THREE.Group(); inner.scale.setScalar(s); while (p.g.children.length) inner.add(p.g.children[0]); p.g.add(inner);
  const m = v => v.map(x => x * s);
  p.hit = p.hit.r ? { ...p.hit, r: p.hit.r * s } : p.hit.ell ? { ...p.hit, ell: m(p.hit.ell) } : { ...p.hit, box: m(p.hit.box) };
  if (p.foot) p.foot = m(p.foot); if (p.space) p.space = m(p.space); p.h *= s; if (p.magnet) p.magnet *= s;
  if (p.top) { const t = p.top; p.top = (x, z) => t(x / s, z / s) * s; }
}
// Where a piece is now: the train's wagon and the yarn ball move their deck, and that is what you land on.
const _ctr = new THREE.Vector3();
const ctr = p => p.move && p.deck ? (p.deck.updateWorldMatrix(true, false), p.deck.getWorldPosition(_ctr)) : p.g.position;
// One piece at a time (Mau, 15 dic 2026): the game starts with the box alone and every INTRO_EVERY pieces a new
// kind joins, in INTRO order (plain and living ones in between), with a quick «Nuevo» note when it appears.
// The new one is always the very next piece; after that it mixes with the others.
// Living pieces go in between (Mau, 15 dic 2026: «intercálalas, una con vida cada 2 normales»): caja, then two
// plain, one living, two plain, one living… so the floor cushion joins at piece 10.
const INTRO = (() => {
  const plain = HOME_TIERS.flatMap(t => t.add), living = LIVE_TIERS.flatMap(t => t.add), out = [plain[0]];
  for (let i = 1, j = 0; i < plain.length || j < living.length;) {
    for (let k = 0; k < 2 && i < plain.length; k++) out.push(plain[i++]);
    if (j < living.length) out.push(living[j++]);
  }
  return out;
})(), INTRO_EVERY = 3; // was 5 (18 dic 2026, Mau: «baja un poco los alcances de los obj para que salgan»)
const nameOf = k => LIVE_NAMES[k] || NAMES[k] || k;
let pieceN = 0; // pieces made this game (the Lab can start further on)
// One living piece every 3 or 4 plain ones, from those already in (was 7 or 8; Mau, 16 dic 2026: the frágil and the
// libro came out once a game at most, «debería de salir más seguido cuando se descubren»).
// A seed per game (phase 0 of dev/ideas-pounce.md): every random choice of the course (which piece, which way,
// how far, its size) comes from it, so the same seed with the same progress lays out the same course. The Lab can
// play one again (`replay`). Effects (dust, steam, crumbs) stay truly random: they don't change the course.
const newSeed = () => (Math.random() * 4294967296) >>> 0;
let seed = newSeed(), rnd = seeded(seed), replay = null;
// The log of the game: every jump (from, to, hold, where it landed, points, combo) and how it ended. The last 20
// games stay in jump-log for the Lab (Registro), test-mode ones marked.
const LOG = 'jump-log', LOG_KEEP = 20;
let log = null;
const newLog = () => ({ seed, at: Date.now(), mode: XP ? 'experto' : 'normal', test: !!lab, piece: lab?.piece || null, from: lab?.from || 0, jumps: [], end: null });
const r2 = x => Math.round(x * 100) / 100;
const gapAfter = () => XP ? XP.liveGap : 3 + (rnd() < .5 ? 1 : 0);
let sinceLive = 0, liveGap = 3, lastLive = null, nextLive = null;
const squish = p => { if (p.soft) p.sq = 0; };
// Next piece: never the same kind twice in a row; the gap depends on both sizes and grows a little with the score.
// The quick «Nuevo» note: in the Centro tag's place under the score (Mau: «que salga arriba… uno por uno»).
// Notes wait in line: if the Centro tag is up, it goes first, then each note in turn. A new centre takes the
// note away at once.
const noteEl = document.getElementById('nuevo'), noteQ = [];
let noteAnim = null, notePump = 0;
function note(name, tag = 'Nuevo', cls = '') { noteQ.push({ name, tag, cls }); clearTimeout(notePump); notePump = setTimeout(pumpNote, 60); }
function pumpNote() {
  if (!noteQ.length) return;
  if (tagAnim?.playState === 'running' || noteAnim?.playState === 'running') { notePump = setTimeout(pumpNote, 120); return; }
  const { name, tag, cls } = noteQ.shift(); noteEl.querySelector('.nn').textContent = name; noteEl.querySelector('.nt').textContent = tag; noteEl.className = 'nuevo ' + cls; say(`${tag}: ${name}`);
  noteEl.style.top = comboEl.offsetTop + 'px';
  noteAnim = noteEl.animate(calm.matches ? [{ opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 1, offset: .85 }, { opacity: 0 }] : [
    { opacity: 0, transform: 'translateY(6px) scale(.9)', easing: 'cubic-bezier(.23, 1, .32, 1)' },
    { opacity: 1, transform: 'scale(1.04)', offset: .1, easing: 'ease-out' }, { opacity: 1, transform: 'none', offset: .18 },
    { opacity: 1, transform: 'none', offset: .86, easing: 'cubic-bezier(.23, 1, .32, 1)' },
    { opacity: 0, transform: 'translateY(-4px) scale(.97)' }], { duration: 1600, fill: 'forwards' });
  noteAnim.onfinish = () => { notePump = setTimeout(pumpNote, 80); };
}
function dropNote() {
  if (noteAnim?.playState !== 'running') return;
  const o = +getComputedStyle(noteEl).opacity; noteAnim.cancel();
  noteAnim = noteEl.animate([{ opacity: o }, { opacity: 0 }], { duration: 120, easing: 'ease-out', fill: 'forwards' });
}
const hideNote = () => { noteQ.length = 0; clearTimeout(notePump); noteAnim?.cancel(); noteAnim = null; };
// Every kind ever seen (for the end card: what this game showed for the first time).
// The «Nuevo» note only the first time in your life you see a kind (Mau: «cuando ya las vio no hay que recordarle»);
// in test mode it shows every game and nothing is saved.
const SEEN = 'jump-seen', seenNow = new Set();
let seenBefore = new Set(store.get(SEEN, ['caja']));
function addKind(first) {
  const prev = kinds[kinds.length - 1];
  const n = pieceN++, step = Math.floor(n / INTRO_EVERY);
  // What you have already discovered in earlier games is in the mix from the third piece on; only the ones you
  // have never seen still wait their turn, one every INTRO_EVERY pieces.
  // Experto: every plain piece (and the water jug) from the start, the living ones all at once from piece 10.
  const have = XP ? [...INTRO.filter(k => !LIVE[k] || n >= XP.liveFrom), 'garrafon']
    : [...new Set([...INTRO.slice(0, step + 1), ...(!lab && n >= 2 ? INTRO.filter(k => seenBefore.has(k) && !SPIN.has(k)) : [])])];
  const fresh = !XP && n > 0 && n % INTRO_EVERY === 0 && step < INTRO.length ? INTRO[step] : null;
  const pool = have.filter(k => !LIVE[k]);
  const live = lab?.piece ? [lab.piece] : have.filter(k => LIVE[k]);
  let kind, isNew = false, isCover = false;
  // The cover's piece (the siesta's floor cushion) is scenery: it doesn't count as seen (Mau: «se gana cuando sale realmente en el avance»).
  if (!prev && firstKind) { kind = firstKind; firstKind = null; isCover = true; }
  else if (fresh && prev && !lab?.piece) {
    kind = fresh; isNew = true;
    if (LIVE[kind]) { lastLive = kind; sinceLive = 0; liveGap = gapAfter(); if (nextLive === kind) nextLive = null; } else sinceLive++;
  } else {
  // Pick which living piece comes next, then wait its turn.
  if (nextLive && !live.includes(nextLive)) nextLive = null;
  // The living piece you discovered last counts three times, so a fresh find comes back soon.
  if (!nextLive && live.length) {
    const o = live.filter(k => live.length === 1 || k !== lastLive), order = [...seenBefore].filter(k => LIVE[k]), newest = order[order.length - 1];
    const bag = o.flatMap(k => k === newest ? [k, k, k] : [k]); nextLive = bag[Math.floor(rnd() * bag.length)];
  }
  const need = lab?.piece ? 1 : liveGap;
  if (prev && nextLive && sinceLive >= need) {
    kind = nextLive; nextLive = null;
    lastLive = kind; sinceLive = 0; liveGap = gapAfter();
  } else {
    do kind = pool[Math.floor(rnd() * pool.length)]; while (prev && kind === prev.kind && pool.length > 1);
    sinceLive++;
  }
  }
  const k = { kind, isNew, cover: isCover, seed: (rnd() * 1e9) | 0, pos: new THREE.Vector3() };
  if (!isCover) seenNow.add(kind);
  if (!first) {
    // After a piece that moves you along a line, the way goes on straight.
    const dir = firstDir || (ALIGN[prev.kind] && prev.dir ? prev.dir.clone() : rnd() < .5 ? new THREE.Vector3(-1, 0, 0) : new THREE.Vector3(0, 0, -1)); firstDir = null;
    k.dir = dir;
    // Built once and kept (k.p): pushPlat puts this same piece in the world. It used to build both pieces again just
    // to measure them, three builds per new piece in one frame: the little stutter on the iPhone (Mau, 16 dic 2026).
    const a = prev.p || make(prev), b = k.p = make(k), more = Math.min(landed / (XP ? XP.grow : 50), 1) * .6;
    k.pos = prev.pos.clone().addScaledVector(dir, reach(a, dir) + reach(b, dir) + (.55 + rnd() * (1.2 + more)) * (XP ? XP.gap : 1));
  }
  kinds.push(k); return k;
}
// A piece that has left the way: its meshes and canvas textures go (free() in look.js; they were never freed,
// memory kept growing). Materials are per piece; the shader programs stay cached by the warm-up below.
function pushPlat(grow = true) {
  const k = addKind(!kinds.length), p = k.p || make(k); k.p = p; p.g.position.copy(k.pos);
  if (grow) { p.g.scale.setScalar(.01); p.grow = 0; }
  if (k.isNew && (lab || !seenBefore.has(k.kind))) note(nameOf(k.kind));
  if (!k.cover && !seenBefore.has(k.kind)) store.set(SEEN, [...new Set([...store.get(SEEN, ['caja']), k.kind])]);
  world.add(p.g); plats.push(p);
  if (plats.length > 6) { const old = plats.shift(); world.remove(old.g); free(old.g); kinds.shift(); cur--; }
}
log = newLog();
for (let i = 0; i < 3; i++) pushPlat(false);

const CENTRE = () => XP ? XP.centre : .2;
const dirTo = () => plats[cur + 1].g.position.clone().sub(plats[cur].g.position).setY(0).normalize();
const yawOf = d => Math.atan2(d.x, d.z);
const aim = () => camGoal.copy(plats[cur].g.position).lerp(plats[cur + 1].g.position, .5);

// The whole visible top of a piece counts (Mau, 15 dic 2026).
function inside(p, x, z) {
  const c = ctr(p), dx = x - c.x, dz = z - c.z;
  if (p.hit.r) { const d = Math.hypot(dx, dz); return d <= p.hit.r ? { d, edge: p.hit.r - d, dx, dz } : null; }
  if (p.hit.ell) { const [a, b] = p.hit.ell, u = Math.hypot(dx / a, dz / b); return u <= 1 ? { d: Math.hypot(dx, dz), edge: (1 - u) * Math.min(a, b), dx, dz } : null; }
  const [hx, hz] = p.hit.box;
  return Math.abs(dx) <= hx && Math.abs(dz) <= hz ? { d: Math.hypot(dx, dz), edge: Math.min(hx - Math.abs(dx), hz - Math.abs(dz)), dx, dz } : null;
}
// Height of the surface at (x, z): pieces with a mound or a rim say so with top().
const topAt = (p, x, z) => (p.top ? p.top(x - p.g.position.x, z - p.g.position.z) : p.h);
// Solid footprint of a piece: if (x, z) is within it (grown by m), the way out and how deep.
function overlap(p, x, z, m) {
  const c = ctr(p), dx = x - c.x, dz = z - c.z;
  const f = p.foot ? { box: p.foot } : p.hit.ell ? { box: p.hit.ell.map(v => v / .78) } : p.hit;
  if (f.r) { const d = Math.hypot(dx, dz); if (d >= f.r + m) return null; return { nx: d > 1e-4 ? dx / d : 1, nz: d > 1e-4 ? dz / d : 0, depth: f.r + m - d }; }
  const ox = f.box[0] + m - Math.abs(dx), oz = f.box[1] + m - Math.abs(dz);
  if (ox <= 0 || oz <= 0) return null;
  return ox < oz ? { nx: Math.sign(dx) || 1, nz: 0, depth: ox } : { nx: 0, nz: Math.sign(dz) || 1, depth: oz };
}

/* ---------- cat ---------- */
// What the cat wears (Mau, 15 dic 2026): the coat chosen in the album if the record has won it, and one accessory
// if the centres gathered across games have. Album pieces are won by a Centro on them, two per game at most.
const COAT = 'jump-coat', ACC = 'jump-acc', CENTRES = 'jump-centres', PIECES = 'jump-pieces';
const totalCentres = () => store.get(CENTRES, 0);
// Lab › Portada › «Todo ganado»: everything counts as won while test mode is on; your real progress is untouched
// and comes back when you leave tests (Mau: «al final si se quita se reinicia y se limpia»).
const allWon = () => !!lab?.all;
const uBest = () => allWon() ? 1e9 : best, uCentres = () => allWon() ? 1e9 : totalCentres();
let wonPieces = new Set(store.get(PIECES, [])), gotNow = [];
// Everything a prize can ask for (js/unlock.js); `all` is the Lab's «Todo ganado».
const prog = () => ({ best: uBest(), bestX: allWon() ? 1e9 : bestX, centres: uCentres(), shownCentres: totalCentres(), pieces: wonPieces, all: allWon() });
const coatNow = () => { const c = COLORS.find(x => x.id === store.get(COAT, 'lila')); return c && got('coat:' + c.id, c.by, prog()) ? c.id : 'lila'; };
// What it wears, one per place ({ slot: id }, Mau 16 dic 2026); only what is already won counts.
const accNow = () => { const o = outfit(store.get(ACC, null)); for (const k in o) if (!got('acc:' + o[k], accById(o[k]).by, prog())) delete o[k]; return o; };
function dressed() { look.fur = coatNow(); const c = new Cat(); wear(c, accNow()); return c; }
let cat = dressed(); world.add(cat.root);
// A new coat or accessory from the album: build the cat again where it stands.
function redress() {
  const old = cat; cat = dressed();
  cat.root.position.copy(old.root.position); cat.root.rotation.copy(old.root.rotation); cat.root.scale.copy(old.root.scale); cat.rig.rotation.copy(old.rig.rotation);
  world.remove(old.root); free(old.root); world.add(cat.root); // the old cat's fur pictures go too
  if (coverCtx) coverCtx.cat = cat; if (waitCtx) waitCtx.cat = cat;
}
let yaw = 0, yawGoal = 0, standY = 0;
const BODY = .13;
const _hp = new THREE.Vector3();
// Lying down the head reaches far from the feet: push the whole cat so legs, body and head stay out.
function keepOut() {
  for (const [y, rad] of [[.15, .14], [.4, .18], [.75, .36]]) {
    cat.rig.updateMatrixWorld(true); cat.rig.localToWorld(_hp.set(0, y, 0));
    for (const pl of plats) {
      const o = overlap(pl, _hp.x, _hp.z, rad);
      if (o && _hp.y < topAt(pl, _hp.x, _hp.z) - .02) { cat.root.position.x += o.nx * o.depth; cat.root.position.z += o.nz * o.depth; }
    }
  }
}
function placeCat(pos) {
  standY = topAt(plats[cur], pos.x, pos.z);
  cat.root.position.set(pos.x, standY, pos.z);
  yawGoal = yaw = yawOf(dirTo()); aim();
}

/* ---------- effects ---------- */
const puffs = [], puffGeo = new THREE.IcosahedronGeometry(1, 2), catBox = new THREE.Box3();
function cloud(at, n, size, speed, up, life, cols) {
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + Math.random() * .5, m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: cols[i % cols.length], transparent: true, depthWrite: false }));
    m.position.copy(at).add(new THREE.Vector3(Math.cos(a) * .08, Math.random() * .1, Math.sin(a) * .08)); world.add(m);
    puffs.push({ m, t: 0, life: life * (.8 + Math.random() * .4), s: size * (.7 + Math.random() * .6), v: new THREE.Vector3(Math.cos(a) * speed, up * (.5 + Math.random()), Math.sin(a) * speed) });
  }
}
const poof = at => { cloud(at, 9, .2, 2.2, 1.2, .6, [0xffffff, 0xffffff, 0xd9d2ff]); cloud(at, 4, .26, .6, .8, .55, [0xffffff]); };
const dust = (at, n = 7) => cloud(at.clone().add(new THREE.Vector3(0, .05, 0)), n, .09, 1.6, .2, .4, [0xffffff, 0xf3ecff]);
// Centre landing: a ring that opens on the top of the piece, and little sparks.
const rings = [], ringGeo = new THREE.RingGeometry(.82, 1, 48);
function ring(at, size, color = 0xffffff, delay = 0, life = .55) {
  const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0 }));
  m.rotation.x = -Math.PI / 2; m.position.copy(at).add(new THREE.Vector3(0, .02, 0)); m.scale.setScalar(.01); world.add(m);
  rings.push({ m, t: -delay, life, s: size });
}
// Centre: three gold and white rings one after another, a fountain of sparks, the camera leans in a touch.
function bullseye(at, combo) {
  const k = Math.min(combo, 6);
  ring(at, .6 + k * .06, 0xffd76a); ring(at, .9 + k * .08, 0xffffff, .08); ring(at, 1.2 + k * .1, 0xffd76a, .16, .6);
  cloud(at.clone().add(new THREE.Vector3(0, .3, 0)), 10 + k * 2, .055, 2.6, 3.2, .55, [0xffd76a, 0xfff3b0, 0xffffff]);
  kick = 1;
}
function effects(dt) {
  for (let i = puffs.length - 1; i >= 0; i--) {
    const f = puffs[i]; f.t += dt; const u = f.t / f.life;
    f.m.position.addScaledVector(f.v, dt); f.v.multiplyScalar(Math.exp(-dt * 5));
    f.m.scale.setScalar(f.s * (u < .25 ? .4 + u / .25 * .6 : 1 - (u - .25) / .75 * .7));
    f.m.material.opacity = u < .5 ? 1 : 1 - (u - .5) / .5;
    if (u >= 1) { world.remove(f.m); f.m.material.dispose(); puffs.splice(i, 1); }
  }
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i]; r.t += dt; if (r.t < 0) continue; const u = r.t / r.life;
    r.m.scale.setScalar(r.s * (.35 + (1 - (1 - u) ** 3) * .9)); r.m.material.opacity = .9 * (1 - u);
    if (u >= 1) { world.remove(r.m); r.m.material.dispose(); rings.splice(i, 1); }
  }
}
const buzz = ms => { try { navigator.vibrate?.(ms); } catch {} };

/* ---------- HUD ---------- */
function setScore(v, gold) {
  score = v; scoreEl.textContent = fmt(score); fitHud();
  scoreEl.classList.remove('bump', 'gold'); void scoreEl.offsetWidth; scoreEl.classList.add('bump'); if (gold) scoreEl.classList.add('gold');
  if (XP) { if (score > bestX) { bestX = score; store.set(BESTX, bestX); } }
  else if (score > best) { best = score; store.set('jump-best', best); }
  // Beating the record kept from earlier games turns the "Mejor" line into "Nuevo récord".
  if (startBest > 0 && score > startBest) { if (!bestEl.classList.contains('rec')) say('Nuevo récord'); bestEl.textContent = 'Nuevo récord'; bestEl.classList.add('rec'); } else showBest();
}
// Web Animations so a new centre can interrupt the last one cleanly. Quick in, held, quicker out.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const EASE = 'cubic-bezier(.23, 1, .32, 1)';
let tagAnim = null;
function flash(mult) {
  comboEl.querySelector('em').textContent = mult > 1 ? `x${mult}` : '';
  tagAnim?.cancel();
  dropNote();
  const k = calm.matches ? [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .8 }, { opacity: 0 }]
    : [{ opacity: 0, transform: 'translateY(6px) scale(.9)', easing: EASE }, { opacity: 1, transform: 'translateY(0) scale(1.04)', offset: .14, easing: 'ease-out' }, { opacity: 1, transform: 'scale(1)', offset: .24 },
       { opacity: 1, transform: 'scale(1)', offset: .82, easing: EASE }, { opacity: 0, transform: 'translateY(-4px) scale(.97)' }];
  // Easing goes on each step: on the whole timeline it would rush every step.
  tagAnim = comboEl.animate(k, { duration: 1150, fill: 'forwards' });
}
// A landing off the centre takes the tag away at once, so it never contradicts a +2.
function dropTag() {
  if (!tagAnim || tagAnim.playState !== 'running') return;
  const o = +getComputedStyle(comboEl).opacity; tagAnim.cancel();
  tagAnim = comboEl.animate([{ opacity: o }, { opacity: 0 }], { duration: 120, easing: 'ease-out', fill: 'forwards' });
}
function popText(text, pos, kind = '') {
  const v = pos.clone().project(cam), el = document.createElement('div');
  el.className = 'pop ' + kind; el.textContent = text; el.setAttribute('aria-hidden', 'true');
  const rise = kind === 'big' ? 56 : kind === 'small' ? 28 : 40;
  const a = el.animate(calm.matches ? [{ opacity: 1 }, { opacity: 1, offset: .6 }, { opacity: 0 }]
    : [{ opacity: 0, transform: 'translateY(4px) scale(.9)', easing: EASE }, { opacity: 1, transform: 'translateY(-8px) scale(1)', offset: .18, easing: 'ease-out' }, { opacity: 1, transform: `translateY(-${rise * .6}px) scale(1)`, offset: .6, easing: 'ease-in' }, { opacity: 0, transform: `translateY(-${rise}px) scale(.98)` }],
    { duration: kind === 'big' ? 950 : 750, fill: 'forwards' });
  a.onfinish = () => el.remove();
  // Keep the whole rise below the HUD tag so the two never overlap.
  const tagBottom = comboEl.getBoundingClientRect().bottom - stage.getBoundingClientRect().top, size = kind === 'big' ? 44 : 30;
  el.style.left = (v.x * .5 + .5) * stage.clientWidth + 'px';
  el.style.top = Math.max((-v.y * .5 + .5) * stage.clientHeight, tagBottom + 12 + size + rise) + 'px';
  stage.append(el);
}

/* ---------- end of a game, and a new one ---------- */
const overEl = document.getElementById('over'), againBtn = document.getElementById('again');
const OVER_READY = .45; // seconds before a tap can start again, so the tap that ended it doesn't skip the card
// Card in, then the points count up, then the best chip, then the button (when a tap starts the next game).
function showOver() {
  const scoreOut = document.getElementById('overScore'), ob = document.getElementById('overBest'), card = overEl.querySelector('.card');
  saveLog();
  // The chip only says what this game changed (the HUD showed «Mejor» all game; game-over review, 15 dic 2026):
  // first game «Tu primer récord», beat it «Nuevo récord · antes N», tie «¡Empataste tu récord!», otherwise nothing.
  const first = !startBest && score > 0, rec = startBest > 0 && score > startBest, tie = startBest > 0 && score === startBest;
  ob.innerHTML = first ? 'Tu primer récord' : rec ? `Nuevo récord <small>antes ${fmt(startBest)}</small>` : tie ? '¡Empataste tu récord!' : '';
  ob.classList.toggle('rec', rec); ob.classList.toggle('soft', first || tie); card.classList.toggle('rec', rec);
  // One fact about this run, never a reproach.
  const stat = document.getElementById('overStat');
  stat.innerHTML = maxCombo > 1 ? `<span class="stk combo">Combo <strong>x${maxCombo}</strong></span>` : centres ? `<span class="stk"><strong>${centres}</strong> ${centres === 1 ? 'centro' : 'centros'} en esta partida</span>` : '';
  if (!store.get(PLAYED, 0)) store.set(PLAYED, 1);
  const { chips: won, next } = wonThisGame(), wonEl = document.getElementById('overWon'), wl = wonEl.querySelector('.wl');
  wonEl.hidden = !won.length && !next; wonEl.classList.toggle('next', !won.length);
  wonEl.querySelector('small').textContent = won.length ? 'Ganaste' : '';
  // Won: a little sticker per prize (picture, name, what it is); three at most, the rest «+N más».
  const tile = (w, i) => `<span class="wt ${w.c}"><img id="wt${i}" alt=""><b>${w.t}</b><i>${w.k}</i></span>`;
  if (won.length) wl.innerHTML = won.slice(0, 3).map(tile).join('') + (won.length > 3 ? `<span class="wmore">+${won.length - 3} más en el álbum y en Tu gato</span>` : '');
  // Nothing won: the closest prize, with its picture and how far you are.
  else if (next) wl.innerHTML = `<span class="prog"><img id="wt0" alt=""><span><b>${next.t}</b>${next.piece ? '' : `<span class="pbar"><i style="width:${Math.min(100, next.have / next.need * 100)}%"></i></span>`}<em>${next.line}</em></span></span>`;
  for (const [i, w] of (won.length ? won.slice(0, 3) : next ? [next] : []).entries()) thumb(w.pic, false, url => { const img = document.getElementById('wt' + i); if (img) img.src = url; });
  // The game that opened Experto (normal record past 500 for the first time): say so, and offer to try it.
  const opened = !XP && !lab && startBest < XP_OPEN && best >= XP_OPEN, xo = document.getElementById('xpOpen'); xo.hidden = !opened;
  if (opened && !calm.matches) xo.animate([{ opacity: 0, transform: 'translateY(8px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: 700, easing: EASE, fill: 'backwards' });
  drawPeek(rec || tie || first || won.length > 0);
  overEl.hidden = false; stage.classList.add('ended'); document.getElementById('hud').setAttribute('aria-hidden', 'true');
  // Long scores shrink to fit the card: measure the final number at full size, then scale it down.
  card.style.setProperty('--fs', '96px'); scoreOut.textContent = fmt(score);
  const room = card.clientWidth - 48, wide = scoreOut.scrollWidth;
  card.style.setProperty('--fs', Math.max(28, Math.min(96, 96 * room / wide)) + 'px');
  const still = calm.matches, ease = 'cubic-bezier(.23, 1, .32, 1)', sheet = overEl.querySelector('.sheet'), peek = document.getElementById('overCat');
  overEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out', fill: 'forwards' });
  sheet.animate(still ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(14px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: ease, fill: 'forwards' });
  // The cat pops up from behind the card a beat later.
  if (!still) peek.animate([{ transform: 'translateY(46px)', opacity: 0 }, { transform: 'translateY(-4px)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 360, delay: 140, easing: 'ease-out', fill: 'backwards' });
  const t0 = performance.now(), dur = still || score === 0 ? 0 : 420;
  const tick = now => { const u = dur ? Math.min(1, (now - t0) / dur) : 1; scoreOut.textContent = fmt(Math.round(score * (1 - (1 - u) ** 3))); if (u < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  if (stat.innerHTML && !still) stat.firstChild.animate([{ opacity: 0, transform: 'scale(.6) rotate(6deg)' }, { opacity: 1, transform: 'scale(1.12)', offset: .6 }, { opacity: 1, transform: 'none' }], { duration: 340, delay: dur * .8 + 120, easing: 'ease-out', fill: 'backwards' });
  if (ob.innerHTML) ob.animate(still ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'scale(.85)' }, { opacity: 1, transform: 'scale(1.06)', offset: .6 }, { opacity: 1, transform: 'none' }], { duration: 300, delay: dur * .8, easing: 'ease-out', fill: 'backwards' });
  // What this game won pops in, one sticker after another; the next prize just slides in.
  if (!wonEl.hidden) {
    const items = won.length ? [...wl.children] : [wonEl];
    items.forEach((n, i) => n.animate(still ? [{ opacity: 0 }, { opacity: 1 }] : won.length ? [{ opacity: 0, transform: 'translateY(8px) scale(.7)' }, { opacity: 1, transform: 'scale(1.08)', offset: .6 }, { opacity: 1, transform: 'none' }] : [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: won.length ? 360 : 260, delay: dur * .8 + 200 + i * 90, easing: ease, fill: 'backwards' }));
  }
  homeBtn.animate(still ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 220, delay: OVER_READY * 1000, easing: ease, fill: 'forwards' });
  againBtn.animate(still ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 220, delay: OVER_READY * 1000, easing: ease, fill: 'forwards' })
    .onfinish = () => againBtn.focus({ preventScroll: true });
  say(`${score} puntos. ${ob.textContent}${won.length ? '. Ganaste ' + won.map(w => w.t).join(', ') : next ? '. ' + next.t + ': ' + next.line : ''}`);
}
// Lo que ganaste (Mau, 15 dic 2026): album pieces (a Centro on them, two per game), poses and coats won with this
// game's record, accessories won with the centres gathered. Nothing won: the closest next prize (by how far along
// you are), with a bar. Nothing in tests.
function wonThisGame() {
  const before = totalCentres(), total = before + centres; store.set(CENTRES, total);
  const coat = coatNow(), acc = accNow();
  // Prizes are won by record, centres or a piece in the album (js/unlock.js): won now = got after, not before.
  const was = { best: startNormal, bestX: startX, centres: before, pieces: new Set([...wonPieces].filter(k => !gotNow.includes(k))) };
  const now = { best, bestX, centres: total, pieces: wonPieces };
  const fresh = prizes().filter(z => got(z.key, z.by, now) && !got(z.key, z.by, was));
  const chips = [
    ...gotNow.map(k => ({ t: nameOf(k), k: 'al álbum', c: 'piece', pic: { type: 'piece', kind: k } })),
    ...fresh.map(z => ({ t: z.name, k: z.what, c: z.c, pic: z.pic(coat, acc) })),
  ];
  let next = null;
  if (!chips.length) {
    // The closest prize of each kind (pose, colour, accessory), by how far along you are. A piece prize counts as
    // halfway once you've met its piece in a game, and has no bar: just which piece to land on.
    const seen = new Set(store.get(SEEN, ['caja'])), cands = [];
    for (const c of ['pose', 'color', 'acc']) {
      const best1 = prizes().filter(z => z.c === c && !got(z.key, z.by, now) && (z.by.piece === undefined || seen.has(z.by.piece)) && (z.by.xbest === undefined || (XP && bestX > 0)))
        .map(z => { const { have, need } = along(z.by, now); return { z, have, need, r: z.by.piece !== undefined ? .5 : have / need }; })
        .sort((x, y) => y.r - x.r)[0];
      if (best1) cands.push({ t: best1.z.long, have: best1.have, need: best1.need, r: best1.r, piece: best1.z.by.piece !== undefined, line: cardLine(best1.z.by, now, nameOf), pic: best1.z.pic(coat, acc, true) });
    }
    next = cands.sort((x, y) => y.r - x.r)[0] || null;
  }
  return { chips, next };
}
// Every prize, with how the end card names it.
const prizes = () => [
  ...Object.entries(POSES).map(([id, p]) => ({ key: 'pose:' + id, by: p.by, c: 'pose', name: p.name, what: 'pose', long: `La pose ${p.name}`, pic: (coat, acc) => ({ type: 'pose', id, coat, acc }) })),
  ...COLORS.map(x => ({ key: 'coat:' + x.id, by: x.by, c: 'color', name: x.name, what: 'pelaje', long: `Pelaje ${x.name.toLowerCase()}`, pic: () => ({ type: 'head', coat: x.id, acc: null }) })),
  ...ACCS.map(a => ({ key: 'acc:' + a.id, by: a.by, c: 'acc', name: a.name, what: 'para tu gato', long: `${a.the} para tu gato`, pic: (coat, acc, lock) => ({ type: 'head', coat, acc: a.id, lockAcc: !!lock }) })),
];
// The peeking cat: a second small renderer draws our own cat once per card (dazed, or arms up on a record).
let peekR = null, peekScene, peekCam, peekCat;
function drawPeek(rec) { // rec: happy (a record, a tie, a first game or a prize); otherwise dazed
  if (!peekR) {
    peekR = new THREE.WebGLRenderer({ canvas: document.getElementById('overCat'), alpha: true, antialias: true });
    peekR.setPixelRatio(1); peekR.setSize(320, 320, false);
    peekScene = new THREE.Scene();
    peekScene.add(new THREE.HemisphereLight(0xb9aef5, 0x8f82cf, 1.2));
    const l = new THREE.DirectionalLight(0xfff7ec, 2.7); l.position.set(2, 5, 6); peekScene.add(l);
    peekCam = new THREE.PerspectiveCamera(26, 1, .1, 50); peekCam.position.set(0, 1.02, 3.6); peekCam.lookAt(0, .9, 0);
  }
  // Dressed like the cat in play (rebuilt when the album changed it).
  const key = coatNow() + accNow();
  if (peekCat?.key !== key) { if (peekCat) { peekScene.remove(peekCat.root); free(peekCat.root); } peekCat = dressed(); peekCat.key = key; peekScene.add(peekCat.root); }
  const T = rec ? { ...REST, arms: -2.75, elbow: .2, splay: .45, headPitch: -.15, earBack: 0, tailA: .8 }
    : { ...REST, arms: .15, elbow: .3, headTilt: .28, headYaw: .1, earBack: .7, crouch: .1 };
  peekCat.setMood(rec ? 'happy' : 'dizzy', 99);
  for (let i = 0; i < 40; i++) peekCat.update(1 / 60, T);
  peekR.render(peekScene, peekCam);
}
/* ---------- test mode and the Lab corner (as in pipo) ---------- */
// 8 taps on the end card's number bring out the Lab corner with test mode on (or take it all away). The corner stays
// between visits (jump-lab-shown): «Lab» opens the Lab window (js/lab.js, loaded only in test mode), «−»/«+» turn
// test mode off and on, «×» takes the corner away. In test mode progress goes to its own copy (jump-test:) and the HUD says «Prueba».
const DEV = 'jump-dev', LAB_SHOWN = 'jump-lab-shown', LAB_SET = 'jump-lab';
const unstore = k => { try { localStorage.removeItem(k); } catch {} };
let devOn = !!store.get(DEV, 0), labShown = devOn || !!store.get(LAB_SHOWN, 0);
let labUI = null, bot = false; // bot: the Lab's bot is playing, taps do nothing
const labSet = () => ({ piece: null, from: 0, ...store.get(LAB_SET, {}) });
const loadLab = () => labUI ? Promise.resolve(labUI) : import('./lab.js').then(m => (labUI = m.mount(window.__game)));
function devBar() {
  let bar = document.getElementById('devBar');
  if (!labShown) { bar?.remove(); return; }
  if (!bar) {
    bar = document.createElement('div'); bar.id = 'devBar'; bar.className = 'dev-bar';
    bar.innerHTML = '<button type="button" class="x" data-k="x" aria-label="Quitar Lab">×</button><button type="button" class="x" data-k="dev"></button><button type="button" data-k="lab">Lab</button>';
    bar.addEventListener('pointerdown', e => e.stopPropagation());
    bar.addEventListener('click', e => {
      const k = e.target.closest('button')?.dataset.k; if (!k) return;
      e.stopPropagation(); unlock();
      if (k === 'x') { labShown = false; unstore(LAB_SHOWN); devOn ? devOff() : devBar(); }
      else if (k === 'dev') devOn ? devOff() : devStart();
      else if (devOn) loadLab().then(l => l.toggle()); else devStart(true);
    });
    stage.append(bar);
  }
  bar.classList.toggle('off', !devOn);
  const dev = bar.querySelector('[data-k="dev"]'), labBtn = bar.querySelector('[data-k="lab"]');
  dev.textContent = devOn ? '−' : '+'; dev.setAttribute('aria-label', devOn ? 'Cerrar pruebas' : 'Iniciar pruebas');
  labBtn.textContent = bot ? 'Bot' : 'Lab'; labBtn.classList.toggle('on', bot);
}
// On and off reload: the progress changes side (real or test) and everything is read again.
function devStart(panel = false) {
  store.set(DEV, 1); if (panel) store.set('jump-lab-open', { ...store.get('jump-lab-open', {}), open: true });
  location.reload();
}
function devOff() { labUI?.stopBot(); unstore(DEV); location.reload(); }
let taps = 0, tapAt = 0;
document.getElementById('overScore').addEventListener('pointerdown', () => {
  const now = performance.now(); taps = now - tapAt < 700 ? taps + 1 : 1; tapAt = now;
  if (taps < 8) return; taps = 0;
  if (labShown) { labShown = false; unstore(LAB_SHOWN); devOn ? devOff() : devBar(); return; }
  labShown = true; store.set(LAB_SHOWN, 1); devStart(true);
});
againBtn.addEventListener('click', e => { e.stopPropagation(); if (state === 'over' && st > OVER_READY) restart(); });
// Inicio: back to the cover (a won pose at random), where the album is (Mau, 15 dic 2026).
const homeBtn = document.getElementById('home');
function goHome() {
  if (state !== 'over' || st <= OVER_READY) return;
  const won = wonPoses(prog()), id = won[Math.floor(Math.random() * won.length)];
  firstKind = POSES[id].piece; firstDir = new THREE.Vector3(-1, 0, 0);
  restart(true); enterCover(id); drawTags();
}
homeBtn.addEventListener('click', e => { e.stopPropagation(); goHome(); });
const tryBtn = document.getElementById('tryXp');
tryBtn.addEventListener('pointerdown', e => e.stopPropagation());
tryBtn.addEventListener('click', e => { e.stopPropagation(); if (state !== 'over' || st <= OVER_READY) return; setMode('experto', () => restart()); });
homeBtn.addEventListener('pointerdown', e => e.stopPropagation());
function restart(quiet) {
  chargeStop(); coverK = 0; coverEl.hidden = true; stage.classList.remove('covering'); waiting = null; idleFor = 0;
  againBtn.blur();
  for (const a of overEl.getAnimations({ subtree: true })) if (a.effect.target !== overEl) a.cancel();
  overEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-out', fill: 'forwards' }).onfinish = () => { overEl.hidden = true; };
  stage.classList.remove('ended');
  for (const p of plats) { world.remove(p.g); free(p.g); }
  plats = []; kinds = []; cur = 0; combo = 0; landed = 0; maxCombo = 0; centres = 0; applyMode(); startBest = XP ? bestX : best; startNormal = best; startX = bestX; gotNow = [];
  runs.length = 0; for (const m of [...temps]) env.remove(m); sinceLive = 0; liveGap = 3; lastLive = nextLive = null; slide = glide = bounce = null;
  document.getElementById('hud').removeAttribute('aria-hidden');
  score = 0; pieceN = lab?.from ?? 0; seenNow.clear(); seenBefore = new Set(store.get(SEEN, ['caja'])); hideNote();
  seed = replay ?? newSeed(); replay = null; rnd = seeded(seed); log = newLog();
  for (let i = 0; i < 3; i++) pushPlat(false);
  scoreEl.textContent = fmt(score); fitHud(); scoreEl.classList.remove('gold'); bestEl.classList.remove('rec'); showBest();
  placeCat(plats[0].g.position.clone()); camAt.copy(camGoal);
  cat.rig.rotation.set(0, 0, 0); cat.rig.position.set(0, 0, 0); lounge = 0; cat.root.scale.setScalar(1);
  state = 'drop'; st = 0; jump = { vy: 0 }; cat.root.position.y = standY + 5; if (!quiet) sfx.drop();
}

/* ---------- jump ---------- */
const SPEED = 3.1, MAXHOLD = 1.5;
let state = 'drop', st = 0, hold = 0, jump = { vy: 0 }, firstJump = true;
let slide = null, glide = null, bounce = null; // living pieces: ice slide, cushion glide, jelly bounce
function press() {
  unlock();
  if (state === 'over') return; // only its buttons start again or go home (Mau, 15 dic 2026)
  if (state !== 'idle' || glide || bounce) return;
  endWait(); // on ice you can charge while still sliding
  state = 'charge'; st = 0; hold = 0; chargeStart(MAXHOLD);
  if (firstJump) hint.classList.add('gone');
}
function release() {
  if (state !== 'charge') return;
  chargeStop(); firstJump = false;
  // On the chair and the lazy susan the jump goes where the cat looks; from the balloon crate it carries further.
  const pc = plats[cur], dist = SPEED * hold * (pc.boost?.() ?? 1), p0 = cat.root.position.clone();
  const dir = pc.aim ? new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)) : dirTo();
  launchTo(p0.clone().addScaledVector(dir, dist), dir);
  const lj = log.jumps[log.jumps.length - 1]; if (lj) { lj.by = 'tú'; lj.hold = Math.round(hold * 1000); }
  sfx.jump(hold / MAXHOLD);
}
function launchTo(end, dir, o = {}) {
  const p0 = cat.root.position.clone(), dist = Math.hypot(end.x - p0.x, end.z - p0.z);
  const onNext = inside(plats[cur + 1], end.x, end.z), onCur = !onNext && inside(plats[cur], end.x, end.z);
  const target = onNext ? plats[cur + 1] : onCur ? plats[cur] : plats[cur + 1];
  end.y = onNext || onCur ? topAt(target, end.x, end.z) : target.h;
  jump = { p0, end, T: .42 + dist * .045, peak: .75 + dist * .24, onNext, onCur, dir, ...o };
  // Any launch: yours (release fills in the hold) or a piece's (jelly, toaster, spring…).
  const nx = plats[cur + 1]; log.jumps.push({ n: landed + 1, from: plats[cur].kind, to: nx.kind, by: plats[cur].kind, dist: r2(dist), over: r2((end.x - nx.g.position.x) * dir.x + (end.z - nx.g.position.z) * dir.z) });
  // Landing on a moving deck: the arc follows it while the cat flies.
  if ((onNext || onCur) && target.move && target.deck) { jump.deckPl = target; jump.deckFrom = ctr(target).clone(); }
  state = 'air'; st = 0;
}
// On the end card only the button or the veil outside it starts again; taps on the card itself do nothing.
stage.addEventListener('pointerdown', e => { if (e.target.closest('button') || bot || (state === 'over' && e.target.closest('.sheet'))) return; e.preventDefault(); press(); });
addEventListener('pointerup', () => { if (!bot) release(); });
addEventListener('pointercancel', () => { if (!bot) release(); });
addEventListener('keydown', e => { if (bot || e.target.closest?.('.lab-panel')) return; if (state === 'cover' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); play(); return; } if (state === 'over') return; if (e.code === 'Space' && !e.repeat) { e.preventDefault(); press(); } });
addEventListener('keyup', e => { if (e.code === 'Space' && !bot) release(); });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (e.key === 'Tab' && state === 'over' && !e.target.closest?.('.lab-panel')) { e.preventDefault(); { const f = [...(tryBtn.closest('[hidden]') ? [] : [tryBtn]), homeBtn, againBtn, muteBtn], i = f.indexOf(document.activeElement); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); } } });
document.addEventListener('gesturestart', e => e.preventDefault());
// Leaving the app while charging must not leave the hum on.
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'charge') { chargeStop(); state = 'idle'; st = 0; } });

const AIR_STAND = [
  [0, { ext: .9, pitch: -.05, arch: -.1, stretch: 1.12, hA: .35, hK: .1, arms: -2.5, elbow: .15, splay: .4, tailA: -.4, tailBend: .04 }],
  [.3, { ext: 0, pitch: .05, arch: .15, stretch: 1.02, hA: -1.15, hK: 1.9, arms: -2.1, elbow: 1.4, splay: .25, tailA: -.2, tailBend: .05 }],
  [.6, { ext: 0, pitch: .1, arch: .1, stretch: 1, hA: -1.2, hK: 2.0, arms: -1.2, elbow: .3, splay: 1.25, tailA: .2, tailBend: .08 }],
  [.85, { ext: 0, pitch: .12, arch: 0, stretch: 1, hA: -.45, hK: .55, arms: -.7, elbow: .2, splay: 1.05, tailA: .5, tailBend: .1 }],
  [1, { ext: 0, pitch: .15, arch: .05, stretch: 1, hA: -.15, hK: .3, arms: -.4, elbow: .4, splay: .6, tailA: .7, tailBend: .12 }],
];
function airPose(k) {
  let i = 0; while (i < AIR_STAND.length - 2 && k > AIR_STAND[i + 1][0]) i++;
  const [k0, a] = AIR_STAND[i], [k1, b] = AIR_STAND[i + 1], u = Math.min(1, Math.max(0, (k - k0) / (k1 - k0))), e = u * u * (3 - 2 * u), o = {};
  for (const key in a) o[key] = a[key] + (b[key] - a[key]) * e;
  return o;
}

// Lean sign: +1 falls forward (over the far side), -1 backward (landed short).
const leanOf = (nx, nz) => Math.sign(nx * jump.dir.x + nz * jump.dir.z) || 1;
function slip(o, pos, top) {
  cat.root.position.set(pos.x, top, pos.z);
  Object.assign(jump, { out: new THREE.Vector3(o.nx, 0, o.nz), lean: leanOf(o.nx, o.nz), edgeY: top });
  state = 'slip'; st = 0; cat.setMood('wow', 2); sfx.wobble();
  cat.p.gH = 1; cat.p.squash = .85; cat.p.crouch = .45;
}
function bonk(o, pos) {
  cat.root.position.set(pos.x + o.nx * o.depth, pos.y, pos.z + o.nz * o.depth);
  Object.assign(jump, { vh: new THREE.Vector3(o.nx, 0, o.nz).multiplyScalar(.9), vy: .5, spin: leanOf(o.nx, o.nz) });
  state = 'fall'; st = 0; cat.setMood('dizzy', 2.2); cat.p.squash = .7; sfx.bonk(); buzz(25);
}
function toFloor(y = 0) {
  cat.root.position.y = y; state = 'floor'; st = 0; cat.setMood('dizzy', 1.6);
  cat.p.squash = .6; cat.p.crouch = .9; cat.p.gH = 1;
  if (jump.spin === undefined) jump.spin = 1;
  sfx.thud(); dust(cat.root.position, 9); buzz(30);
}
function landPose() { Object.assign(cat.p, { squash: .78, crouch: .55, arch: .3, ext: 0, stretch: 1, gH: 1, arms: -1.2, elbow: .9, pitch: .3 }); }
function land() {
  const j = jump, pl = j.onCur ? plats[cur] : plats[cur + 1]; landPose(); standY = j.end.y; squish(pl);
  pl.land?.(); pl.jolt?.(); pl._dw = null; sfx.landOn(pl.mat); dust(cat.root.position, 5); buzz(8);
  const lj = log.jumps[log.jumps.length - 1];
  if (j.onCur) { if (lj) lj.res = 'misma'; state = 'land'; st = 0; combo = 0; living(pl, j); return; }
  cur++; landed++;
  // Points from the centre outward (Mau, 15 dic 2026): Centro 5 (x2, x3... in a row), Bien 2, Orilla 1.
  let hit = j.onNext;
  // The cushion eases a near-centre landing into the middle, and it counts as Centro.
  if (pl.magnet && hit.d >= CENTRE() && hit.d < pl.magnet) { glide = { from: cat.root.position.clone(), t: 0 }; hit = { ...hit, d: 0, edge: 1 }; }
  const u = hit.d / (hit.d + hit.edge), at = glide ? new THREE.Vector3(pl.g.position.x, standY, pl.g.position.z) : new THREE.Vector3(cat.root.position.x, standY, cat.root.position.z);
  const over = cat.root.position.clone().add(new THREE.Vector3(0, 1.1, 0));
  if (lj) { lj.d = r2(hit.d); lj.res = hit.d < CENTRE() ? 'centro' : u < .5 ? 'bien' : 'orilla'; lj.edge = r2(hit.edge); }
  if (hit.d < CENTRE()) {
    combo++; centres++; maxCombo = Math.max(maxCombo, combo); const pts = (XP ? XP.pts : 5) * combo;
    if (!wonPieces.has(pl.kind) && gotNow.length < 2) { wonPieces.add(pl.kind); gotNow.push(pl.kind); store.set(PIECES, [...wonPieces]); note(nameOf(pl.kind), 'Al álbum', 'got'); }
    say(combo > 1 ? `Centro por ${combo}, ${pts} puntos` : `Centro, ${pts} puntos`);
    cat.setMood('happy', 1); sfx.perfect(combo); buzz(18); bullseye(at, combo); j.cheer = true;
    popText('+' + fmt(pts), over, 'big'); flash(combo);
    setScore(score + pts, true); if (lj) { lj.pts = pts; lj.combo = combo; }
  } else if (u < .5) {
    combo = 0; dropTag(); ring(at, .55); popText('+2', over); sfx.good(); setScore(score + 2); if (lj) lj.pts = 2;
  } else { combo = 0; dropTag(); popText('+1', over, 'small'); setScore(score + 1); if (lj) lj.pts = 1; }
  pushPlat(); yawGoal = yawOf(dirTo()); aim();
  yaw = yawGoal + Math.atan2(Math.sin(yaw - yawGoal), Math.cos(yaw - yawGoal)); // the chair and the tray pile up whole turns: take the short way round
  if (hit.edge < .16 && !pl.slide) { state = 'teeter'; st = 0; cat.setMood('wow', 1.1); j.lean = Math.sign(hit.dx * j.dir.x + hit.dz * j.dir.z) || 1; sfx.wobble(); }
  else { state = 'land'; st = 0; }
  living(pl, j);
}
// What a living piece does under the cat. The chair starts spinning again on every landing; the rest only once.
function living(pl, j) {
  if (pl.start && (!pl.started || pl.aim)) { pl.started = true; pl.launched = false; pl.start(); }
  if (pl.bounce) bounce = { t: .16, off: cat.root.position.clone().sub(pl.g.position).setY(0) };
  if (pl.slide) { slide = { v: j.dir.clone().setY(0).normalize().multiplyScalar(pl.slide * 3.2) }; cat.setMood('wow', 1.2); }
}
// Living pieces each frame: ride, glide, slide, bounce, and the ways they can end a game.
const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _e = new THREE.Euler();
function liveStep(dt, T) {
  const pace = XP ? XP.pace : 1; // Experto: everything that moves goes 30% faster
  for (let i = runs.length - 1; i >= 0; i--) if (runs[i].next(dt * pace).done) runs.splice(i, 1);
  // The vacuum stops dead while you charge on it (like the chair); the fan lifts only with the cat on it.
  for (const pl of plats) { if ('hold' in pl) pl.hold = pl === plats[cur] && state === 'charge'; if (pl.lifts) pl.riding = pl === plats[cur] && RIDE.has(state); if ('ridden' in pl) pl.ridden = pl === plats[cur] && RIDE.has(state); }
  for (const pl of plats) pl.tick?.(dt * pace);
  const pc = plats[cur], P = cat.root.position;
  // Riding a moving deck (train, yarn ball, hammock, vacuum): the cat keeps its place on it and turns with it.
  if (pc.deck && RIDE.has(state)) {
    const m = pc.deck.updateWorldMatrix(true, false) ?? pc.deck.matrixWorld, a = _e.setFromRotationMatrix(m, 'YXZ').y;
    if (pc._dw) { P.applyMatrix4(_m.copy(pc._dw).invert().premultiply(m)); if (state !== 'charge') yaw += wrapA(a - pc._da); }
    pc._dw = (pc._dw || new THREE.Matrix4()).copy(m); pc._da = a;
  } else if (pc.deck) pc._dw = null;
  if (glide) {
    glide.t += dt; const u = glide.t < .05 ? 0 : Math.min(1, (glide.t - .05) / .35), e = u * u * (3 - 2 * u);
    P.x = glide.from.x + (pc.g.position.x - glide.from.x) * e; P.z = glide.from.z + (pc.g.position.z - glide.from.z) * e;
    if (u >= 1) glide = null;
  }
  if (slide && RIDE.has(state)) {
    P.addScaledVector(slide.v, dt); slide.v.multiplyScalar(Math.exp(-dt * 3.2));
    if (state !== 'charge') Object.assign(T, { crouch: .3, pitch: -.18, arch: -.1, arms: -1.1, splay: 1.1, elbow: .2, tailA: .9, earBack: .5, pupil: 1.5 });
    const h = inside(pc, P.x, P.z);
    if (!h || h.edge < .03) { const n = slide.v.clone().normalize(); slide = null; slip({ nx: n.x, nz: n.z }, P, topAt(pc, P.x, P.z)); }
    else if (slide.v.length() < .06) { slide = null; if (h.edge < .16) { state = 'teeter'; st = 0; jump.lean = 1; cat.setMood('wow', 1.1); sfx.wobble(); } }
  }
  if (bounce && RIDE.has(state)) {
    bounce.t -= dt;
    if (bounce.t <= 0) {
      // The jelly always throws the cat onto the very centre of the next piece (Mau, 21 dic 2026).
      const nx = ctr(plats[cur + 1]), end = new THREE.Vector3(nx.x, 0, nx.z), dir = end.clone().sub(P).setY(0).normalize();
      bounce = null; chargeStop(); cat.setMood('happy', 1.2); sfx.jump(.8);
      launchTo(end, dir, { T: .85, peak: 1.7 }); return;
    }
  }
  if (!RIDE.has(state)) return;
  // Toaster and jack-in-the-box: when they pop, the cat is thrown to the next piece (off course as much as it
  // stood off the middle), the toast far, the spring high.
  if (pc.fired && !pc.launched && (pc.kind === 'tostador' || pc.kind === 'sorpresa')) {
    pc.launched = true; chargeStop(); slide = glide = bounce = null;
    const nx = ctr(plats[cur + 1]), off = P.clone().sub(ctr(pc)).setY(0), end = new THREE.Vector3(nx.x, 0, nx.z).addScaledVector(off, 1), dir = end.clone().sub(P).setY(0).normalize();
    cat.setMood('wow', 1.4); sfx.jump(1);
    launchTo(end, dir, pc.kind === 'sorpresa' ? { T: 1.15, peak: 3.4 } : { T: .95, peak: 2.2 }); return;
  }
  // The alarm clock's last hop and the pressure cooker's third puff throw the cat off to one side.
  if (pc.kick || (pc.kind === 'presion' && pc.blow && pc.puff >= 3)) {
    chargeStop(); slide = glide = bounce = null;
    Object.assign(jump, { vh: new THREE.Vector3(pc.side * 2.6, 0, (Math.random() - .5) * .6), vy: pc.kick ? 6 : 7, spin: 1 });
    state = 'fall'; st = 0; cat.setMood('dizzy', 2.4); sfx.bonk(); buzz(25); return;
  }
  // The box opened under the cat: it drops inside.
  if (pc.opened && !pc.sunk) { pc.sunk = true; chargeStop(); slide = glide = bounce = null; state = 'sink'; st = 0; jump.vy = 0; cat.setMood('wow', 1.5); sfx.fall(); return; }
  // The book slammed shut: thrown into the air.
  if (pc.closed && !pc.thrown) { pc.thrown = true; chargeStop(); jump.vh = _v.set(1.1, 0, (Math.random() - .5) * .8).clone(); jump.vy = 8; jump.spin = 1; state = 'fall'; st = 0; cat.setMood('dizzy', 2.4); sfx.bonk(); buzz(25); return; }
  // The balloons popped with the cat still on the crate.
  if (pc.state === 'pop' || pc.state === 'falling') { chargeStop(); state = 'doomed'; st = 0; cat.setMood('wow', 3); sfx.fall(); }
}

// How the game ended (same reading as the bot): the first state that leads to losing, and why.
const FAIL = new Set(['slip', 'fall', 'floor', 'sink', 'doomed']);
let logPrev = null;
function watchLog() {
  if (!log || log.end || !FAIL.has(state)) { logPrev = state; return; }
  const on = RIDE.has(logPrev), lj = log.jumps[log.jumps.length - 1];
  const why = state === 'sink' ? 'La caja se abrió' : state === 'doomed' ? 'Reventaron los globos'
    : state === 'fall' && on ? `Lo aventó: ${nameOf(plats[cur].kind)}` : state === 'slip' && on ? `Se resbaló de: ${nameOf(plats[cur].kind)}`
    : state === 'slip' ? 'Orilla, casi la libra' : state === 'fall' ? 'Chocó de lado' : lj && lj.over > 0 ? 'Se pasó' : 'No llegó';
  log.end = { why, on: on ? plats[cur].kind : lj?.to ?? null };
  if (lj && !on) lj.res = 'cayó';
  logPrev = state;
}
function saveLog() {
  if (!log || log.saved || bot || !log.jumps.length) return; log.saved = true; // the bot's games have their own report
  const { saved, ...g } = log; g.score = score; g.centres = centres; g.combo = maxCombo;
  store.set(LOG, [g, ...store.get(LOG, [])].slice(0, LOG_KEEP));
}
function step(dt) {
  st += dt;
  watchLog();
  const T = { ...REST };
  // A pose may sway the body (ctx.turn); it eases back when the pose ends.
  const turnTo = state === 'cover' ? coverCtx.turn : state === 'idle' && waiting ? waitCtx.turn : 0;
  poseTurn += ((turnTo || 0) - poseTurn) * (1 - Math.exp(-dt * 8));
  if (state === 'cover') { coverCtx.yaw = yaw; cover.tick?.(st, coverCtx, dt); Object.assign(T, cover.pose(st, coverCtx)); }
  else if (state === 'coverOut') {
    // Jugar: the cat gets up, the camera opens out to the game's view, the next pieces grow in.
    const u = Math.min(1, st / COVER_OUT);
    if (u < .2) Object.assign(T, cover.pose(st, coverCtx)); else Object.assign(T, idlePose(cat.t));
    yaw += wrapA(yawGoal - yaw) * (1 - Math.exp(-dt * 5));
    coverK = 1 - (u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
    if (u > .45) for (const pl of plats) delete pl.coverWait;
    if (u > .5) stage.classList.remove('covering');
    if (u >= 1) { state = 'idle'; st = 0; coverK = 0; coverEl.hidden = true; idleFor = 0; }
  } else if (state === 'idle') {
    Object.assign(T, idlePose(cat.t)); // breath, weight, glances (cat.js)
    // Left alone 3 to 4 minutes on a plain piece, the cat does one of its won poses until you touch.
    idleFor += dt;
    if (!waiting && idleFor > waitAt && !plats[cur].start && !plats[cur].pomAt && !slide && !glide && !bounce) startWait();
    if (waiting) { waitCtx.yaw = yaw; waiting.tick?.(idleFor, waitCtx, dt); Object.assign(T, waiting.pose(idleFor, waitCtx)); }
  } else if (state === 'charge') {
    hold = Math.min(hold + dt, MAXHOLD);
    const k = hold / MAXHOLD, e = 1 - (1 - Math.min(hold / .45, 1)) ** 2;
    Object.assign(T, { crouch: .7 * e + .12 * k, pitch: .28 * e, arch: .2 * e, arms: 1.55 * e, elbow: .25 + .35 * e, splay: .2 * e, wiggle: Math.max(0, k * 1.2 - .1), earBack: .8 * e, headPitch: -.15 * e, tailA: .02, tailBend: .03, tailWag: 0, tailTwitch: .12 * e, pupil: 1 + .45 * e, squash: 1 - .04 * k });
  } else if (state === 'air') {
    const j = jump, hit = j.onNext || j.onCur, k = hit ? Math.min(st / j.T, 1) : st / j.T;
    // A miss keeps the same arc past its end, down toward the floor.
    const pos = j.p0.clone().lerp(j.end, k); pos.y = THREE.MathUtils.lerp(j.p0.y, j.end.y, k) + j.peak * 4 * k * (1 - k);
    // The body follows the arc (16 dic 2026, Mau: «el salto está muy seco»): long and leaning back going up, round
    // at the top, reaching forward coming down; the ears and the tail trail behind the way it moves.
    const kk = Math.min(k, 1), v = 1 - 2 * kk, ap = airPose(kk);
    Object.assign(T, ap, { gH: 0, squash: 1 + .1 * Math.max(0, v) ** 1.5 + .05 * Math.max(0, -v) ** 2 - .05 * (1 - v * v), pitch: ap.pitch - .16 * v,
      earBack: .2 + .55 * Math.max(0, v) - .15 * Math.max(0, -v), tailA: ap.tailA - .35 * v, tailWag: .1, pupil: 1.25 });
    if (hit && j.deckPl) pos.addScaledVector(_v.copy(ctr(j.deckPl)).sub(j.deckFrom).setY(0), Math.min(k, 1));
    if (hit) { cat.root.position.copy(pos); if (k >= 1) land(); }
    else {
      const prevY = cat.root.position.y; let done = false;
      for (const pl of plats) {
        const top = topAt(pl, pos.x, pos.z);
        const rim = overlap(pl, pos.x, pos.z, XP ? XP.rim : .2);
        if (rim && pos.y <= top && prevY >= top - .02) { slip(rim, pos, top); if (pl.teeter) { pl.teeter(rim.nx, rim.nz); jump.tipPl = pl; } done = true; break; }
        const side = overlap(pl, pos.x, pos.z, BODY);
        if (side && pos.y < top - .02) { bonk(side, pos); done = true; break; }
      }
      if (!done) { cat.root.position.copy(pos); if (pos.y <= 0) toFloor(); }
    }
  } else if (state === 'slip') {
    const j = jump, u = Math.min(st / .75, 1), w = Math.sin(st * 16);
    Object.assign(T, { pitch: j.lean * (.25 + u * .55), crouch: .2, arch: -.15, paddle: 1, arms: -1.6 + w * 1.2, elbow: .3, splay: 1.1, tailA: .3 + w * .6, tailWag: .5, earBack: .8, headPitch: j.lean * -.3, pupil: 1.5 });
    cat.root.position.y = j.edgeY;
    if (st > .75) { state = 'fall'; st = 0; Object.assign(j, { vy: 1.2, vh: j.out.clone().multiplyScalar(1.3), spin: j.lean }); sfx.fall(); j.tipPl?.fallOff(); }
  } else if (state === 'land') {
    Object.assign(T, settlePose(st));
    // After a centre: both arms up for a moment.
    if (jump.cheer && st > .08) { const c = Math.sin(Math.min(1, (st - .08) / .5) * Math.PI); Object.assign(T, { arms: -2.7 * c, elbow: .2, splay: .5 * c, earBack: 0, headPitch: -.2 * c, tailA: .5 + .4 * c, tailWag: .3 * c }); }
    if (st > (jump.cheer ? .62 : .4)) { state = 'idle'; st = 0; jump.cheer = false; }
  } else if (state === 'teeter') {
    const L = jump.lean, f = Math.max(0, 1 - st / 1.25), w = Math.sin(st * 6.5);
    Object.assign(T, { pitch: L * (.3 * f + w * .1 * f), roll: Math.sin(st * 4) * .05 * f, arch: -.1 * f, crouch: .25 * f, paddle: f > .15 ? f : 0, tailA: .25 + w * .5 * f, tailBend: .12, tailWag: .25 * f, earBack: .35 * f, headPitch: L * -.15 * f });
    if (st > 1.25) { state = 'idle'; st = 0; }
  } else if (state === 'fall') {
    const j = jump;
    j.vy -= 20 * dt; cat.root.position.y += j.vy * dt; cat.root.position.addScaledVector(j.vh, dt);
    for (const pl of plats) {
      const o = overlap(pl, cat.root.position.x, cat.root.position.z, BODY);
      if (o && cat.root.position.y < topAt(pl, cat.root.position.x, cat.root.position.z) - .02) {
        cat.root.position.x += o.nx * o.depth; cat.root.position.z += o.nz * o.depth;
        const into = j.vh.x * o.nx + j.vh.z * o.nz; if (into < 0) { j.vh.x -= into * o.nx; j.vh.z -= into * o.nz; }
      }
    }
    cat.rig.rotation.x += (j.spin * 1.35 - cat.rig.rotation.x) * (1 - Math.exp(-dt * 6));
    Object.assign(T, { arms: -1.8 + Math.sin(st * 20) * 1.4, elbow: .4 + Math.cos(st * 20) * .4, gH: 0, hA: 1 + Math.cos(st * 22) * .6, hK: .3, arch: -.2, tailWag: .4, earBack: .6, splay: .6, pupil: 1.5 });
    keepOut();
    if (cat.root.position.y <= 0) toFloor();
  } else if (state === 'floor') {
    // Dizzy on the floor for a moment (Mau: 150 ms), then it vanishes in a puff.
    cat.rig.rotation.x += (jump.spin * 1.4 - cat.rig.rotation.x) * (1 - Math.exp(-dt * 12));
    Object.assign(T, { crouch: .7, arch: .2, roll: Math.sin(st * 5) * .15, earBack: .6, headTilt: Math.sin(st * 4) * .3, tailA: 0, tailBend: 0, arms: -.6, splay: .8, gH: 0, hA: .6, hK: .4 });
    keepOut();
    if (st > .15) { state = 'poof'; st = 0; combo = 0; cat.rig.updateMatrixWorld(true); poof(cat.rig.localToWorld(new THREE.Vector3(0, .35, 0))); sfx.poof(); }
  } else if (state === 'poof') {
    Object.assign(T, { crouch: .7, arch: .2, earBack: .6, arms: -.6, splay: .8, gH: 0, hA: .6, hK: .4 });
    cat.root.scale.setScalar(Math.max(.001, 1 - st / .14));
    // Like the original: a fall ends the game (Mau, 15 dic 2026). The card shows the points; a tap starts again from 0.
    if (st > .55) { state = 'over'; st = 0; cat.root.scale.setScalar(.001); showOver(); }
  } else if (state === 'over') {
    cat.root.scale.setScalar(.001);
  } else if (state === 'sink') {
    // Into the opened box: only the head sticks out, dizzy, then the puff.
    const floorY = plats[cur].g.position.y + .06;
    if (cat.root.position.y > floorY) { jump.vy -= 18 * dt; cat.root.position.y = Math.max(floorY, cat.root.position.y + jump.vy * dt); Object.assign(T, { arms: -2.7, splay: .6, elbow: .2, earBack: .8, gH: 0, hA: .2, pupil: 1.5 }); st = 0; }
    else { if (st < dt * 1.5) { cat.setMood('dizzy', 2); sfx.thud(); } Object.assign(T, { crouch: .2, arms: -.4, headTilt: Math.sin(st * 4) * .3, earBack: .7 }); }
    if (cat.root.position.y <= floorY && st > .8) { state = 'poof'; st = 0; combo = 0; cat.rig.updateMatrixWorld(true); poof(cat.rig.localToWorld(new THREE.Vector3(0, .35, 0))); sfx.poof(); }
  } else if (state === 'doomed') {
    // Riding the falling crate; when it hits the floor the cat is thrown off.
    const pc = plats[cur];
    cat.root.position.y = topAt(pc, cat.root.position.x, cat.root.position.z);
    Object.assign(T, { arms: -2.6, splay: .9, elbow: .2, earBack: .9, tailA: 1, pupil: 1.6, crouch: .2 });
    if (pc.state === 'down') { jump.vh = new THREE.Vector3(Math.random() - .5, 0, Math.random() - .5).normalize().multiplyScalar(.9); jump.vy = 4; jump.spin = 1; state = 'fall'; st = 0; cat.setMood('dizzy', 2.2); sfx.bonk(); buzz(25); }
  } else if (state === 'drop') {
    // Falls from the sky onto the piece, arms open (also how every game starts).
    jump.vy -= 30 * dt; cat.root.position.y += jump.vy * dt;
    Object.assign(T, airPose(.85), { gH: 0, arms: -2.4, elbow: .2, splay: .9, earBack: .5, pupil: 1.3 });
    if (cat.root.position.y <= standY) {
      cat.root.position.y = standY; state = 'land'; st = 0;
      landPose(); cat.p.squash = .7; cat.p.crouch = .6; dust(cat.root.position); sfx.landOn(plats[cur].mat); buzz(10); squish(plats[cur]); plats[cur].land?.(); plats[cur].jolt?.(); plats[cur]._dw = null;
    }
  }
  liveStep(dt, T);
  if ((state === 'idle' || state === 'land') && !plats[cur].aim) yaw += (yawGoal - yaw) * (1 - Math.exp(-dt * 7));
  lounging(dt, T);
  cat.root.rotation.y = yaw + poseTurn;
  if (state !== 'poof' && state !== 'over') cat.root.scale.setScalar(Math.min(1, cat.root.scale.x + dt * 5));
  cat.update(dt, T);
  // Never through the floor: rest the lowest point of the body on it.
  if (state === 'fall' || state === 'floor' || state === 'poof') {
    catBox.setFromObject(cat.rig);
    // Any part of the body touching the floor ends the fall, so falling backward (back or tail first)
    // vanishes as fast as falling forward instead of hanging in 'fall' (Mau, 15 dic 2026).
    if (state === 'fall') { if (catBox.min.y < 0) toFloor(cat.root.position.y - catBox.min.y); }
    else cat.root.position.y = Math.max(0, cat.root.position.y - catBox.min.y);
  }
  // Soft pieces: sink under the landing and spring back; the cat's feet ride the top.
  for (const pl of plats) if (pl.sq !== undefined) {
    pl.sq += dt; const s = pl.soft / .594 * Math.exp(-6 * pl.sq) * Math.sin(16 * pl.sq);
    if (pl.sq > 1.1) { delete pl.sq; pl.g.scale.set(1, 1, 1); } else pl.g.scale.set(1 + s * .4, 1 - s, 1 + s * .4);
  }
  // Feet on the piece's top as it is now: soft ones sink, the jelly wobbles, the crate rises.
  if (RIDE.has(state)) { const pc = plats[cur], P = cat.root.position; P.y = pc.g.position.y + topAt(pc, P.x, P.z) * pc.g.scale.y; }
  // New pieces grow in with a little overshoot. Only soft ones give, and only on landing.
  for (const pl of plats) if (pl.grow !== undefined && pl.grow < 1 && !pl.coverWait) { pl.grow = Math.min(1, pl.grow + dt * 3.5); const g = pl.grow, b = 1 + Math.sin(g * Math.PI) * .12; pl.g.scale.set(g * b, g, g * b); }
  effects(dt);
}

/* ---------- the cat tree: lying in its bed, playing with the pompom ---------- */
// Mau (16 dic 2026): «cuando lo dejes un rato, que se acueste y juegue con la bola». Five seconds still on the cat
// tree and the cat lies on its belly in the bed (the whole rig tips forward), chin over the edge toward the pompom,
// and bats at it now and then; any touch gets it up (it eases back in .2 s while you charge).
let lounge = 0, swatT = 0, swatNext = .6, swatHit = false;
const liePose = (t, swat = 0) => ({ gH: 0, hA: .15, hK: .55 + Math.sin(t * 1.3) * .05, arms: -1.75, elbow: .5, splay: .15, headPitch: -1.05 + swat * .15, headYaw: 0, headTilt: Math.sin(t * .9) * .15, tailA: .1, tailBend: .3, tailWag: .3, earBack: swat * .3, pupil: 1.6, paw: swat * .6, squash: 1 + Math.sin(t * 1.6) * .015, crouch: 0, pitch: 0, arch: 0 });
function lounging(dt, T) {
  const pc = plats[cur], want = state === 'idle' && !!pc.pomAt && idleFor > 5 && !waiting;
  if (!want && lounge === 0) return;
  lounge = want ? Math.min(1, lounge + dt / .9) : Math.max(0, lounge - dt / .2);
  const e = lounge * lounge * (3 - 2 * lounge);
  let swat = 0;
  if (want && lounge >= 1) {
    swatT += dt; const c = swatT - swatNext;
    if (c > 0 && c < .4) swat = Math.sin(c / .4 * Math.PI);
    if (c > .2 && !swatHit) { swatHit = true; pc.bat(.7 + Math.random() * .5); if (Math.random() < .4) cat.setMood('happy', .6); }
    if (c > .4) { swatNext = swatT + .4 + Math.random() * 1.1; swatHit = false; }
  }
  const L = liePose(cat.t, swat); for (const k in L) { const a = T[k] ?? REST[k]; T[k] = a + (L[k] - a) * e; }
  cat.rig.rotation.x = 1.4 * e; cat.rig.position.set(0, .12 * e, -.32 * e);
  if (pc.pomAt && lounge > 0) yaw += wrapA(Math.atan2(pc.pomAt[0], pc.pomAt[1]) - yaw) * (1 - Math.exp(-dt * 6)) * e;
}

/* ---------- the cover and the poses of a long wait (js/cover.js) ---------- */
const COVER_OUT = 1.3, wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
const coverEl = document.getElementById('cover'), zzEl = document.getElementById('zz');
const coverAt = new THREE.Vector3(), coverOff = new THREE.Vector3(2.5, 3, 7);
const poseCtx = () => ({ cat, yaw, camH: new THREE.Vector3(camOff.x, 0, camOff.z).normalize(), add: m => { world.add(m); temps.add(m); }, remove: m => env.remove(m) });
let poseTurn = 0, cover = null, coverCtx = null, idleFor = 0, waitAt = 180 + Math.random() * 60, waiting = null, waitCtx = null;
// The cover's record card shows the record of the mode you're on (Experto: red tab).
function drawCoverBest() {
  const b = XP ? bestX : best;
  document.getElementById('coverBest').innerHTML = b || XP ? `<small>${XP ? 'Experto' : 'Récord'}</small><strong>${fmt(b)}</strong><i class="l"></i><i class="r"></i>` : '';
}
// Normal / Experto above Jugar, once Experto is open.
const modeSel = document.getElementById('modeSel');
function drawMode() {
  modeSel.hidden = !xpOpen();
  for (const b of modeSel.children) b.setAttribute('aria-checked', String((b.dataset.mode === 'experto') === !!XP));
}
function setMode(m, then) {
  store.set(MODE, m);
  if (m === 'experto' && !store.get(XPSEEN, 0)) { xpSheet(then); return; }
  then?.();
}
// The first time: three lines on what changes, and «Va».
const sheetEl = document.getElementById('xpSheet'), okBtn = document.getElementById('xpOk');
function xpSheet(then) {
  sheetEl.hidden = false; okBtn.focus({ preventScroll: true });
  if (!calm.matches) sheetEl.firstElementChild.animate([{ opacity: 0, transform: 'translateY(24px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: EASE });
  okBtn.onclick = e => { e.stopPropagation(); store.set(XPSEEN, 1); sheetEl.hidden = true; then?.(); };
}
sheetEl.addEventListener('pointerdown', e => e.stopPropagation());
// Changing mode on the cover: the course is built again for that mode, same pose.
function coverMode(m) {
  if (state !== 'cover' || (m === 'experto') === !!XP) return;
  const id = Object.keys(POSES).find(k => POSES[k] === cover);
  setMode(m, () => {
    cover.stop?.(coverCtx); firstKind = cover.piece; firstDir = new THREE.Vector3(-1, 0, 0);
    restart(true); enterCover(id); drawTags();
    const cb = document.getElementById('coverBest'); if (cb.firstChild && !calm.matches) cb.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1.05)', offset: .6 }, { transform: 'none' }], { duration: 300, easing: EASE, composite: 'add' });
  });
}
modeSel.addEventListener('pointerdown', e => e.stopPropagation());
modeSel.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { e.stopPropagation(); coverMode(b.dataset.mode); } });
function enterCover(id) {
  cover = POSES[id]; coverCtx = poseCtx();
  coverCtx.camH = new THREE.Vector3(coverOff.x, 0, coverOff.z).normalize(); // the cover's own, closer camera
  placeCat(plats[0].g.position.clone()); camAt.copy(camGoal);
  yaw += .75; coverCtx.yaw = yaw; // three-quarters toward the camera, never straight at it
  coverAt.copy(cat.root.position).add(new THREE.Vector3(0, cover.piece === 'almohada' ? .45 : .3, 0));
  for (const pl of plats.slice(1)) { pl.g.scale.setScalar(.01); pl.grow = 0; pl.coverWait = true; }
  state = 'cover'; st = 0; coverK = 1; cover.start?.(coverCtx);
  drawCoverBest(); drawMode();
  coverEl.hidden = false; coverEl.classList.remove('out'); stage.classList.add('covering');
}
function play() {
  if (state !== 'cover') return;
  unlock(); sfx.jump?.(.3);
  coverEl.classList.add('out'); coverCtx.leaving = true;
  // Poses clean up what they brought (the yawn's mouth, the yarn, happy eyes); the butterfly flies off on its own.
  if (!coverCtx.bf) cover.stop?.(coverCtx);
  // Whatever the pose brought along (the butterfly) finishes on its own.
  if (cover.tick) { const c = cover, ctx = coverCtx; runs.push((function* () { let t = 0; while (ctx.bf) { const dt = yield; t += dt; c.tick(t, ctx, dt); } })()); }
  state = 'coverOut'; st = 0;
}
document.getElementById('play').addEventListener('click', e => { e.stopPropagation(); play(); });
// Álbum and Tu gato, from the cover: what you've won, and what the cat wears (it changes behind the sheet).
const albumBtn = document.getElementById('albumBtn'), catBtn = document.getElementById('catBtn');
// What you've already looked at in the album, so what you just won says «Nuevo» on the cover buttons and its card
// (impeccable critique: no moment rewarded the collector). The first time, everything won so far counts as seen.
const VIEWED = 'jump-viewed';
const realProg = () => ({ best, bestX, centres: totalCentres(), pieces: wonPieces });
const wonIds = () => [...[...wonPieces].map(k => 'piece:' + k), ...prizes().filter(z => got(z.key, z.by, realProg())).map(z => z.key)];
if (!store.get(VIEWED, null)) store.set(VIEWED, wonIds());
const viewed = new Set(store.get(VIEWED, []));
// The Lab changed the test progress: read it all again in place and start a new game (it used to reload the page).
function reread() {
  best = store.get('jump-best', 0); bestX = store.get(BESTX, 0); wonPieces = new Set(store.get(PIECES, []));
  viewed.clear(); for (const v of store.get(VIEWED, [])) viewed.add(v);
  redress(); restart(); drawTags();
}
const markViewed = id => { if (allWon() || viewed.has(id)) return; viewed.add(id); store.set(VIEWED, [...viewed]); };
function drawTags() {
  const fresh = wonIds().filter(id => !viewed.has(id)), all = allWon();
  const n = all ? INTRO.length : INTRO.filter(k => wonPieces.has(k)).length;
  const aNew = !all && fresh.some(id => id.startsWith('piece:') || id.startsWith('pose:')), cNew = !all && fresh.some(id => id.startsWith('coat:') || id.startsWith('acc:'));
  albumBtn.innerHTML = `Álbum <span class="ctag${aNew ? ' gold' : ''}">${aNew ? 'Nuevo' : `${n}/${INTRO.length}`}</span>`;
  catBtn.innerHTML = `Tu gato${cNew ? ' <span class="ctag gold">Nuevo</span>' : ''}`;
  albumBtn.parentElement.hidden = !(devOn || store.get(PLAYED, 0) || best > 0 || totalCentres() > 0);
}
drawTags();
function openSheet(mode, from) {
  if (state !== 'cover') return;
  coverEl.classList.add('browsing');
  setTimeout(() => { if (coverEl.classList.contains('browsing')) covered = true; }, 240); // once the screen has slid in over it
  import('./album.js').then(({ openAlbum }) => openAlbum({
    best: uBest(), centres: uCentres(), centresShown: totalCentres(), P: prog(), intro: INTRO, nameOf, won: allWon() ? new Set(INTRO) : wonPieces, seen: allWon() ? new Set(INTRO) : new Set(store.get(SEEN, ['caja'])), coat: coatNow(), acc: accNow(), viewed: allWon() ? { has: () => true } : viewed, markViewed,
    setCoat: id => { store.set(COAT, id); redress(); }, setAcc: o => { store.set(ACC, o); redress(); },
    onClose: () => { covered = false; drawTags(); coverEl.classList.remove('browsing'); from.focus({ preventScroll: true }); },
  }, mode));
}
for (const [b, m] of [[albumBtn, 'album'], [catBtn, 'gato']]) {
  b.addEventListener('pointerdown', e => e.stopPropagation());
  b.addEventListener('click', e => { e.stopPropagation(); openSheet(m, b); });
}
document.getElementById('play').addEventListener('pointerdown', e => e.stopPropagation());
function startWait() {
  const won = waitPoses(prog()), id = won[Math.floor(Math.random() * won.length)];
  waiting = POSES[id]; waitCtx = poseCtx(); waiting.start?.(waitCtx);
}
// Any touch ends the pose: the cat gets up into the charge; the butterfly flies off.
function endWait() {
  idleFor = 0; waitAt = 180 + Math.random() * 60;
  if (!waiting) return;
  const w = waiting, ctx = waitCtx; waiting = null; ctx.leaving = true;
  if (!ctx.bf) w.stop?.(ctx);
  if (w.tick) runs.push((function* () { let t = 0; while (ctx.bf) { const dt = yield; t += dt; w.tick(t, ctx, dt); } })());
}
// The siesta's little z's float up from the cat's head.
let zzT = 0;
function zzStep(dt) {
  const on = (state === 'cover' && cover?.zz) || (state === 'idle' && waiting?.zz);
  if (!on) { zzEl.style.opacity = 0; return; }
  zzT += dt; const z = (zzT % 1.6) / 1.6, v = cat.root.position.clone().add(new THREE.Vector3(0, 1.15, 0)).project(cam);
  zzEl.style.opacity = Math.sin(z * Math.PI);
  zzEl.style.left = (v.x * .5 + .5) * stage.clientWidth + 18 + z * 24 + 'px';
  zzEl.style.top = (-v.y * .5 + .5) * stage.clientHeight - z * 40 + 'px';
  zzEl.style.fontSize = 16 + z * 14 + 'px';
}

/* ---------- start: the cat drops in from the sky ---------- */
placeCat(plats[0].g.position.clone());
resize(); camAt.copy(camGoal);
if (coverId) enterCover(coverId);
else { cat.root.position.y = standY + 5; setTimeout(() => sfx.drop(), 0); }
const _at = new THREE.Vector3(), _off = new THREE.Vector3(), SUN_OFF = new THREE.Vector3(3, 10, 5);
// The album and «Tu gato» cover the whole game: while one is open the game keeps its state but stops drawing
// (it drew ~130 calls a frame underneath, on top of the album's own viewer).
let covered = false;
// Quality that steps down only on a phone that can't keep up (never on one that can): measured over two seconds of
// play, below ~45 fps the sun's shadow map halves (2048 to 1024), and if that is still not enough the canvas
// drops from 2x to 1.5x. Once per visit, never back up; the lab's fast bot and hidden tabs don't count.
let qLevel = 0, qN = 0, qSum = 0, qWait = 4;
function quality(gap) {
  if (qLevel >= 2 || speed > 1 || covered || document.hidden || gap > 250) { qN = qSum = 0; return; }
  if ((qWait -= gap / 1000) > 0) return; // the first seconds compile and load; give them room
  qN++; qSum += gap; if (qN < 120) return;
  const slow = qSum / qN > 22; qN = qSum = 0;
  if (!slow) return;
  qLevel++; qWait = 3;
  if (qLevel === 1) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; }
  else { renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); resize(); }
}
let last = performance.now(), speed = 1, frames = 0; // speed: the lab's bot runs several fixed steps per drawn frame
function loop(now) {
  const gap = now - last, dt = Math.max(0, Math.min(gap / 1000, .05)); last = now; // the first frame can come stamped before `last`
  if (speed > 1) for (let i = 0; i < speed; i++) { step(1 / 60); window.__game.onStep?.(1 / 60); }
  else { step(dt); window.__game.onStep?.(dt); }
  if (kick > 0) kick = Math.max(0, kick - dt * 3.2);
  frustum();
  camAt.lerp(camGoal, 1 - Math.exp(-dt * 4));
  // The cover: a close, low three-quarter view on the cat that opens out to the game's (coverK 1 to 0).
  _at.copy(camAt).lerp(coverAt, coverK); _off.copy(camOff).lerp(coverOff, coverK).setLength(camOff.length());
  cam.position.copy(_at).add(_off); cam.lookAt(_at);
  sun.position.copy(_at).add(SUN_OFF); sun.target.position.copy(_at);
  zzStep(dt);
  quality(gap);
  if (!covered && (speed === 1 || (frames = (frames + 1) % 4) === 0)) renderer.render(scene, cam); // the bot draws one frame in four
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
document.documentElement.classList.add('ready');

// For test scripts only.
// The lab's bot (js/bot.js) drives the game from here, and test scripts read it.
window.__game = { note, flash, intro: INTRO, INTRO_EVERY, nameOf, get pieceN() { return pieceN; }, press, release, restart, SPEED, MAXHOLD, set speed(v) { speed = v; }, get lab() { return lab; }, set lab(v) { lab = v; },
  // The Lab's choices: saved, and used from the next game on. bot(on): while the bot plays, taps do nothing.
  get labSet() { return labSet(); }, set labSet(v) { store.set(LAB_SET, v); if (devOn) { const was = allWon(); lab = { ...v }; if (was !== allWon()) redress(); } },
  // To the cover from anywhere (the Lab).
  home() { const won = wonPoses(prog()), id = won[Math.floor(Math.random() * won.length)]; firstKind = POSES[id].piece; firstDir = new THREE.Vector3(-1, 0, 0); restart(true); enterCover(id); },
  bot(on) { bot = on; devBar(); }, get muted() { return isMuted(); }, set muted(v) { setMuted(v); }, mute() { setMuted(true); },
  off: () => devOff(), get best() { return best; },
  // The Lab: any cover pose now (as when the game opens), or the long-wait pose now.
  cover(id) { firstKind = POSES[id].piece; firstDir = new THREE.Vector3(-1, 0, 0); restart(); enterCover(id); },
  waitNow(id) { if (state !== 'idle') return; endWait(); waiting = POSES[id] || POSES[(k => k[Math.floor(Math.random() * k.length)])(wonPoses({ all: true }))]; waitCtx = poseCtx(); waiting.start?.(waitCtx); },
  get glide() { return glide; }, get bounce() { return bounce; }, get slide() { return slide; },
  mem: () => ({ ...renderer.info.memory, programs: renderer.info.programs?.length, quality: qLevel, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }), get covered() { return covered; }, setMode(m) { store.set(MODE, m); restart(); }, get mode() { return XP ? 'experto' : 'normal'; }, get bestX() { return bestX; }, get state() { return state; }, get seed() { return seed; }, get testing() { return TESTING; }, testProgress(how) { testProgress(how); reread(); }, prog: k => store.get(k, null), setProg(k, v) { store.set(k, v); reread(); }, get log() { return log; }, get kinds() { return kinds; }, playSeed(n) { replay = n >>> 0; restart(); }, get yaw() { return yaw; }, get jump() { return jump; }, get st() { return st; }, get hold() { return hold; }, get score() { return score; }, get cat() { return cat; }, get plats() { return plats; }, get cur() { return cur; }, get idleFor() { return idleFor; }, get lounge() { return lounge; }, setScore };

// Test mode stays on between visits, with the Lab window as it was left.
devBar();
if (devOn) { lab = labSet(); restart(); loadLab().then(l => l.restore()); }

// Loading (Mau, 15 dic 2026: «un cargando, una barra con el estilo del juego… como la de peel, sencilla, para que no
// salga el 0»): the bar creeps forward by itself while the page loads; once the font is in and the first frames are
// drawn (or after a moment) it fills up and fades, and the cover is already there underneath.
{
  const loader = document.getElementById('loader'), bar = loader.querySelector('i');
  const frames = new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  Promise.race([Promise.all([document.fonts.load('800 20px "Baloo 2"'), frames]), new Promise(r => setTimeout(r, 2500))]).catch(() => {}).then(async () => {
    const from = getComputedStyle(bar).width; bar.style.animation = 'none';
    await bar.animate({ width: [from, '100%'] }, { duration: 240, easing: 'ease-out', fill: 'forwards' }).finished;
    await loader.animate({ opacity: [1, 0] }, { duration: 200, delay: 80, fill: 'forwards' }).finished;
    loader.remove();
    warm();
  });
}
// Warm-up (16 dic 2026, Mau: «un ligero bajón de fps cuando sale algo nuevo»): the first time a kind of piece is
// drawn, the phone compiles its shaders and uploads its textures in that frame. Here, one kind every little while
// (on the cover, or between jumps), each piece is built off to the side, compiled with the scene's lights and its
// textures sent up, then dropped. Its materials are not freed, so their programs stay ready for the real one.
function warm() {
  const todo = [...new Set([...INTRO, ...Object.keys(PROPS), ...Object.keys(LIVE)])], tmp = new THREE.Group();
  const next = () => {
    if (!todo.length) return;
    if (state === 'air' || state === 'charge' || bot) { setTimeout(next, 250); return; }
    const kind = todo.shift();
    try {
      const p = make({ kind, seed: 1, pos: new THREE.Vector3(0, -50, 0) }); tmp.add(p.g); scene.add(tmp);
      renderer.compile(tmp, cam, scene);
      p.g.traverse(o => { const m = o.material; if (m?.map) renderer.initTexture(m.map); });
      scene.remove(tmp); tmp.remove(p.g); free(p.g); // its painted sheet goes too (shared pictures stay)
    } catch {}
    setTimeout(next, 90);
  };
  setTimeout(next, 400);
}

// Android's back button must not leave the game (Mau, 21 dic 2026): keep one extra history entry and, when back
// is pressed, put it back. Back closes the Álbum or Tu gato (or its detail) if one is open; otherwise nothing.
// Chrome skips entries the player never touched, so the trap only holds once they tap, which is right away.
history.pushState({ pounce: 1 }, '');
addEventListener('popstate', () => {
  history.pushState({ pounce: 1 }, '');
  const s = [...document.querySelectorAll('.screen')].find(x => !x.hidden);
  if (s) s.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
});
