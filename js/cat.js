// The cat: a small procedural rig posed every frame from a few numbers.
// Faces +z. Origin on the floor, between the paws.
import * as THREE from 'three';
import { look, M, flat, part, setGeo, canvasTex } from './look.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Z = V(0, 0, 1);
const lerp = (a, b, t) => a + (b - a) * t;

// Coats. Sheen is the soft light that velvet catches on its edges.
const LILA = { fur: 0x9f9fe0, stripe: null, cream: 0xffffff, sock: 0xffffff, pink: 0xe9b48c, inner: 0xf7e4ec, sheen: 0xd9d6ff, ink: 0x2a2150, whisk: 0x3b3360, iris: 0xf2b230, blush: null, tip: 0xffffff, line: 0x2a2150, mouth: 0x7a5a78, marks: true, shin: 0xf2c9d3 };
export const COATS = {
  naranja: { line: 0x2b1a12, mouth: 0x2b1a12, fur: 0xf6a13c, stripe: '#e47a23', cream: 0xfff0d6, sock: 0xffffff, pink: 0xf59a9a, inner: 0xf7a8a0, sheen: 0xffd8a0, ink: 0x2b1a12, whisk: 0x2b1a12, iris: 0x2f8a5f, blush: 0xff8d7a, tip: 0xe47a23 },
  // Lilac with white marks: blaze, muzzle, chest stripe, pink shins, white socks and tail tip.
  lila: LILA,
  negro: { fur: 0x25273d, stripe: null, cream: 0x2e3049, sock: 0x25273d, pink: 0x5e3a42, inner: 0x9a6670, sheen: 0x7d93bd, ink: 0x0c0c12, whisk: 0xc8ccd6, iris: 0xf2b230, blush: null, tip: 0x25273d, line: 0xc8ccd6, mouth: 0x4a4e5e },
  // Won with the record (Mau, 15 dic 2026, all approved in dev/look-gato.html): the Lila template, other furs.
  atigrado: { ...LILA, fur: 0xf6a13c, stripe: '#e07a22', sheen: 0xffd8a0, ink: 0x3a2316, line: 0x3a2316, mouth: 0x8a5040, whisk: 0x4a3020, iris: 0x46a86e, shin: 0xf8cbb2, pink: 0xe9a08a, inner: 0xf9dccf },
  gris: { ...LILA, fur: 0xbabdc4, sheen: 0xf4f4f8, ink: 0x2a2e45, line: 0x2a2e45, mouth: 0x6a6280, whisk: 0x3a3e55, iris: 0x5fb3e6, shin: 0xe9cdd6 },
  menta: { ...LILA, fur: 0x96d8bf, sheen: 0xe0fff2, ink: 0x1f3b3a, line: 0x1f3b3a, mouth: 0x4f7a70, whisk: 0x2a4a46, iris: 0xf2b230, shin: 0xf2d3d3 },
  rosa: { ...LILA, fur: 0xf7a7b8, sheen: 0xffe6ea, ink: 0x4a2140, line: 0x4a2140, mouth: 0x8a4a6a, whisk: 0x5a3050, iris: 0x8a6ae0, shin: 0xfbd9e4, inner: 0xfde8ef },
  cafe: { ...LILA, fur: 0xa67a55, stripe: '#6a4529', sheen: 0xe8cdb0, ink: 0x2b1a12, line: 0x2b1a12, mouth: 0x6a4030, whisk: 0x3a2618, iris: 0xa6d24a, shin: 0xe9c4b0, pink: 0xd98f7c },
  esmoquin: { ...LILA, fur: 0x2c2f48, sheen: 0x8fa2d0, ink: 0x0c0c16, line: 0x0c0c16, mouth: 0x9a8090, whisk: 0xe8eaf2, iris: 0xf2c94e, shin: 0xe8c4cf, inner: 0xd9a8b8 },
  noche: { ...LILA, fur: 0x3d4c94, stripe: '#f2c14e', sheen: 0x9fb4ff, ink: 0x141a3a, line: 0x141a3a, mouth: 0x8a86b0, whisk: 0xf2e3b0, iris: 0xf2c14e, shin: 0xd9d0f2, inner: 0xcfc6f2 },
  // Harder coats with more than one colour (16 dic 2026, Mau: «más colores y más difíciles… más de dos colores o
  // atigrados… sorpréndeme»). `paint` draws the body and head textures (see PAINT below); `ears` (left, right),
  // `limb` (arms and thighs) and `tailC` colour the parts the textures don't reach.
  tigre: { ...LILA, fur: 0xf28c2c, paint: 'tigre', cream: 0xfff3e0, sheen: 0xffd29a, ink: 0x2b160c, line: 0x2b160c, mouth: 0x7a4030, whisk: 0x2b160c, iris: 0x9ad04a, shin: 0xf7c9a6, pink: 0xd9826e, inner: 0xf9d6c8, tailC: 0xe07a1e, tip: 0x2b1a14 },
  vaquita: { ...LILA, fur: 0xf7f6f2, paint: 'vaquita', sheen: 0xffffff, ink: 0x22202c, line: 0x22202c, mouth: 0x6a5a68, whisk: 0x22202c, iris: 0x8a5a2a, shin: 0xf6c9d2, pink: 0xf3a0b0, ears: [0x24222e, 0xf7f6f2], tailC: 0x24222e, tip: 0xf7f6f2, limb: 0xf7f6f2 },
  calico: { ...LILA, fur: 0xfaf5ec, paint: 'calico', sheen: 0xffffff, ink: 0x2e2230, line: 0x2e2230, mouth: 0x7a5a62, whisk: 0x2e2230, iris: 0x4fae7a, shin: 0xf6d0c8, pink: 0xeea08e, ears: [0xef9435, 0x3a3240], tailC: 0xef9435, tip: 0x3a3240 },
  puntas: { ...LILA, fur: 0xf2e4cc, paint: 'puntas', cream: 0xfaf2e4, sock: 0x4a3226, sheen: 0xfff4e0, ink: 0x2a1a14, line: 0x2a1a14, mouth: 0x4a3226, whisk: 0x2a1a14, iris: 0x4aa8f2, shin: 0x6a4a38, pink: 0x6a4a40, inner: 0xd9b8a8, ears: [0x4a3226, 0x4a3226], fore: 0x4a3226, tailC: 0x4a3226, tip: 0x3a261c },
  carey: { ...LILA, fur: 0x2e2426, paint: 'carey', cream: 0xe39a52, sock: 0x2e2426, sheen: 0xc9946a, ink: 0x120c0c, line: 0x120c0c, mouth: 0x6a4a3a, whisk: 0xe8d6c0, iris: 0xf2b230, shin: 0x5a3a2c, pink: 0x7a5048, inner: 0xc99480, ears: [0xd9822b, 0x2e2426], tailC: 0x5a3424, tip: 0xd9822b },
  nevado: { ...LILA, fur: 0xe4e6ee, paint: 'nevado', sheen: 0xffffff, ink: 0x262a3a, line: 0x262a3a, mouth: 0x5a5a70, whisk: 0x262a3a, iris: 0x7fd6c8, shin: 0xeed6de, tailC: 0xc8ccd8, tip: 0x3a3e52 },
  atardecer: { ...LILA, fur: 0xf6a06a, paint: 'atardecer', cream: 0xfff0d8, sheen: 0xffe0c0, ink: 0x3a1c40, line: 0x3a1c40, mouth: 0x8a4a6a, whisk: 0x3a1c40, iris: 0xf2d04e, shin: 0xffc8a8, pink: 0xe9808a, inner: 0xffd8d0, ears: [0x7a5ad0, 0x7a5ad0], limb: 0xf08a7a, tailC: 0x7a5ad0, tip: 0xffd06a },
  galaxia: { ...LILA, fur: 0x262c6a, paint: 'galaxia', cream: 0xd8d4ff, sock: 0xd8d4ff, sheen: 0x9aa8ff, ink: 0x0c0e28, line: 0x0c0e28, mouth: 0x8a86c0, whisk: 0xfff2c0, iris: 0xf2c14e, shin: 0x6a5ac0, pink: 0xd06ac8, inner: 0xd06ac8, tailC: 0x323a86, tip: 0xffd24a },
  arcoiris: { ...LILA, fur: 0xfaf6ff, paint: 'arcoiris', sheen: 0xffffff, ink: 0x2a2150, line: 0x2a2150, mouth: 0x7a5a78, whisk: 0x2a2150, iris: 0xe85a9a, shin: 0xffd0e0, ears: [0xff8a8a, 0x8ab8ff], limb: 0xfaf6ff, tailC: 0xb08aff, tip: 0xffd24a },
  // Experto only (17 dic 2026). Brasa: charcoal with glowing orange stripes, the Lila's white marks, gold eyes and a
  // warm sheen on the edges. Eclipse: night blue nearly black, dark marks, a gold ring round each eye (eyeRing) and a
  // gold tail tip.
  brasa: { ...LILA, fur: 0x2a2226, paint: 'brasa', sheen: 0xff8a4a, ink: 0x120c0e, line: 0x120c0e, mouth: 0xa0706a, whisk: 0xf2d8c0, iris: 0xf2b230, shin: 0x6a4a4a, pink: 0xc0706a, inner: 0xd98a6a, tip: 0xffffff },
  eclipse: { ...LILA, fur: 0x15172e, cream: 0x262a52, sock: 0x262a52, shin: 0x262a52, sheen: 0x7a84d8, ink: 0x05060f, line: 0x05060f, mouth: 0x8a86c0, whisk: 0xf2e3b0, iris: 0xf2c14e, pink: 0x6a5a9a, inner: 0x4a4a8a, eyeRing: 0xf2c14e, tip: 0xf2c14e },
  dorado: { ...LILA, fur: 0xf2c24a, paint: 'dorado', cream: 0xfff6d6, sheen: 0xfff6c0, ink: 0x3a2608, line: 0x3a2608, mouth: 0x8a5a20, whisk: 0x5a3a10, iris: 0x2ec4b0, shin: 0xffe6a0, pink: 0xe99a6a, inner: 0xffe2b0, tailC: 0xe0a428, tip: 0xfff6d6 },
};
let C = COATS.naranja;

// Rest pose and every number the controller can push.
export const REST = {
  crouch: 0, ext: 0, pitch: 0, roll: 0, wiggle: 0, stretch: 1, squash: 1, arch: 0,
  gH: 1, footH: 0, hA: 0, hK: 0, splay: 0, paddle: 0, paw: 0,
  earBack: 0, headYaw: 0, headPitch: 0, headTilt: 0,
  arms: 0, elbow: .25, tailA: .5, tailBend: .2, tailWag: .04, tailHz: 2.2, tailTwitch: 0, pupil: 1, eyeOpen: 1,
};

// Standing alive (16 dic 2026, Mau: «está parado todo tieso»): breath in the chest, the weight going slowly from
// one leg to the other, glances to the sides that stop and hold (not a metronome), loose arms, a slow tail.
// The feet stay planted (the legs solve to the floor), so the shift reads as weight, not as a wobble.
const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const ease = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
function glance(t, seed) {
  const L = 2.9, i = Math.floor(t / L), u = ease((t - i * L) / .7), at = j => hash(j + seed);
  const y = j => (at(j) * 2 - 1) * .38, pi = j => (at(j + 57) * 2 - 1) * .07;
  return { yaw: y(i - 1) + (y(i) - y(i - 1)) * u, pitch: pi(i - 1) + (pi(i) - pi(i - 1)) * u, move: Math.sin(Math.PI * Math.min(1, (t - i * L) / .7)) };
}
export function idlePose(t, seed = 0) {
  const br = Math.sin(t * 2.4), sh = Math.sin(t * .42 + seed), g = glance(t, seed);
  return {
    crouch: .04 + .025 * (1 - Math.abs(sh)), roll: .035 * sh, pitch: .02 + .012 * br, arch: .06 + .035 * br,
    arms: .14 + .03 * br, elbow: .32, splay: .03 + .015 * br,
    headYaw: g.yaw, headPitch: -.05 + g.pitch, headTilt: -g.yaw * .18 + .04 * Math.sin(t * .7 + seed) + .05 * g.move * Math.sign(g.yaw || 1),
    tailA: .42, tailBend: .26 + .06 * Math.sin(t * .6), tailWag: .2, tailHz: 1.1, earBack: .08 * g.move,
  };
}
// After a landing: a damped spring (squash, knees, arms going on a bit past and back) instead of snapping back.
export function settlePose(st, k = 1) {
  const d = Math.exp(-st * 7.5), w = Math.cos(st * 19);
  return { squash: 1 - .2 * k * d * w, crouch: .5 * k * d * Math.max(0, w) + .04, arch: .25 * k * d, pitch: .22 * k * d, arms: -1.1 * k * d * w + .1, elbow: .3 + .5 * k * d, earBack: .3 * k * d, tailA: .45 - .35 * k * d * w };
}

const hex = n => '#' + n.toString(16).padStart(6, '0');
// Painted coats. Body texture: v runs along the spine, u around it with the back at u = .25 and the belly at .75.
// Head texture: the forehead at u = .25, the top at v = 0, the muzzle around v = .6. Same seed every time, so the
// cat looks the same in the game, the album and the thumbnails.
const rng = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
// A blob that wraps around (drawn at u and u ± 1) so patches don't cut at the seam.
function blob(c, w, x, y, rx, ry, a = 0) { for (const d of [-w, 0, w]) { c.beginPath(); c.ellipse(x + d, y, rx, ry, a, 0, Math.PI * 2); c.fill(); } }
const back = (r, spread) => (.25 + (r() - .5) * spread);
const PAINT = {
  tigre: {
    body(c, w, h) { c.fillStyle = '#2b1a14'; c.filter = 'blur(1.5px)';
      for (let v = .14; v < .9; v += .075) { const half = w * (.2 - Math.abs(v - .5) * .12);
        c.beginPath(); c.moveTo(w * .25 - half, v * h); c.quadraticCurveTo(w * .25, v * h - h * .05, w * .25 + half, v * h); c.quadraticCurveTo(w * .25, v * h + h * .035, w * .25 - half, v * h); c.fill(); }
      c.fillStyle = '#ffe9cc'; blob(c, w, w * .75, h * .5, w * .12, h * .4); },
    head(c, w, h) { c.fillStyle = '#2b1a14'; c.filter = 'blur(1.2px)';
      for (const du of [-.05, -.017, .017, .05]) blob(c, w, w * (.25 + du), h * .2, w * .011, h * .1);
      for (const s of [-1, 1]) for (const dv of [0, .08, .16]) blob(c, w, w * (.25 + s * .16), h * (.4 + dv), w * .05, h * .016, s * .35); },
  },
  vaquita: {
    body(c, w, h) { const r = rng(7); c.fillStyle = '#24222e'; c.filter = 'blur(.8px)';
      for (let i = 0; i < 6; i++) blob(c, w, w * back(r, .7), h * (.15 + r() * .7), w * (.05 + r() * .05), h * (.07 + r() * .08), r() * 3); },
    head(c, w, h) { c.fillStyle = '#24222e'; c.filter = 'blur(.8px)'; blob(c, w, w * .17, h * .28, w * .07, h * .16, .4); blob(c, w, w * .4, h * .12, w * .05, h * .08); },
  },
  calico: {
    body(c, w, h) { const r = rng(11); c.filter = 'blur(1px)';
      for (let i = 0; i < 9; i++) { c.fillStyle = i % 3 === 2 ? '#3a3240' : '#ef9435'; blob(c, w, w * back(r, .55), h * (.12 + r() * .76), w * (.04 + r() * .05), h * (.06 + r() * .09), r() * 3); } },
    head(c, w, h) { c.filter = 'blur(1px)'; c.fillStyle = '#ef9435'; blob(c, w, w * .13, h * .2, w * .09, h * .2, .3); c.fillStyle = '#3a3240'; blob(c, w, w * .38, h * .14, w * .07, h * .12, -.3); },
  },
  puntas: {
    body(c, w, h) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(106,74,56,.35)'); g.addColorStop(.5, 'rgba(106,74,56,0)'); g.addColorStop(1, 'rgba(106,74,56,.35)');
      c.fillStyle = g; c.fillRect(0, 0, w, h); },
    head(c, w, h) { const g = c.createRadialGradient(w * .25, h * .62, 2, w * .25, h * .62, h * .42); g.addColorStop(0, '#4a3226'); g.addColorStop(.45, 'rgba(74,50,38,.85)'); g.addColorStop(1, 'rgba(74,50,38,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h); },
  },
  carey: {
    body(c, w, h) { const r = rng(23); c.filter = 'blur(1.4px)';
      for (let i = 0; i < 40; i++) { c.fillStyle = ['#d9822b', '#7a4426', '#e8a050'][i % 3]; blob(c, w, w * r(), h * (.08 + r() * .84), w * (.015 + r() * .03), h * (.02 + r() * .05), r() * 3); } },
    head(c, w, h) { const r = rng(5); c.filter = 'blur(1.2px)';
      c.fillStyle = '#d9822b'; blob(c, w, w * .17, h * .3, w * .08, h * .3, .2);
      for (let i = 0; i < 14; i++) { c.fillStyle = ['#d9822b', '#7a4426'][i % 2]; blob(c, w, w * r(), h * r() * .9, w * .02, h * .04, r() * 3); } },
  },
  nevado: {
    body(c, w, h) { const r = rng(31);
      for (let i = 0; i < 26; i++) { const x = w * r(), y = h * (.1 + r() * .8), rx = w * (.012 + r() * .012), ry = h * (.025 + r() * .02);
        c.filter = 'none'; c.fillStyle = '#c4c8d6'; blob(c, w, x, y, rx, ry);
        c.strokeStyle = '#3a3e52'; c.lineWidth = 3.5; c.setLineDash([rx * 1.3, rx * .7]);
        for (const d of [-w, 0, w]) { c.beginPath(); c.ellipse(x + d, y, rx, ry, 0, 0, Math.PI * 2); c.stroke(); } } c.setLineDash([]); },
    head(c, w, h) { const r = rng(3); c.lineWidth = 3; c.strokeStyle = '#3a3e52';
      for (let i = 0; i < 12; i++) { const x = w * (.25 + (r() - .5) * .42), y = h * (.04 + r() * .42), rx = w * (.012 + r() * .008), ry = h * (.024 + r() * .016);
        c.fillStyle = '#c4c8d6'; blob(c, w, x, y, rx, ry); c.setLineDash([rx * 1.2, rx * .6]); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.stroke(); }
      c.setLineDash([]); c.fillStyle = '#3a3e52'; for (let i = 0; i < 10; i++) blob(c, w, w * (.25 + (r() - .5) * .3), h * (.03 + r() * .2), 2.4, 2.4); },
  },
  atardecer: {
    // A sky from the back down: violet, pink, orange to a warm gold belly, with a low sun.
    body(c, w, h) { const g = c.createLinearGradient(w * .25, 0, w * .75, 0); g.addColorStop(0, '#7a5ad0'); g.addColorStop(.3, '#e86a9a'); g.addColorStop(.6, '#ff9a5a'); g.addColorStop(1, '#ffd06a');
      c.fillStyle = g; c.fillRect(w * .25, 0, w * .5, h);
      const g2 = c.createLinearGradient(w * .25, 0, -w * .25, 0); g2.addColorStop(0, '#7a5ad0'); g2.addColorStop(.3, '#e86a9a'); g2.addColorStop(.6, '#ff9a5a'); g2.addColorStop(1, '#ffd06a');
      c.fillStyle = g2; c.fillRect(0, 0, w * .25, h); c.save(); c.translate(w, 0); c.fillRect(-w * .25, 0, w * .25, h); c.restore();
      c.fillStyle = 'rgba(255,240,200,.9)'; blob(c, w, w * .45, h * .55, w * .03, h * .07); },
    head(c, w, h) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7a5ad0'); g.addColorStop(.35, '#e86a9a'); g.addColorStop(.7, '#ff9a5a'); g.addColorStop(1, '#ffd06a');
      c.fillStyle = g; c.fillRect(0, 0, w, h); },
  },
  galaxia: {
    body(c, w, h) { const r = rng(42); c.filter = 'blur(10px)';
      for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? 'rgba(208,106,200,.6)' : 'rgba(79,208,214,.45)'; blob(c, w, w * r(), h * (.1 + r() * .8), w * (.05 + r() * .06), h * (.08 + r() * .1), r() * 3); }
      c.filter = 'none'; stars(c, w, h, r, 90); },
    head(c, w, h) { const r = rng(9); c.filter = 'blur(8px)'; c.fillStyle = 'rgba(208,106,200,.55)'; blob(c, w, w * .15, h * .25, w * .08, h * .2);
      c.filter = 'none'; stars(c, w, h * .55, r, 30); },
  },
  arcoiris: {
    body(c, w, h) { const cols = ['#ff7a7a', '#ffa64d', '#ffd84d', '#6ad08a', '#5ab0ff', '#b08aff']; c.filter = 'blur(1px)';
      cols.forEach((col, i) => { const v = .14 + i * .14, half = w * (.21 - Math.abs(v - .5) * .1); c.fillStyle = col;
        c.beginPath(); c.ellipse(w * .25, v * h, half, h * .05, 0, 0, Math.PI * 2); c.fill(); }); },
    // A rainbow arching over the eyes, from cheek to cheek.
    head(c, w, h) { const cols = ['#ff7a7a', '#ffa64d', '#ffd84d', '#6ad08a', '#5ab0ff', '#b08aff']; c.lineWidth = h * .035; c.lineCap = 'round';
      cols.forEach((col, i) => { c.strokeStyle = col; c.beginPath(); c.ellipse(w * .25, h * .5, w * (.19 - i * .018), h * (.42 - i * .04), 0, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }); },
  },
  brasa: {
    // Embers: each stripe is an orange glow with a hot yellow core.
    body(c, w, h) { const rows = []; for (let v = .16; v < .88; v += .09) rows.push(v);
      for (const [col, blur, k] of [['#ff4a12', 7, 1.25], ['#ff8a2a', 2, .9], ['#ffd06a', 1, .4]]) { c.fillStyle = col; c.filter = `blur(${blur}px)`;
        for (const v of rows) { const half = w * (.19 - Math.abs(v - .5) * .12) * (k > 1 ? 1.05 : 1);
          c.beginPath(); c.moveTo(w * .25 - half, v * h); c.quadraticCurveTo(w * .25, v * h - h * .045 * k, w * .25 + half, v * h); c.quadraticCurveTo(w * .25, v * h + h * .03 * k, w * .25 - half, v * h); c.fill(); } } },
    head(c, w, h) {
      for (const [col, blur, k] of [['#ff4a12', 5, 1.4], ['#ff8a2a', 1.5, 1], ['#ffd06a', .8, .45]]) { c.fillStyle = col; c.filter = `blur(${blur}px)`;
        for (const du of [-.04, 0, .04]) blob(c, w, w * (.25 + du), h * .2, w * .011 * k, h * .08 * k);
        for (const s of [-1, 1]) for (const dv of [0, .09]) blob(c, w, w * (.25 + s * .16), h * (.42 + dv), w * .045 * k, h * .014 * k, s * .35); } },
  },
  dorado: {
    body(c, w, h) { const r = rng(77); c.fillStyle = '#d99a1e'; c.filter = 'blur(2px)';
      for (const v of [.3, .42, .54, .66]) blob(c, w, w * .25, v * h, w * (.15 - Math.abs(v - .48) * .1), h * .022);
      c.filter = 'none'; c.fillStyle = '#fffbe6'; for (let i = 0; i < 40; i++) blob(c, w, w * r(), h * r(), 1.6, 1.6); },
    head(c, w, h) { const r = rng(13); c.fillStyle = '#c98a10'; c.filter = 'blur(1.2px)'; for (const du of [-.045, 0, .045]) blob(c, w, w * (.25 + du), h * .19, w * .012, h * .09);
      c.filter = 'none'; for (let i = 0; i < 7; i++) { c.fillStyle = '#fffbe6'; const x = w * (.25 + (r() - .5) * .4), y = h * (.05 + r() * .4), k = 4 + r() * 4;
        c.beginPath(); c.moveTo(x, y - k); c.lineTo(x + k * .25, y - k * .25); c.lineTo(x + k, y); c.lineTo(x + k * .25, y + k * .25); c.lineTo(x, y + k); c.lineTo(x - k * .25, y + k * .25); c.lineTo(x - k, y); c.lineTo(x - k * .25, y - k * .25); c.fill(); } },
  },
};
// White dots and a few gold four-point stars.
function stars(c, w, h, r, n) {
  for (let i = 0; i < n; i++) { const x = w * r(), y = h * r(), big = i % 12 === 0;
    c.fillStyle = big ? '#ffd24a' : 'rgba(255,255,255,' + (.5 + r() * .5) + ')';
    if (!big) { blob(c, w, x, y, 1 + r() * 1.4, 1 + r() * 1.4); continue; }
    const k = 5 + r() * 3; c.beginPath(); c.moveTo(x, y - k); c.lineTo(x + k * .3, y - k * .3); c.lineTo(x + k, y); c.lineTo(x + k * .3, y + k * .3); c.lineTo(x, y + k); c.lineTo(x - k * .3, y + k * .3); c.lineTo(x - k, y); c.lineTo(x - k * .3, y - k * .3); c.fill(); }
}
const painted = where => canvasTex(512, 256, (c, w, h) => { c.fillStyle = hex(C.fur); c.fillRect(0, 0, w, h); PAINT[C.paint][where](c, w, h); });
function furTex() {
  if (C.paint) return painted('body');
  if (!C.stripe) return null;
  return canvasTex(512, 256, (c, w, h) => {
    c.fillStyle = hex(C.fur); c.fillRect(0, 0, w, h);
    c.fillStyle = C.stripe; c.filter = 'blur(2px)';
    // Sphere is turned so latitude runs along the spine: stripes are rows, centered on the back (u = .25).
    for (const v of [.36, .5, .64]) {
      const y = v * h, half = w * (.13 - Math.abs(v - .5) * .08);
      c.beginPath(); c.ellipse(w * .25, y, half, h * .028, 0, 0, Math.PI * 2); c.fill();
    }
  });
}
function headTex() {
  if (C.paint) return painted('head');
  if (!C.stripe) return null;
  return canvasTex(512, 256, (c, w, h) => {
    c.fillStyle = hex(C.fur); c.fillRect(0, 0, w, h);
    c.fillStyle = C.stripe; c.filter = 'blur(1.5px)';
    for (const du of [-.045, 0, .045]) { c.beginPath(); c.ellipse(w * (.25 + du), h * .2, w * .011, h * .07, 0, 0, Math.PI * 2); c.fill(); }
  });
}
// Rounded, flattened cone for ears.
function earGeo(s = 1, tall = 1) {
  const pts = [[0, 0], [.105, 0], [.1, .05], [.075, .12], [.04, .18], [.012, .205], [0, .21]].map(([x, y]) => new THREE.Vector2(x * s, y * s * tall));
  const g = new THREE.LatheGeometry(pts, 20); g.scale(1, 1, .62); return g;
}
// Amber cat eye drawn flat: dark rim, warm iris that glows toward the edge.
function irisTex(col) {
  const c3 = new THREE.Color(col), mid = '#' + c3.getHexString(), deep = '#' + c3.clone().multiplyScalar(.45).getHexString(), edge = '#' + c3.clone().lerp(new THREE.Color(0xfff2b0), .45).getHexString();
  return canvasTex(128, 128, (c) => {
    c.fillStyle = '#100c0a'; c.beginPath(); c.arc(64, 64, 64, 0, 7); c.fill();
    const g = c.createRadialGradient(64, 64, 10, 64, 64, 57); g.addColorStop(0, deep); g.addColorStop(.55, mid); g.addColorStop(1, edge);
    c.fillStyle = g; c.beginPath(); c.arc(64, 64, 57, 0, 7); c.fill();
  });
}
const tube = (pts, r, seg = 16) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 6);

// Cloth scarf: a thick band around the neck, wider at the bottom, with soft folds
// and a front that droops lower, like a bandana tied at the back.
function scarfGeo() {
  const prof = [[.14, .03], [.18, .055], [.225, .02], [.245, -.05], [.232, -.105], [.19, -.12], [.15, -.07], [.14, .03]].reverse().map(([x, y]) => new THREE.Vector2(x, y)); // outer side goes up: normals face out
  const g = new THREE.LatheGeometry(prof, 72), pos = g.attributes.position, v = V(), W = [];
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const r = Math.hypot(v.x, v.z), a = Math.atan2(v.x, v.z), front = Math.max(0, Math.cos(a)), low = Math.min(1, Math.max(0, -v.y / .14));
    const fold = Math.sin(a * 7 + v.y * 18) * .012 + Math.sin(a * 13 + 1.3) * .006;
    const rr = r + fold * (.4 + low) + front * front * low * .03;
    v.x *= rr / r; v.z *= rr / r; v.y -= Math.sin(a * 5) * .008 * low;
    pos.setXYZ(i, v.x, v.y, v.z); W.push(front ** 3 * low, a, low);
  }
  // Keep the rest shape and per-vertex weights: the front droop is animated (see Cat.apply).
  g.userData = { base: Float32Array.from(pos.array), W };
  return g;
}

export class Cat {
  constructor() {
    C = COATS[look.fur] || COATS.naranja;
    this.p = { ...REST };
    this.t = 0; this.tailPh = 0; this.blinkAt = 2; this.mood = 'n'; this.moodT = 0;
    const furM = (o = {}) => M(o.color ?? C.fur, { surface: 'fur', sheenColor: C.sheen, ...o });
    this.furM = furM;
    const root = this.root = new THREE.Group();
    const rig = this.rig = new THREE.Group(); root.add(rig);
    const body = this.body = new THREE.Group(); rig.add(body);

    this.buildBody(furM);

    // Head: big and wide.
    const neck = this.neck = new THREE.Group(); neck.position.set(0, .4, 0); this.chest.add(neck);
    const head = this.head = new THREE.Group(); head.position.set(0, .26, .02); head.scale.setScalar(1.24); neck.add(head);
    const R = this.R = V(.33, .25, .26);
    const ht = headTex(), skull = part(new THREE.SphereGeometry(1, 48, 32), furM(ht ? { color: 0xffffff, map: ht } : {}));
    skull.scale.copy(R); head.add(skull);
    // Cheek fluff makes the head rounder at the bottom.
    for (const s of [-1, 1]) { const ch = part(new THREE.SphereGeometry(1, 24, 18), furM(), { line: false }); ch.scale.set(.13, .11, .12); ch.position.set(s * .17, -.1, .1); head.add(ch); }
    // Cheek tufts: little points of fur sticking out.
    // A wide ruff, flat wedges that flare the face out sideways like a diamond.
    for (const s of [-1, 1]) for (const [dy, a, len, w] of [[-.03, .15, .2, .085], [-.11, .55, .15, .065]]) {
      const tf = part(new THREE.ConeGeometry(w, len, 10), furM()); tf.scale.z = .5; tf.position.set(s * .29, dy, .03); tf.rotation.set(0, 0, -s * (Math.PI / 2 + a - .2)); head.add(tf);
    }
    const muzzle = part(new THREE.SphereGeometry(1, 28, 20), furM({ color: C.cream }), { line: false });
    muzzle.scale.set(.14, .085, .09); muzzle.position.set(0, -.095, .205); head.add(muzzle);
    if (C.marks) {
      muzzle.scale.set(.17, .1, .1); muzzle.position.set(0, -.1, .19);
      // White blaze running up the forehead between the eyes.
      const { p, n } = this.surf(0, .1);
      const blaze = part(new THREE.SphereGeometry(1, 20, 14), furM({ color: C.cream }), { line: false });
      blaze.position.copy(p).addScaledVector(n, -.012); blaze.quaternion.setFromUnitVectors(Z, n); blaze.scale.set(.045, .085, .03); head.add(blaze);
    }
    const nose = part(new THREE.SphereGeometry(1, 16, 12), M(C.pink, { surface: C.marks ? 'soft' : 'glossy' }), { line: false, cast: false });
    if (C.marks) { nose.scale.set(.06, .03, .028); nose.position.set(0, -.05, .28); } else { nose.scale.set(.034, .023, .02); nose.position.set(0, -.055, .292); }
    head.add(nose);
    const inkM = flat(C.line), mouthM = flat(C.mouth);
    const mouth = new THREE.Mesh(tube([-.05, -.025, 0, .025, .05].map((x, i) => V(x, -.088 - (i % 2 ? .022 : 0) + (i === 2 ? .008 : 0), .292 - x * x * 3)), .0065), inkM);
    mouth.material = mouthM; head.add(mouth);
    const whM = M(C.whisk, { surface: 'glossy' });
    for (const s of [-1, 1]) for (const dy of [.02, -.01, -.04]) {
      const len = 1.35;
      head.add(new THREE.Mesh(tube([V(s * .12, -.075 + dy, .25), V(s * .23 * len, -.07 + dy * 1.6, .23 - .03 * (len - 1)), V(s * .34 * len, -.055 + dy * 2.4, .19 - .08 * (len - 1))], .0032), whM));
    }
    // Blush.
    if (C.blush) for (const s of [-1, 1]) {
      const { p, n } = this.surf(s * .19, -.07);
      const b = new THREE.Mesh(new THREE.CircleGeometry(.048, 24), flat(C.blush, { transparent: true, opacity: .45 }));
      b.position.copy(p).addScaledVector(n, .012); b.quaternion.setFromUnitVectors(Z, n); b.scale.y = .7; head.add(b);
    }

    // Eyes: amber, drawn flat (no white): warm iris, big pupil, two sparks of light. Plus happy arcs and dizzy crosses.
    this.eyes = []; this.happy = []; this.dizzy = [];
    for (const s of [-1, 1]) {
      const { p, n } = this.surf(s * .135, -.005);
      const g = new THREE.Group(); g.position.copy(p).addScaledVector(n, .004); g.quaternion.setFromUnitVectors(Z, n); head.add(g);
      const open = new THREE.Group(); g.add(open);
      const pup = new THREE.Group(); open.add(pup);
      const iris = new THREE.Mesh(new THREE.CircleGeometry(.09, 36), flat(0xffffff, { map: irisTex(C.iris) })); iris.scale.y = 1.06; open.add(iris);
      pup.position.set(s * -.006, -.004, .001);
      const dot = new THREE.Mesh(new THREE.CircleGeometry(.058, 30), flat(0x07060a)); dot.scale.y = 1.06; pup.add(dot);
      const hl = new THREE.Mesh(new THREE.CircleGeometry(.02, 16), flat(0xffffff)); hl.position.set(.026, .03, .002); pup.add(hl);
      const hl2 = new THREE.Mesh(new THREE.CircleGeometry(.009, 12), flat(0xffffff)); hl2.position.set(-.024, -.03, .002); pup.add(hl2);
      // Heavy lids: a fur ridge over the top half, angled down toward the nose, with a dark lash line.
      const lid = new THREE.Group(); lid.position.y = .03; lid.rotation.z = s * .22; open.add(lid);
      const ridge = part(new THREE.SphereGeometry(1, 24, 14), furM(), { line: false }); ridge.scale.set(.112, .06, .03); ridge.position.y = .03; lid.add(ridge);
      const lash = []; for (let i = 0; i <= 10; i++) { const x = -.1 + .2 * i / 10; lash.push(V(x, .03 - .06 * Math.sqrt(Math.max(0, 1 - (x / .112) ** 2)), .006)); }
      lid.add(new THREE.Mesh(tube(lash, .008), inkM));
      if (C.eyeRing) { const ring = new THREE.Mesh(new THREE.RingGeometry(.094, .118, 40), flat(C.eyeRing)); ring.scale.y = 1.06; ring.position.z = -.001; g.add(ring); }
      this.eyes.push({ open, pup });
      const z = .003;
      const arc = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; arc.push(V(Math.cos(a) * .055, Math.sin(a) * .04 - .01, z)); }
      const h = new THREE.Mesh(tube(arc, .011), inkM); h.visible = false; g.add(h); this.happy.push(h);
      const x = new THREE.Group(); x.visible = false; g.add(x); this.dizzy.push(x);
      for (const r of [1, -1]) x.add(new THREE.Mesh(tube([V(-.04, -.04 * r, z), V(.04, .04 * r, z)], .011), inkM));
    }

    // Ears.
    this.ears = [];
    for (const s of [-1, 1]) {
      const base = new THREE.Group(); base.position.set(s * .155, .18, -.03); base.rotation.set(-.1, s * -.12, -s * .2); head.add(base);
      const ear = new THREE.Group(); base.add(ear);
      const tall = 1.55, wide = 1.15;
      ear.add(part(earGeo(wide, tall), furM(C.ears ? { color: C.ears[(s + 1) / 2] } : {})));
      const inner = part(earGeo(.64 * wide, tall * 1.05), M(C.inner, { surface: 'soft' }), { line: false }); inner.scale.z = .5; inner.position.set(0, .014, .046); ear.add(inner);
      this.ears.push(ear);
    }

    // Cloth scarf.
    const sc = this.scarf = part(scarfGeo(), M(0xc8383a, { surface: "fabric" }));
    sc.position.set(0, -.16, -.01); sc.rotation.x = .18; sc.receiveShadow = false; head.add(sc);
    this.scarfS = 0; this.scarfV = 0; this.prevY = null;
  }

  // Body: pelvis (legs, tail) and chest (arms, neck) stacked up, knees forward.
  buildBody(furM) {
    const body = this.body;
    const map = furTex(), coatM = furM(map ? { color: 0xffffff, map } : {});
    const hips = this.hips = new THREE.Group(); body.add(hips);
    const chest = this.chest = new THREE.Group(); body.add(chest);
    this.hipBall = part(new THREE.SphereGeometry(1, 36, 26), coatM); this.hipBall.scale.set(.165, .15, .14); hips.add(this.hipBall);
    this.chestBall = part(new THREE.SphereGeometry(1, 36, 26), coatM); this.chestBall.scale.set(.15, .22, .13); this.chestBall.position.y = .21; chest.add(this.chestBall);
    this.waist = part(new THREE.SphereGeometry(1, 28, 20), furM(), { line: false }); this.waist.scale.set(.14, .12, .12); this.waist.position.y = .08; body.add(this.waist);
    const belly = part(new THREE.SphereGeometry(1, 28, 20), furM({ color: C.cream }), { line: false }); belly.scale.set(.1, .17, .07); belly.position.set(0, .17, .075); chest.add(belly);
    if (C.marks) { belly.scale.set(.085, .24, .075); belly.position.set(0, .15, .07); const low = part(new THREE.SphereGeometry(1, 24, 16), furM({ color: C.cream }), { line: false }); low.scale.set(.075, .1, .08); low.position.set(0, -.02, .085); hips.add(low); }
    const L = this.L = .18;
    const upGeo = new THREE.CapsuleGeometry(.065, L - .05, 8, 16), loGeo = new THREE.CapsuleGeometry(.054, L - .04, 8, 14), footGeo = new THREE.SphereGeometry(.07, 22, 14);
    this.legs = [];
    for (const x of [-.085, .085]) {
      const hip = new THREE.Group(); hip.position.set(x, -.04, 0); hips.add(hip);
      const up = part(upGeo, furM(C.limb ? { color: C.limb } : {})); up.position.y = -L / 2; hip.add(up);
      const knee = new THREE.Group(); knee.position.y = -L; hip.add(knee);
      const lo = part(loGeo, furM(C.shin ? { color: C.shin } : {})); lo.position.y = -L / 2; knee.add(lo);
      const foot = part(footGeo, furM({ color: C.sock })); foot.scale.set(1, .55, 1.55); foot.position.set(0, -L, .045); knee.add(foot);
      hip.userData = { side: Math.sign(x), knee, rest: V(x, .038, .015) };
      this.legs.push(hip);
    }
    // Arms: shoulder -> elbow -> paw in a sock, long enough to read out from under the head.
    this.arms = [];
    const upA = new THREE.CapsuleGeometry(.05, .12, 6, 12), loA = new THREE.CapsuleGeometry(.044, .1, 6, 12);
    for (const s of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(s * .15, .31, .01); chest.add(sh);
      const arm = part(upA, furM(C.limb ? { color: C.limb } : {})); arm.position.y = -.085; sh.add(arm);
      const elbow = new THREE.Group(); elbow.position.y = -.17; sh.add(elbow);
      const fore = part(loA, furM(C.fore ? { color: C.fore } : C.limb ? { color: C.limb } : {})); fore.position.y = -.07; elbow.add(fore);
      const hand = part(new THREE.SphereGeometry(.058, 18, 12), furM({ color: C.sock })); hand.scale.set(1, 1.1, .95); hand.position.y = -.15; elbow.add(hand);
      sh.userData = { side: s, elbow }; this.arms.push(sh);
    }
    this.tail = part(tube([V(0, 0, 0), V(0, .1, -.1), V(0, .2, -.15)], .05), furM(C.tailC ? { color: C.tailC } : {})); hips.add(this.tail);
    this.tailTip = part(new THREE.SphereGeometry(.05, 16, 12), furM({ color: C.tip })); hips.add(this.tailTip);
    if (C.marks) { this.tailEnd = part(tube([V(0, 0, 0), V(0, .1, -.1), V(0, .2, -.15)], .05), furM({ color: C.tip })); hips.add(this.tailEnd); }
  }

  // Point on the head ellipsoid in front, with its outward normal.
  surf(x, y) {
    const R = this.R, z = R.z * Math.sqrt(Math.max(0, 1 - (x / R.x) ** 2 - (y / R.y) ** 2));
    return { p: V(x, y, z), n: V(x / R.x ** 2, y / R.y ** 2, z / R.z ** 2).normalize() };
  }

  setMood(m, time = .8) { this.mood = m; this.moodT = time; }

  // Ease current pose toward target; some numbers move fast, some slow.
  update(dt, target) {
    this.t += dt;
    const p = this.p, k = 1 - Math.exp(-dt * 18), slow = 1 - Math.exp(-dt * 7);
    for (const key in target) p[key] = lerp(p[key], target[key], key === 'gH' ? 1 - Math.exp(-dt * 10) : key.startsWith('head') || key.startsWith('tail') || key === 'earBack' ? slow : k);
    this.apply(dt);
  }

  apply(dt) {
    const p = this.p, t = this.t;
    // Pitch leans the whole cat, arch bends the chest over the hips, stretch makes the torso taller.
    this.body.position.y = .43 - .2 * p.crouch + .09 * p.ext; // high enough that the legs stand nearly straight
    this.body.rotation.set(p.pitch, 0, p.roll);
    this.chest.rotation.set(p.arch * .5, 0, 0);
    this.chestBall.scale.y = .22 * p.stretch; this.chestBall.position.y = .21 * p.stretch;
    this.hips.rotation.set(0, Math.sin(t * (6 + 5 * p.wiggle)) * .1 * p.wiggle, 0); // subtle hip sway while charging
    for (const a of this.arms) {
      const s = a.userData.side, mill = p.paddle ? Math.sin(t * 13 + (s > 0 ? Math.PI : 0)) * 2.2 * p.paddle : 0;
      // paw: one paw only (the cat's right) reaches up and out, to bat at something.
      const pw = s > 0 ? p.paw || 0 : 0;
      a.rotation.set(p.arms + Math.sin(t * 2.6 + s) * .04 * (1 - p.crouch) + mill - pw * 2, 0, s * (.12 + p.splay * 1.1 + pw * .5));
      a.userData.elbow.rotation.x = -p.elbow - (p.paddle ? .4 * p.paddle : 0) + pw * .2;
    }
    const breathe = 1 + Math.sin(t * 2.6) * .012 * (1 - p.crouch);
    this.rig.scale.set(1 / Math.sqrt(p.squash), p.squash * breathe, 1 / Math.sqrt(p.squash));
    this.rig.updateMatrixWorld(true);

    // Legs: blend between planted (two-bone IK to a spot on the floor, knees forward) and posed in the air.
    const L1 = this.L, L2 = this.L, inv = new THREE.Matrix4(), tgt = V();
    for (const l of this.legs) {
      const { side, knee, rest } = l.userData, g = p.gH;
      let ikA = 0, ikK = 0;
      if (g > .001) {
        tgt.copy(rest); tgt.z += p.footH;
        // Floor point (rig space) into this leg's parent space.
        inv.copy(l.parent.matrixWorld).invert().multiply(this.rig.matrixWorld); tgt.applyMatrix4(inv);
        const dy = tgt.y - l.position.y, dz = tgt.z - l.position.z;
        const d = Math.min(Math.max(Math.hypot(dy, dz), .06), L1 + L2 - .002);
        const aim = Math.atan2(-dz, -dy); // angle from straight down, toward the back
        const a = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
        const kIn = Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2));
        ikA = aim - a; ikK = Math.PI - kIn;
      }
      l.rotation.set(lerp(p.hA, ikA, g), 0, side * p.splay * .15); knee.rotation.x = lerp(p.hK, ikK, g);
    }
    this.neck.rotation.set(p.headPitch, p.headYaw, p.headTilt);
    this.ears.forEach((e, i) => { e.rotation.x = -p.earBack * .45; e.rotation.z = (i ? -1 : 1) * p.earBack * .95; });
    // Ear twitch now and then.
    if ((t * .37) % 4 < .12) this.ears[1].rotation.z += Math.sin(t * 60) * .12;

    // Tail chain: pitch from horizontal grows along the tail; wag sways it sideways.
    this.tailPh += dt * p.tailHz; // its own phase, so a slower wag doesn't jump
    const pts = []; let pos = V(0, -.02, -.12), a = p.tailA;
    pts.push(pos.clone());
    for (let i = 0; i < 9; i++) {
      a += p.tailBend * (.6 + i * .12);
      const yaw = Math.sin(this.tailPh - i * .55) * p.tailWag * i + (i > 5 ? Math.sin(t * 16) * p.tailTwitch * (i - 5) : 0);
      pos = pos.clone().add(V(Math.sin(yaw) * .07, Math.sin(a) * .07, -Math.cos(a) * Math.cos(yaw) * .07));
      pts.push(pos);
    }
    // Fluffy tail grows toward the tip; the marked coat has a slim one whose last third is white.
    const fluffy = !C.marks;
    const shape = (pp, u0, u1) => {
      const g = tube(pp, fluffy ? .05 : .046), ring = 7, n = g.attributes.position;
      for (let j = 0; j <= 16; j++) {
        const u = u0 + (u1 - u0) * j / 16, f = fluffy ? .8 + 1.0 * u ** 1.6 : 1.1 - .25 * u, c = V();
        for (let r = 0; r < ring; r++) c.add(V().fromBufferAttribute(n, j * ring + r));
        c.multiplyScalar(1 / ring);
        for (let r = 0; r < ring; r++) { const v = V().fromBufferAttribute(n, j * ring + r).sub(c).multiplyScalar(f).add(c); n.setXYZ(j * ring + r, v.x, v.y, v.z); }
      }
      g.computeVertexNormals(); return g;
    };
    if (this.tailEnd) { setGeo(this.tail, shape(pts.slice(0, 8), 0, .78)); setGeo(this.tailEnd, shape(pts.slice(6), .62, 1)); }
    else setGeo(this.tail, shape(pts, 0, 1));
    this.tailTip.position.copy(pts[pts.length - 1]); this.tailTip.scale.setScalar(fluffy ? 1.62 : .78);
    // Scarf: the front hangs from a spring driven by how fast the cat moves up or down.
    // Going up it drags and droops; coming down it lifts; it flutters while flying.
    {
      const y = this.root.position.y, vy = this.prevY === null || dt <= 0 ? 0 : (y - this.prevY) / dt; this.prevY = y;
      const goal = Math.max(-1, Math.min(1, vy * .16)) + p.pitch * .4;
      this.scarfV += ((goal - this.scarfS) * 55 - this.scarfV * 6) * dt; this.scarfS += this.scarfV * dt;
      const geo = this.scarf.geometry, pos = geo.attributes.position, { base, W } = geo.userData, fl = Math.min(1, Math.abs(vy) / 4);
      for (let i = 0; i < pos.count; i++) {
        const w = W[i * 3], a = W[i * 3 + 1], low = W[i * 3 + 2];
        pos.array[i * 3 + 1] = base[i * 3 + 1] - w * (.045 + .05 * this.scarfS) + Math.sin(t * 21 + a * 4) * .007 * fl * low;
      }
      pos.needsUpdate = true; geo.computeVertexNormals();
    }

    // Face.
    this.blinkAt -= dt;
    let open = p.eyeOpen;
    if (this.blinkAt < 0) { open *= .1; if (this.blinkAt < -.11) this.blinkAt = 1.8 + Math.random() * 2.8; }
    if (this.moodT > 0) { this.moodT -= dt; if (this.moodT <= 0) this.mood = 'n'; }
    const m = this.mood;
    this.eyes.forEach((e, i) => { e.open.visible = m === 'n' || m === 'wow'; e.open.scale.set(m === 'wow' ? 1.15 : 1, Math.max(.06, open) * (m === 'wow' ? 1.15 : 1), 1); e.pup.scale.setScalar(m === 'wow' ? .7 : p.pupil); this.happy[i].visible = m === 'happy'; this.dizzy[i].visible = m === 'dizzy'; });
    if (m === 'dizzy') this.dizzy.forEach((d, i) => (d.rotation.z = t * 6 * (i ? 1 : -1)));
  }
}
