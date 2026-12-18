// Home platforms, soft-edged, each with its own size. Every maker takes r(), a seeded random in [0, 1),
// so the same seed always builds the same piece. Returns { g, h, hit } with g's origin on the floor.
// hit: { box: [halfX, halfZ] } or { r }.
import * as THREE from 'three';
import { M, flat, part, canvasTex } from './look.js';
import { softBox, deform, bump, Sheet, boxUV, skinned, marker, print, scrawl, scuffs, smudge, tape, stitches, ring, latheUV, sharedTex } from './skin.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const pick = (r, a) => a[Math.floor(r() * a.length)];
const span = (r, a, b) => a + r() * (b - a);

export function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Box with rounded edges: an extruded rounded rectangle, standing up.
export function roundBox(w, h, d, b = .07) {
  const s = new THREE.Shape(), x = w / 2 - b, z = d / 2 - b, r = Math.min(b * .6, x, z);
  s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.quadraticCurveTo(x, -z, x, -z + r); s.lineTo(x, z - r); s.quadraticCurveTo(x, z, x - r, z);
  s.lineTo(-x + r, z); s.quadraticCurveTo(-x, z, -x, z - r); s.lineTo(-x, -z + r); s.quadraticCurveTo(-x, -z, -x + r, -z);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, h - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 6 });
  g.rotateX(-Math.PI / 2); g.translate(0, b, 0); g.computeVertexNormals(); return g;
}
// Cylinder with rounded rims.
export function roundCyl(r, h, b = .1, seg = 48, top = r) {
  const pts = [new THREE.Vector2(0, 0)];
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; pts.push(new THREE.Vector2(r - b + Math.cos(a) * b, b + Math.sin(a) * b)); }
  for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; pts.push(new THREE.Vector2(top - b + Math.cos(a) * b, h - b + Math.sin(a) * b)); }
  pts.push(new THREE.Vector2(0, h));
  return new THREE.LatheGeometry(pts, seg);
}
// A flat drawing laid on a face (decal).
function decal(tex, w, h, pos, rotY = 0, rotX = 0) {
  const mat = flat(0xffffff, { map: tex, transparent: true });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.copy(pos); m.rotation.set(rotX, rotY, 0, 'YXZ'); return m;
}
// Little parts that answer when the cat lands (a luggage tag, a bookmark, a lid, an antenna): damped swings around
// their own pivot. Nothing runs while the piece is still. The piece returns jolt() and tick(dt) (not «kick»: that is the alarm clock's fling) and lists the parts
// in `moving` so compact() leaves them alone.
function jiggles() {
  const list = []; let t = 9, s = 1;
  return {
    list,
    // axis: which rotation swings; amp: radians at the first swing; w: how fast; k: how fast it dies; hop: a lift in y.
    add(o, { axis = 'z', amp = .3, w = 12, k = 3, delay = 0, hop = 0 } = {}) { list.push({ o, axis, amp, w, k, delay, hop, rest: o.rotation[axis], y0: o.position.y }); return o; },
    jolt(k = 1) { t = 0; s = k; },
    tick(dt) {
      if (t > 3.5) return; t += dt;
      for (const j of list) {
        const u = t - j.delay, v = u < 0 || t > 3.5 ? 0 : Math.exp(-j.k * u) * Math.sin(j.w * u);
        j.o.rotation[j.axis] = j.rest + j.amp * v * s; if (j.hop) j.o.position.y = j.y0 + Math.max(0, v) * j.hop * s;
      }
    },
  };
}
// A door that pops open when the cat lands (the oven drops its door, the washer swings its round one), stays open
// a moment and shuts again with a little bounce. open: radians on that axis.
// prop 'position' slides it instead (a drawer).
export function popDoor(o, axis, open, hold = .55, prop = 'rotation') {
  const rest = o[prop][axis]; let t = 9;
  return {
    go() { if (t > .3) t = 0; },
    tick(dt) {
      if (t > 3) return; t += dt; const a = .2, c = .32;
      let v;
      if (t < a) v = Math.sin(t / a * Math.PI / 2) * 1.06;
      else if (t < a + .12) v = 1.06 - .06 * (t - a) / .12;
      else if (t < a + hold) v = 1;
      else { const u = (t - a - hold) / c; v = u < 1 ? 1 - u * u : .1 * Math.exp(-(u - 1) * 5) * Math.abs(Math.sin((u - 1) * 9)); }
      o[prop][axis] = rest + open * v;
    },
  };
}
// A luggage tag: cream card with a paw print and an eyelet. Shared by every suitcase, never freed.
let _tag = null;
function tagTex() {
  if (_tag) return _tag;
  _tag = canvasTex(64, 96, (c, W) => {
    c.fillStyle = '#fff4dc'; c.fillRect(0, 0, W, 96); c.fillStyle = '#e9b872'; c.fillRect(0, 0, W, 16);
    c.fillStyle = '#6d3b2a'; c.beginPath(); c.arc(W / 2, 8, 4, 0, 7); c.fill();
    c.fillStyle = '#9a6cc4'; c.beginPath(); c.ellipse(W / 2, 60, 11, 9, 0, 0, 7); c.fill();
    for (const [x, y] of [[-12, -14], [-4, -20], [5, -20], [13, -14]]) { c.beginPath(); c.ellipse(W / 2 + x, 60 + y, 4, 5, 0, 0, 7); c.fill(); }
  });
  _tag.userData.shared = true; return _tag;
}
// Contact shadow: a crisp dark footprint under a piece so it sits on the floor (no blur:
// Mau, 15 dic 2026, the soft patch made pieces look pasted on). Same ink as the cast shadows.
const CONTACT = new THREE.MeshBasicMaterial({ color: 0x2a2160, transparent: true, opacity: .34, depthWrite: false }); CONTACT.userData.shared = true; // every piece uses it: never freed
function footShape(w, d, round) {
  if (round) return new THREE.CircleGeometry(.5, 48).scale(w, d, 1);
  const s = new THREE.Shape(), x = w / 2, z = d / 2, q = Math.min(w, d) * .14;
  s.moveTo(-x + q, -z); s.lineTo(x - q, -z); s.quadraticCurveTo(x, -z, x, -z + q); s.lineTo(x, z - q); s.quadraticCurveTo(x, z, x - q, z);
  s.lineTo(-x + q, z); s.quadraticCurveTo(-x, z, -x, z - q); s.lineTo(-x, -z + q); s.quadraticCurveTo(-x, -z, -x + q, -z);
  return new THREE.ShapeGeometry(s, 8);
}
function contact(g, w, d, round = false, k = 1.08) {
  const m = new THREE.Mesh(footShape(w * k, d * k, round), CONTACT);
  m.rotation.x = -Math.PI / 2; m.position.y = .004; m.renderOrder = -1; g.add(m); return m;
}

const CARD = 0xd9a066;

// What the family wrote on each box, and a note under it (empty: no note).
const ROOMS = [['COCINA', 'ojo: vasos'], ['LIBROS', 'pesa mucho'], ['ROPA', 'invierno'], ['TRASTES', 'frágil'], ['JUGUETES', 'no abrir'],
  ['BAÑO', ''], ['SALA', 'cojines'], ['VARIOS', ''], ['RECÁMARA', 'sábanas'], ['DISCOS', 'con cuidado']];
// The moving box body with its painted skin (see caja). text: the printed stamp [word, colour].
function cardboard(r, w, h, d, text) {
  const geo = softBox(w, h, d, .05, 4, 3);
  // Packed a little full (sides bulge, a touch more in the middle), the top sags a hair, one top corner maybe dented.
  const bul = span(r, .012, .028), sag = span(r, .004, .014), dent = r() < .65 ? [pick(r, [-1, 1]) * w / 2, h, pick(r, [-1, 1]) * d / 2, span(r, .04, .075)] : null;
  deform(geo, (x, y, z) => {
    const u = y / h, ex = (2 * x / w) ** 2, ez = (2 * z / d) ** 2, mid = 1 - (2 * u - 1) ** 2;
    let dx = Math.sign(x) * bul * mid * (1 - ez) * ex ** 3, dz = Math.sign(z) * bul * .8 * mid * (1 - ex) * ez ** 3, dy = -sag * (1 - ex) * (1 - ez) * u ** 8;
    if (dent) { const k = bump(x, y, z, dent[0], dent[1], dent[2], .3) * dent[3]; dx -= Math.sign(dent[0]) * k * .7; dz -= Math.sign(dent[2]) * k * .7; dy -= k; }
    return [dx, dy, dz];
  });
  const S = new Sheet(190), base = '#d9a066', brown = '#9c6a3a';
  const fx = S.rect(d, h, 190, base), bx = S.rect(d, h, 120, base), top = S.rect(w, d, 190, base), bot = S.rect(.1, .1, 40, base), fz = S.rect(w, h, 190, base), bz = S.rect(w, h, 120, base);
  const [room, note] = pick(r, ROOMS), old = r() < .35 ? pick(r, ROOMS)[0] : null, n = 1 + Math.floor(r() * 9), of = n + 2 + Math.floor(r() * 10);
  const tw = Math.min(.3, w * .24), peel = r() < .7;
  // Every face: fibres, worn edges (lighter on the corners, the bevel is the outer 5 cm), scuffs low down.
  const worn = (c, W, H) => {
    c.save(); c.strokeStyle = 'rgba(255,236,200,.35)'; c.lineWidth = .025; c.strokeRect(.012, .012, W - .024, H - .024);
    c.strokeStyle = 'rgba(110,60,25,.16)'; c.lineWidth = .012; c.strokeRect(.045, .045, W - .09, H - .09); c.restore();
    const R = (a, b) => a + r() * (b - a); c.save(); c.strokeStyle = 'rgba(150,95,45,.12)'; c.lineWidth = .006;
    for (let i = 0; i < 7; i++) { const x = R(.05, W - .05); c.beginPath(); c.moveTo(x, R(0, H * .3)); c.lineTo(x + R(-.02, .02), R(H * .5, H)); c.stroke(); }
    c.restore(); scuffs(c, r, W, H, 7);
  };
  for (const f of [fx, bx, top, fz, bz]) S.on(f, worn);
  // Top: flap seam with the corrugated edge peeking out, tape along it with a lifted corner at the back.
  S.on(top, (c, W, H) => {
    c.fillStyle = 'rgba(120,70,30,.12)'; c.fillRect(W / 2 - .05, 0, .1, H);
    for (const s of [-1, 1]) { c.strokeStyle = 'rgba(110,60,25,.35)'; c.lineWidth = .006; c.beginPath(); for (let y = 0; y <= H; y += .018) c.lineTo(W / 2 + s * (.006 + (Math.round(y / .018) % 2) * .005), y); c.stroke(); }
    c.strokeStyle = brown; c.lineWidth = .012; c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.stroke();
    tape(c, r, W / 2, peel ? .1 : -.01, W / 2, H + .01, tw, { end0: peel, end1: false });
    if (peel) { // the lifted corner: its sticky back (paler) folded over, a shadow on the box under it
      c.fillStyle = 'rgba(80,45,15,.18)'; c.beginPath(); c.moveTo(W / 2 - tw / 2, .1); c.lineTo(W / 2 + tw * .1, .1); c.lineTo(W / 2 - tw / 2, .2); c.fill();
      c.fillStyle = '#fbf0d2'; c.beginPath(); c.moveTo(W / 2 - tw / 2, .1); c.lineTo(W / 2 + tw * .05, .1); c.lineTo(W / 2 - tw * .25, .015); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(120,80,30,.35)'; c.lineWidth = .004; c.stroke();
    }
    if (r() < .5) marker(c, r, '↑ ARRIBA', W * .25, H * .78, .085, { tilt: -.08, alpha: .75 });
    smudge(c, r, W * (r() < .5 ? .2 : .8), H * .3, .08);
  });
  // Front: tape running down from the top, arrows, the room in marker, the note and the count.
  S.on(fz, (c, W, H) => {
    tape(c, r, W / 2, -.01, W / 2, Math.min(.26, H * .38), tw, { end0: false });
    const ar = '#3c8a4f'; c.fillStyle = ar;
    for (const x of [.13, .23]) { c.beginPath(); c.moveTo(x, .1); c.lineTo(x + .04, .16); c.lineTo(x + .014, .16); c.lineTo(x + .014, .23); c.lineTo(x - .014, .23); c.lineTo(x - .014, .16); c.lineTo(x - .04, .16); c.closePath(); c.fill(); }
    const big = Math.min(.24, W * .9 / Math.max(4, room.length) * 1.35), cy = H * .62, tilt = (r() - .5) * .12;
    if (old && H > .85) { // only where there is room above the new word
      const os = Math.min(big * .55, W * .75 / old.length * 1.3);
      marker(c, r, old, W * .5, cy - big * .95, os, { tilt: tilt * .5, alpha: .6 });
      const ow = old.length * os * .32 + .03; scrawl(c, r, [[W * .5 - ow, cy - big * .92], [W * .5 + ow, cy - big * 1.0]], .022, '#2b2430', .85);
    }
    marker(c, r, room, W * .5, cy, big, { tilt });
    scrawl(c, r, [[W * .5 - room.length * big * .3, cy + big * .55], [W * .5 + room.length * big * .3, cy + big * .5]], .012, '#2b2430', .55);
    if (note) marker(c, r, note, W * .5, cy + big * 1.05, big * .42, { tilt: -tilt, weight: 600, alpha: .8 });
    const cx = W - .2, cyy = .18; marker(c, r, `${n}/${of}`, cx, cyy, .075, { weight: 700, alpha: .85 });
    c.save(); c.strokeStyle = '#2b2430'; c.globalAlpha = .6; c.lineWidth = .008; c.beginPath(); c.ellipse(cx, cyy, .1, .065, -.1, .3, 6.1); c.stroke(); c.restore();
  });
  // Sides: hand holes (a dark slot with a pale lip), the printed stamp on the right one, a maker's mark.
  const hole = (c, W) => {
    const y = .16, hw = Math.min(.15, W * .14);
    c.fillStyle = '#3a2414'; c.beginPath(); c.roundRect(W / 2 - hw, y - .035, hw * 2, .07, .035); c.fill();
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.roundRect(W / 2 - hw, y - .035, hw * 2, .03, .03); c.fill();
    c.strokeStyle = 'rgba(255,236,200,.5)'; c.lineWidth = .008; c.beginPath(); c.moveTo(W / 2 - hw + .03, y + .04); c.lineTo(W / 2 + hw - .03, y + .04); c.stroke();
  };
  S.on(fx, (c, W, H) => {
    if (H > .5) hole(c, W);
    const sw = Math.min(.8, W * .55), sh = sw / 2, sx = W / 2, sy = H * .58;
    c.save(); c.translate(sx, sy); c.rotate(-.04); c.globalAlpha = .88;
    c.strokeStyle = text[1]; c.lineWidth = .018; c.beginPath(); c.roundRect(-sw / 2 + .03, -sh / 2 + .04, sw - .06, sh - .08, .03); c.stroke();
    print(c, text[0], 0, .005, sh * .36, { col: text[1] });
    // Uneven ink of a rubber stamp: specks of cardboard showing through.
    c.fillStyle = base; for (let i = 0; i < 16; i++) { c.beginPath(); c.arc((r() - .5) * sw * .9, (r() - .5) * sh * .7, .004 + r() * .01, 0, 7); c.fill(); }
    c.restore();
    c.save(); c.globalAlpha = .55; c.strokeStyle = brown; c.lineWidth = .006; c.beginPath(); c.arc(W - .12, H - .12, .05, 0, 7); c.stroke();
    print(c, 'ECT 32', W - .12, H - .12, .026, { col: brown, weight: 700 }); c.restore();
  });
  S.on(bx, (c, W, H) => { if (H > .5) hole(c, W); });
  S.on(bz, (c, W, H) => { tape(c, r, W / 2, -.01, W / 2, Math.min(.26, H * .38), tw, { end0: false }); marker(c, r, `${n}/${of}`, W * .3, H * .55, .1, { alpha: .7 }); });
  const tex = S.build(); boxUV(geo, [fx, bx, top, bot, fz, bz]);
  return skinned(geo, tex, CARD, { surface: 'cardboard' });
}

// A folded blanket or towel on a sheet: a soft box rounded almost into a tube along the front (the fold), puffed
// on top, the ends drooping a little; the weave on top and round the fold, the folded layers on the other sides.
// Returns the geometry; geo.userData.lay() lays its UVs once the sheet is built (the rectangles need their place).
const WEAVE = ['#e24b4b', '#f2a516', '#3d8fb5', '#4fae6a', '#9a6cc4', '#f28fb1', '#2f4858', '#fff4e0', '#e8845a', '#7cc6c0'];
function folded(S, r, w, t, d, style) {
  const geo = softBox(w, t, d, t * .46, 5, 4), wav = span(r, 0, 6);
  deform(geo, (x, y, z) => { const u = y / t, ex = (2 * x / w) ** 2, ez = (2 * z / d) ** 2; return [0, (u * .03 * (1 - ex) * (1 - ez) - .022 * ex ** 3 + .006 * Math.sin(x * 5 + wav)) * (y > t * .2 ? 1 : .3), 0]; });
  const base = style === 'towel' ? pick(r, ['#fffaf0', '#8ecae6', '#f28fb1', '#f2d16b', '#9fd8a8']) : pick(r, WEAVE), b2 = pick(r, WEAVE.filter(c => c !== base)), b3 = pick(r, WEAVE.filter(c => c !== base && c !== b2));
  const topR = S.rect(w, d), sideR = S.rect(Math.max(w, d), t, 110), foldR = S.rect(w, t + .05);
  const weave = (c, W, H) => {
    c.fillStyle = base; c.fillRect(-.05, -.05, W + .1, H + .1);
    if (style === 'stripes') { const seq = Array.from({ length: 10 }, () => [pick(r, [b2, b3, '#fffaf0']), span(r, .015, .07)]); let x = .06; for (const [col, sw] of seq) { c.fillStyle = col; c.fillRect(x, -.05, sw, H + .1); x += sw + span(r, .04, .14); if (x > W) break; } }
    else if (style === 'plaid') { c.globalAlpha = .5; c.fillStyle = b2; for (let x = 0; x < W; x += .22) c.fillRect(x, -.05, .09, H + .1); for (let y = 0; y < H; y += .22) c.fillRect(-.05, y, W + .1, .09); c.globalAlpha = .7; c.fillStyle = b3; for (let x = .15; x < W; x += .22) c.fillRect(x, -.05, .015, H + .1); for (let y = .15; y < H; y += .22) c.fillRect(-.05, y, W + .1, .015); c.globalAlpha = 1; }
    else if (style === 'border') { c.strokeStyle = b2; c.lineWidth = .07; c.strokeRect(.1, .1, W - .2, H - .2); c.strokeStyle = '#fffaf0'; c.lineWidth = .015; c.strokeRect(.16, .16, W - .32, H - .32); }
    else if (style === 'towel') { c.fillStyle = 'rgba(255,255,255,.16)'; for (let i = 0; i < 700; i++) c.fillRect(span(r, 0, W), span(r, 0, H), .008, .008); c.fillStyle = 'rgba(40,30,60,.08)'; for (let i = 0; i < 500; i++) c.fillRect(span(r, 0, W), span(r, 0, H), .006, .006);
      for (const x of [.1, W - .2]) { c.fillStyle = '#fffaf0'; c.fillRect(x, -.05, .1, H + .1); c.fillStyle = b2; c.fillRect(x + .03, -.05, .04, H + .1); } }
    else { c.strokeStyle = b2; c.lineWidth = .035; c.lineJoin = 'round'; for (let y = .05; y < H + .1; y += .16) { c.beginPath(); for (let x = -.05, k = 0; x < W + .1; x += .08, k++) c.lineTo(x, y + (k % 2) * .07); c.stroke(); } c.strokeStyle = b3; c.lineWidth = .012; for (let y = .13; y < H + .1; y += .16) { c.beginPath(); for (let x = -.05, k = 0; x < W + .1; x += .08, k++) c.lineTo(x, y + (k % 2) * .07); c.stroke(); } }
    c.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 160; i++) c.fillRect(span(r, 0, W), span(r, 0, H), .012, .004); // the nap
  };
  S.on(topR, weave); S.on(foldR, weave);
  // Folded layers: the blanket seen from its open sides, thin bands of its own colour, a darker line between them.
  S.on(sideR, (c, W, H) => { c.fillStyle = base; c.fillRect(-.05, -.05, W + .1, H + .1); const L = 4; for (let k = 1; k < L; k++) { const yy = H * k / L + span(r, -.006, .006); c.strokeStyle = 'rgba(30,20,50,.28)'; c.lineWidth = .008; c.beginPath(); c.moveTo(0, yy); for (let x = 0; x <= W; x += .1) c.lineTo(x, yy + Math.sin(x * 9 + k) * .004); c.stroke(); } c.fillStyle = b2; c.globalAlpha = .5; c.fillRect(-.05, H * .2, W + .1, .012); c.globalAlpha = 1; });
  geo.userData.lay = () => boxUV(geo, [sideR, sideR, topR, sideR, foldR, sideR]);
  return geo;
}

// Sounds the plain pieces make (the TV clicking on): the host plugs in its sfx.
let hearProp = () => {};
export const onPropSound = f => { hearProp = f; };
// A soft round light, for what a screen throws on the floor. Shared, never freed.
const glowTex = () => sharedTex('glow', () => canvasTex(64, 64, (c, W) => { const gr = c.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(.5, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, W); }));
// The tube's picture: 128 by 96, its own canvas. Off: dark glass with a pale reflection. Warming up: a dot, a
// line that opens into a white flash, a breath of snow. Live: the bird channel (sky, sun, hills, a little bird
// flapping across, clouds) with scan lines and «CH 4» for the first two seconds. Shutting down: it squeezes into a
// line, then a dot that fades. Redrawn about 15 times a second, and only while something changes.
function tvScreen() {
  const W = 128, H = 96, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  let acc = 1, last = '', clock = 0;
  const glassOff = () => {
    const gr = c.createRadialGradient(W * .45, H * .4, 4, W / 2, H / 2, W * .7); gr.addColorStop(0, '#4c5d63'); gr.addColorStop(1, '#263036');
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(200,235,255,.14)'; c.beginPath(); c.ellipse(W * .3, H * .3, W * .22, H * .12, -.5, 0, 7); c.fill();
  };
  const show = T => {
    const sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#5ec4f0'); sky.addColorStop(1, '#bdeafc'); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(W * .8, H * .24, 10 + Math.sin(T * 3) * .8, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.95)';
    for (const [x0, y, s] of [[.1, .2, 1], [.55, .12, .8]]) { const x = ((x0 * W + T * 6 * s) % (W + 40)) - 20; for (const [dx, dy, r] of [[0, 0, 7], [8, -3, 8], [16, 0, 6]]) { c.beginPath(); c.arc(x + dx * s, y * H + dy * s, r * s, 0, 7); c.fill(); } }
    c.fillStyle = '#5cb85c'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, H * .66); c.quadraticCurveTo(W * .3, H * .5, W * .62, H * .7); c.quadraticCurveTo(W * .85, H * .6, W, H * .68); c.lineTo(W, H); c.fill();
    c.fillStyle = '#3f9a4a'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, H * .84); c.quadraticCurveTo(W * .5, H * .72, W, H * .86); c.lineTo(W, H); c.fill();
    // The bird: a round body, a beak, and a wing that flaps; it crosses, bobbing, and comes round again.
    const bx = ((T * 22) % (W + 40)) - 20, by = H * .45 + Math.sin(T * 4) * 5, f = Math.sin(T * 16);
    c.fillStyle = '#e8574a'; c.beginPath(); c.ellipse(bx, by, 7, 5.5, 0, 0, 7); c.fill();
    c.fillStyle = '#f2a516'; c.beginPath(); c.moveTo(bx + 6, by - 1); c.lineTo(bx + 11, by + 1); c.lineTo(bx + 6, by + 2); c.fill();
    c.fillStyle = '#2a2150'; c.beginPath(); c.arc(bx + 3, by - 2, 1.2, 0, 7); c.fill();
    c.fillStyle = '#c23d33'; c.beginPath(); c.moveTo(bx - 3, by); c.quadraticCurveTo(bx - 1, by - 9 * f, bx + 3, by); c.fill();
    if (T < 2) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(4, 4, 34, 14); c.fillStyle = '#7ef0a6'; c.font = '700 12px monospace'; c.textBaseline = 'middle'; c.fillText('CH 4', 7, 12); }
  };
  const lines = (a = .12) => { c.fillStyle = `rgba(20,30,60,${a})`; for (let y = 0; y < H; y += 3) c.fillRect(0, y, W, 1); };
  const snow = k => { const img = c.getImageData(0, 0, W, H), d = img.data; for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] += (v - d[i]) * k; d[i + 1] += (v - d[i + 1]) * k; d[i + 2] += (v - d[i + 2]) * k; } c.putImageData(img, 0, 0); };
  return { tex, draw(st, t, dt) {
    clock += dt;
    if (st === 'off') { if (last !== 'off') { glassOff(); tex.needsUpdate = true; last = 'off'; } return; }
    acc += dt; if (acc < 1 / 15) return; acc = 0; last = st;
    if (st === 'up') {
      if (t < .3) { // a dot that opens into a line, then the line opens into a white screen
        glassOff(); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); const k = t / .3, lw = W * Math.min(1, k * 2), lh = Math.max(2, H * Math.max(0, k * 2 - 1));
        c.fillStyle = '#eef8ff'; c.fillRect((W - lw) / 2, (H - lh) / 2, lw, lh);
      } else { show(clock); snow(Math.max(0, 1 - (t - .3) / .45) * .9); lines(); }
    } else if (st === 'live') { show(clock); lines(); }
    else { // down: squeeze to a line, then a dot that fades
      c.fillStyle = '#05070a'; c.fillRect(0, 0, W, H);
      if (t < .2) { const k = 1 - t / .2; c.save(); c.translate(0, H / 2 * (1 - k)); c.scale(1, Math.max(.02, k)); show(clock); c.restore(); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(0, 0, W, H); }
      else { const k = 1 - (t - .2) / .35; c.fillStyle = `rgba(240,250,255,${Math.max(0, k)})`; c.beginPath(); c.arc(W / 2, H / 2, 2 + 4 * k, 0, 7); c.fill(); }
    }
    tex.needsUpdate = true;
  } };
}

export const PROPS = {
  // Moving box: any size from a shoebox to a big cube. One painted skin (js/skin.js) carries all of it: the flap
  // seam, packing tape with a lifted corner, the room written in marker (sometimes over an old one crossed out),
  // a note, the count «3/12», the printed stamp and arrows, hand holes, worn edges and scuffs. The body is packed a
  // little full and one corner may be dented. Body, ink and its contact shadow: 3 draws.
  caja(r, text, { floor = true } = {}) {
    const g = new THREE.Group(), w = span(r, 1.05, 1.7), d = span(r, 1.05, 1.6), h = span(r, .65, 1.15);
    text = text || pick(r, [['FRÁGIL', '#d9483b'], ['COCINA', '#2f6f9f'], ['LIBROS', '#3c8a4f'], ['ROPA', '#8a4fb0']]);
    g.add(cardboard(r, w, h, d, text));
    if (floor) contact(g, w, d);
    return { g, h, hit: { box: [w / 2, d / 2] } };
  },
  // Two boxes, the small one on top and a little turned: the top box is the landing spot.
  torre(r) {
    const g = new THREE.Group();
    const a = PROPS.caja(r), b = PROPS.caja(() => r() * .45, null, { floor: false });
    g.add(a.g); b.g.position.y = a.h; b.g.rotation.y = span(r, -.25, .25); g.add(b.g);
    const [bx, bz] = b.hit.box, hb = Math.min(bx, bz) * .92;
    return { g, h: a.h + b.h, hit: { box: [hb, hb] }, foot: a.hit.box };
  },
  // Washing machine: painted body (a blue ring where the detergent cup sat, a kick plate with vents, a drip under
  // the door, rust specks low on the side), a printed panel, clothes inside that slosh when the cat lands and a sock
  // caught in the door seal.
  lavadora(r) {
    const g = new THREE.Group(), w = span(r, 1.25, 1.4), h = span(r, 1.2, 1.35), hb = h - .06;
    const body = new THREE.Group(); body.position.y = .06; g.add(body);
    const geo = softBox(w, hb, w, .1, 3, 3), base = '#f4f3ee';
    const S = new Sheet(150), fx = S.rect(w, hb, 120, base), bx = S.rect(w, hb, 60, base), top = S.rect(w, w, 150, base), bot = S.rect(.1, .1, 30, base), fz = S.rect(w, hb, 150, base), bz = S.rect(w, hb, 60, base);
    S.on(top, (c, W, H) => {
      c.save(); c.strokeStyle = 'rgba(70,140,210,.35)'; c.lineWidth = .018; c.beginPath(); c.arc(W * .72, H * .3, .09, .4, 6.0); c.stroke();
      c.strokeStyle = 'rgba(70,140,210,.18)'; c.lineWidth = .01; c.beginPath(); c.arc(W * .74, H * .33, .085, 2, 7.5); c.stroke(); c.restore();
      for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(150,180,200,.25)'; c.beginPath(); c.ellipse(W * span(r, .2, .8), H * span(r, .2, .8), .02, .014, r() * 3, 0, 7); c.fill(); }
      scuffs(c, r, W, H, 4, { light: 'rgba(255,255,255,.6)', dark: 'rgba(80,80,90,.12)', low: false });
    });
    S.on(fz, (c, W, H) => {
      c.fillStyle = '#d9dcdf'; c.fillRect(-.01, H - .14, W + .02, .15);
      c.fillStyle = '#9aa0a8'; for (let x = W * .3; x < W * .7; x += .05) c.fillRect(x, H - .1, .025, .05);
      c.fillStyle = 'rgba(150,160,170,.25)'; c.beginPath(); c.moveTo(W / 2 - .03, H * .62); c.quadraticCurveTo(W / 2 - .01, H * .75, W / 2 + .005, H * .84); c.lineTo(W / 2 + .02, H * .84); c.quadraticCurveTo(W / 2 + .01, H * .72, W / 2 + .03, H * .62); c.fill();
      print(c, '7 kg', W - .16, H - .2, .05, { col: '#9aa0a8', weight: 700 });
      scuffs(c, r, W, H, 5, { light: 'rgba(255,255,255,.6)', dark: 'rgba(80,80,90,.14)' });
    });
    S.on(fx, (c, W, H) => {
      for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(${150 + r() * 40},${80 + r() * 30},40,${.25 + r() * .3})`; c.beginPath(); c.arc(W * span(r, .1, .9), H - .03 - r() ** 2 * .25, .006 + r() * .012, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(80,80,90,.18)'; for (let i = 0; i < 6; i++) c.fillRect(W * .35 + i * .05, H * .12, .025, .1);
      scuffs(c, r, W, H, 5, { light: 'rgba(255,255,255,.6)', dark: 'rgba(80,80,90,.14)' });
    });
    const tex = S.build(); boxUV(geo, [fx, bx, top, bot, fz, bz]);
    body.add(skinned(geo, tex, 0xb8bcc4, { surface: 'enamel' }));
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const f = part(new THREE.CylinderGeometry(.05, .06, .07, 12), M(0x3d3a40)); f.position.set(x * (w / 2 - .14), .035, z * (w / 2 - .14)); g.add(f); }
    const fz0 = w / 2, pw = w - .14, kx = w / 2 - .25;
    // The panel: program dots round the knob, a row of temperature marks, little icons.
    const panelTex = canvasTex(512, 96, (c, W, H) => {
      c.fillStyle = '#d7dde0'; c.fillRect(0, 0, W, H); const ku = (kx + pw / 2) / pw * W;
      for (let i = 0; i < 9; i++) { const a = Math.PI * (.75 + i * .19); c.fillStyle = i === 2 ? '#d9483b' : '#6a7480'; c.beginPath(); c.arc(ku + Math.cos(a) * 34, H / 2 + Math.sin(a) * 34, 3.4, 0, 7); c.fill(); }
      const tx = W * .5; ['#3d8fb5', '#8ecae6', '#f2c14e', '#e76f51'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.roundRect(tx + 24 + i * 22, H / 2 - 6, 14, 12, 3); c.fill(); });
      c.strokeStyle = '#6a7480'; c.lineWidth = 3; c.beginPath(); c.moveTo(W * .3, H / 2 + 14); c.lineTo(W * .3 + 10, H / 2 - 10); c.lineTo(W * .3 + 20, H / 2 + 14); c.stroke();
    });
    const whole = { uv: [0, 0, 1, 1] }, dot = { uv: [0, 0, .01, .01] };
    const panel = new THREE.Mesh(boxUV(softBox(pw, .22, .04, .015, 1, 2), [dot, dot, dot, dot, whole, dot]), M(0xffffff, { map: panelTex, surface: 'enamel' })); panel.position.set(0, h - .34, fz0 - .005); body.add(panel);
    const drawer = new THREE.Mesh(roundBox(.36, .14, .05, .015), M(0xe9ecee, { surface: 'enamel' })); drawer.position.set(-w / 2 + .3, h - .3, fz0 + .01); body.add(drawer);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(.065, .065, .05, 24), M(0x8fb9cf, { surface: 'glossy' })); knob.rotation.x = Math.PI / 2; knob.position.set(kx, h - .29, fz0 + .03); body.add(knob);
    const led = new THREE.Mesh(new THREE.CircleGeometry(.018, 12), new THREE.MeshBasicMaterial({ color: 0x6ff0a0 })); led.position.set(.02, h - .29, fz0 + .02); body.add(led);
    // The round door swings open on its hinge when the cat lands: the drum and the clothes behind it.
    const wd = new THREE.Group(); wd.position.set(-.36, .5, fz0 + .01); body.add(wd);
    const ring = part(new THREE.TorusGeometry(.33, .06, 16, 44), M(0xc9cfd2, { surface: 'glossy' }), { w: .012 }); ring.position.set(.36, 0, 0); wd.add(ring);

    // The drum with its holes and the clothes tumbled in it (a pink shirt with its sleeve, a striped sock, a white
    // towel), one picture for every washer; it sloshes round when the cat lands.
    const wash = sharedTex('drum', () => canvasTex(256, 256, (c, W) => {
      const C = W / 2; c.fillStyle = '#6f7884'; c.fillRect(0, 0, W, W); c.fillStyle = '#58606b'; for (let a = 0; a < 6.28; a += .35) for (const rr2 of [60, 100]) { c.beginPath(); c.arc(C + Math.cos(a) * rr2, C + Math.sin(a) * rr2, 4, 0, 7); c.fill(); }
      const blob = (col, pts, line) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => i ? c.quadraticCurveTo((pts[i - 1][0] + x) / 2 + 8, (pts[i - 1][1] + y) / 2 - 6, x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); c.strokeStyle = line; c.lineWidth = 3; c.stroke(); };
      blob('#fff4e2', [[40, 150], [120, 120], [210, 160], [200, 220], [90, 230], [40, 200]], '#d9cdb8');
      c.strokeStyle = '#e2d6c0'; c.lineWidth = 3; for (const y of [165, 190]) { c.beginPath(); c.moveTo(60, y); c.quadraticCurveTo(130, y - 20, 195, y + 8); c.stroke(); }
      blob('#f28fb1', [[50, 70], [150, 40], [190, 90], [160, 140], [110, 150], [60, 120]], '#c9607f');
      blob('#f28fb1', [[150, 80], [230, 60], [235, 100], [170, 120]], '#c9607f');
      c.save(); c.translate(80, 110); c.rotate(-.5); c.fillStyle = '#8ecae6'; c.fillRect(0, 0, 90, 30); c.fillStyle = '#2f6f9f'; for (let x = 10; x < 90; x += 20) c.fillRect(x, 0, 8, 30); c.beginPath(); c.arc(90, 30, 22, -1.6, 1.6); c.fillStyle = '#8ecae6'; c.fill(); c.restore();
      c.globalCompositeOperation = 'destination-in'; c.beginPath(); c.arc(C, C, C - 2, 0, 7); c.fill();
    }));
    const clothes = new THREE.Mesh(new THREE.CircleGeometry(.3, 32), M(0xffffff, { map: wash, surface: 'fabric' })); clothes.position.set(0, .5, fz0 + .004); body.add(clothes);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(.3, 40), M(0x5aa7cf, { surface: 'glossy', transparent: true, opacity: .55 })); glass.position.set(.36, 0, .004); wd.add(glass);
    const shine = new THREE.Mesh(new THREE.CircleGeometry(.07, 20), flat(0xffffff, { transparent: true, opacity: .55 })); shine.position.set(.25, .12, .008); wd.add(shine);
    const hinge = new THREE.Mesh(roundBox(.06, .18, .05, .015), M(0xc9cfd2, { surface: 'glossy' })); hinge.position.set(-.36, .41, fz0 + .015); body.add(hinge);
    // A sock caught in the door seal, hanging out at the bottom.
    const sc = pick(r, [0xf2c14e, 0x9a6cc4, 0xe76f51]), sock = new THREE.Group(); sock.position.set(span(r, -.12, .12) + .36, -.33, .04); sock.rotation.z = span(r, -.4, .4); wd.add(sock);
    sock.add(part(merge([[new THREE.CapsuleGeometry(.032, .14, 4, 8), mat4(0, -.08, 0)], [new THREE.CapsuleGeometry(.03, .06, 4, 8), mat4(.04, -.17, .015, 0, 0, Math.PI / 2.4)]]), M(sc, { surface: 'fabric' }), { w: .005 }));
    const J = jiggles(); J.add(clothes, { axis: 'z', amp: .9, w: 5, k: 1.3 }); J.add(sock, { axis: 'z', amp: .25, w: 11, k: 3, delay: .05 });
    const D = popDoor(wd, 'y', -1.35, .7);
    contact(g, w, w);
    return { g, h, hit: { box: [w / 2, w / 2] }, moving: [clothes, wd], jolt: () => { J.jolt(); D.go(); }, tick: dt => { J.tick(dt); D.tick(dt); } };
  },
  // Suitcase: a painted skin with stitching along every edge, worn corners and travel stickers; zipper, straps
  // with buckles, wheels, a side handle and a luggage tag with a paw print that swings when the cat lands.
  maleta(r) {
    const g = new THREE.Group(), w = span(r, 1.4, 1.95), h = span(r, .6, .85), d = span(r, 1.0, 1.25);
    const col = pick(r, [0xef7558, 0x4f9bd6, 0xf2c14e, 0x6bbf8a]), base = '#' + new THREE.Color(col).getHexString();
    const body = new THREE.Group(); body.position.y = .07; g.add(body);
    const hb = h - .07, geo = softBox(w, hb, d, .13, 4, 4);
    deform(geo, (x, y, z) => { const ex = (2 * x / w) ** 2, ez = (2 * z / d) ** 2, mid = 1 - (2 * y / hb - 1) ** 2; return [0, 0, Math.sign(z) * .02 * mid * (1 - ex) * ez ** 3]; });
    const S = new Sheet(170), fx = S.rect(d, hb, 170, base), bx = S.rect(d, hb, 90, base), top = S.rect(w, d, 170, base), bot = S.rect(.1, .1, 40, base), fz = S.rect(w, hb, 170, base), bz = S.rect(w, hb, 90, base);
    const seam = 'rgba(40,20,10,.35)', thread = 'rgba(255,250,235,.55)';
    const edge = (c, W, H) => {
      stitches(c, [[.09, .09], [W - .09, .09], [W - .09, H - .09], [.09, H - .09], [.09, .09]], .018, .014, .007, thread);
      c.save(); c.strokeStyle = seam; c.lineWidth = .006; c.strokeRect(.075, .075, W - .15, H - .15); c.restore();
      c.save(); c.fillStyle = 'rgba(255,240,220,.22)'; for (const [x, y] of [[0, 0], [W, 0], [W, H], [0, H]]) { c.beginPath(); c.arc(x, y, .14, 0, 7); c.fill(); } c.restore();
      scuffs(c, r, W, H, 6, { light: 'rgba(255,245,230,.5)', dark: 'rgba(30,15,10,.18)' });
    };
    for (const f of [fx, bx, top, fz, bz]) S.on(f, edge);
    // The zipper runs round the four sides: a dark tape with little teeth.
    const zy = hb * .45;
    for (const f of [fx, bx, fz, bz]) S.on(f, (c, W) => {
      c.fillStyle = '#3d2a22'; c.fillRect(-.01, zy - .02, W + .02, .04);
      c.strokeStyle = '#a89a8a'; c.lineWidth = .01; c.setLineDash([.008, .008]); c.beginPath(); c.moveTo(0, zy); c.lineTo(W, zy); c.stroke(); c.setLineDash([]);
    });
    // Travel stickers on the front: a sun over the sea, mountains, a round «MX», a star; each with its white border.
    const sticker = (c, kind, x, y, s, tilt) => {
      c.save(); c.translate(x, y); c.rotate(tilt);
      const shape = () => { c.beginPath(); if (kind === 'mx' || kind === 'star') c.arc(0, 0, s / 2, 0, 7); else c.roundRect(-s * .65, -s * .42, s * 1.3, s * .84, s * .1); };
      c.fillStyle = '#fffaf0'; c.save(); c.scale(1.12, 1.12); shape(); c.fill(); c.restore(); shape(); c.save(); c.clip();
      if (kind === 'playa') { c.fillStyle = '#8ecae6'; c.fillRect(-s, -s, 2 * s, 2 * s); c.fillStyle = '#f2c14e'; c.beginPath(); c.arc(s * .25, -s * .05, s * .2, 0, 7); c.fill(); c.fillStyle = '#3d8fb5'; c.beginPath(); c.moveTo(-s, s * .12); for (let i = 0; i <= 8; i++) c.quadraticCurveTo(-s + (i + .5) * s / 4, s * (i % 2 ? .02 : .2), -s + (i + 1) * s / 4, s * .12); c.lineTo(s, s); c.lineTo(-s, s); c.fill(); print(c, 'PLAYA', 0, s * .3, s * .2, { col: '#fff' }); }
      else if (kind === 'sierra') { c.fillStyle = '#f6e3b4'; c.fillRect(-s, -s, 2 * s, 2 * s); c.fillStyle = '#4fae6a'; c.beginPath(); c.moveTo(-s, s * .3); c.lineTo(-s * .25, -s * .25); c.lineTo(s * .1, s * .05); c.lineTo(s * .4, -s * .2); c.lineTo(s, s * .3); c.lineTo(s, s); c.lineTo(-s, s); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-s * .38, -s * .12); c.lineTo(-s * .25, -s * .25); c.lineTo(-s * .12, -s * .12); c.fill(); print(c, 'SIERRA', 0, s * .3, s * .18, { col: '#2f4858' }); }
      else if (kind === 'mx') { c.fillStyle = '#fff6e0'; c.fillRect(-s, -s, 2 * s, 2 * s); c.strokeStyle = '#d9483b'; c.lineWidth = s * .08; c.beginPath(); c.arc(0, 0, s * .42, 0, 7); c.stroke(); print(c, 'MX', 0, s * .03, s * .32, { col: '#d9483b' }); }
      else { c.fillStyle = '#9a6cc4'; c.fillRect(-s, -s, 2 * s, 2 * s); c.fillStyle = '#f2c14e'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? s * .16 : s * .36; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.fill(); }
      c.restore(); c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = s * .02; c.save(); c.scale(1.12, 1.12); shape(); c.stroke(); c.restore();
      c.restore();
    };
    const kinds = ['playa', 'sierra', 'mx', 'star'].sort(() => r() - .5);
    S.on(fz, (c, W, H) => { sticker(c, kinds[0], W * .62, H * .36, .24, span(r, -.25, .25)); if (r() < .7) sticker(c, kinds[1], W * .5, H * .7, .2, span(r, -.3, .3)); });
    S.on(fx, (c, W, H) => { if (r() < .6) sticker(c, kinds[2], W * .25, H * .7, .2, span(r, -.3, .3)); });
    const tex = S.build(); boxUV(geo, [fx, bx, top, bot, fz, bz]);
    body.add(skinned(geo, tex, col, { surface: 'leather' }));
    const pull = part(roundBox(.05, .1, .02, .008), M(0xd9b35a, { surface: 'glossy' }), { w: .005 }); pull.position.set(-w * .18, hb * .55 - .05, d / 2 + .005); body.add(pull);
    for (const x of [-.32, .32].map(v => v * w)) { const st = new THREE.Mesh(roundBox(.12, hb + .02, d + .02, .03), M(0x6d3b2a, { surface: 'leather' })); st.position.set(x, -.01, 0); body.add(st); const buckle = new THREE.Mesh(roundBox(.13, .08, .03, .01), M(0xd9b35a, { surface: 'glossy' })); buckle.position.set(x, hb * .35, d / 2 + .02); body.add(buckle); }
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const wl = part(new THREE.CylinderGeometry(.06, .06, .05, 16), M(0x2f2a30)); wl.rotation.z = Math.PI / 2; wl.position.set(x * (w / 2 - .16), .06, z * (d / 2 - .16)); g.add(wl); }
    const handle = part(new THREE.TorusGeometry(.15, .04, 10, 24, Math.PI), M(0x3d2a22, { surface: 'leather' }), { w: .01 }); handle.position.set(w / 2 + .005, hb * .5, 0); handle.rotation.set(0, Math.PI / 2, -Math.PI / 2); body.add(handle);
    // The luggage tag hangs from the handle on its string, against the side; it swings along the side.
    const tag = new THREE.Group(); tag.position.set(w / 2 + .07, hb * .5 - .02, .1); body.add(tag);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .14, 5), M(0xf3e6c8)); str.position.y = -.07; tag.add(str);
    const whole = { uv: [0, 0, 1, 1] }, cg = boxUV(softBox(.012, .16, .11, .005, 1, 1), [whole, whole, whole, whole, whole, whole]);
    const card = part(cg, M(0xffffff, { map: tagTex() }), { w: .005 }); card.position.y = -.22; tag.add(card);
    const J = jiggles(); J.add(tag, { axis: 'x', amp: .45, w: 9, k: 2.2, delay: .03 });
    contact(g, w, d);
    return { g, h, hit: { box: [w / 2, d / 2] }, moving: [tag], jolt: () => J.jolt(), tick: dt => J.tick(dt) };
  },
  // A stack of books, all on one painted sheet: spines with gold titles and bands toward the camera, page edges
  // tucked a little inside the covers, a framed cover on top (sometimes with a mug ring), a paper slip marking a
  // page, and a ribbon hanging from the top book that swings when the cat lands.
  libros(r) {
    const g = new THREE.Group(); let y = 0;
    const cols = [0x3d8fb5, 0xf2c14e, 0x9a6cc4, 0x4fae6a, 0xe76f51, 0x2f4858, 0xb5523b, 0x2f6f5f];
    const titles = ['RECETAS', 'POEMAS', 'ATLAS', 'CUENTOS', 'HISTORIA', 'GATOS', 'JARDÍN', 'MAPAS', 'ARTE', 'DICCIONARIO', 'ESTRELLAS', 'NOVELA'];
    const n = 3 + Math.floor(r() * 4), S = new Sheet(190), books = [];
    for (let i = 0; i < n; i++) {
      const w = span(r, 1.2, 1.6), t = span(r, .16, .3), d = span(r, .85, 1.1), col = pick(r, cols), top = i === n - 1;
      const hexs = '#' + new THREE.Color(col).getHexString(), paper = '#fbf3df';
      const R = { spine: S.rect(w, t, 190, hexs), px: S.rect(d, t, 120, paper), nx: S.rect(d, t, 60, paper), back: S.rect(w, t, 60, paper),
        cover: top ? S.rect(w, d, 170, hexs) : S.rect(.1, .1, 30, hexs), under: S.rect(.1, .1, 30, hexs) };
      const kind = r() < .3 ? 'label' : 'gold', title = pick(r, titles), cc = new THREE.Color(col), gold = cc.r * .3 + cc.g * .59 + cc.b * .11 > .6 ? '#3a2f55' : '#e8c766'; // foil that reads on light covers too
      // Pages: cream with fine lines, the cover's edge above and below.
      const pages = (c, W, H) => {
        c.strokeStyle = 'rgba(150,120,80,.35)'; c.lineWidth = .004; for (let yy = .03; yy < H - .02; yy += .014) { c.beginPath(); c.moveTo(0, yy); c.lineTo(W, yy + (r() - .5) * .004); c.stroke(); }
        c.fillStyle = hexs; c.fillRect(-.01, -.01, W + .02, .03); c.fillRect(-.01, H - .02, W + .02, .03);
      };
      S.on(R.px, pages).on(R.nx, pages).on(R.back, pages);
      S.on(R.spine, (c, W, H) => {
        c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(-.01, 0, W + .02, .018); c.fillRect(-.01, H - .018, W + .02, .02);
        if (kind === 'gold') { c.fillStyle = gold; for (const x of [.1, .14, W - .14, W - .1]) c.fillRect(x - .008, .02, .016, H - .04); print(c, title, W / 2, H / 2 + .004, Math.min(H * .5, .12), { col: gold }); }
        else { c.fillStyle = '#fff6e0'; c.beginPath(); c.roundRect(W * .3, H * .2, W * .4, H * .6, .02); c.fill(); marker(c, r, title.toLowerCase(), W / 2, H / 2 + .004, Math.min(H * .42, .1), { weight: 600 }); }
      });
      if (top) S.on(R.cover, (c, W, H) => {
        c.strokeStyle = gold; c.lineWidth = .014; c.strokeRect(.09, .09, W - .18, H - .18); c.lineWidth = .006; c.strokeRect(.12, .12, W - .24, H - .24);
        c.fillStyle = gold; c.beginPath(); c.arc(W / 2, H / 2, .1, 0, 7); c.fill(); c.fillStyle = hexs; c.beginPath(); c.arc(W / 2, H / 2, .07, 0, 7); c.fill();
        c.fillStyle = gold; c.beginPath(); c.ellipse(W / 2, H / 2 + .012, .022, .018, 0, 0, 7); c.fill(); for (const [x, yy] of [[-.024, -.018], [-.008, -.03], [.008, -.03], [.024, -.018]]) { c.beginPath(); c.arc(W / 2 + x, H / 2 + yy, .009, 0, 7); c.fill(); }
        if (r() < .45) ring(c, r, W * span(r, .25, .75), H * span(r, .25, .7), .09);
        scuffs(c, r, W, H, 5, { light: 'rgba(255,255,255,.3)', low: false });
      });
      const geo = softBox(w, t, d, .03, 2, 2);
      // Pages sit a little inside the covers on the three open sides.
      deform(geo, (x, yy, z, f) => (f === 0 || f === 1 || f === 5) && yy > .025 && yy < t - .025 ? (f === 0 ? [-.014, 0, 0] : f === 1 ? [.014, 0, 0] : [0, 0, .014]) : null);
      books.push({ geo, R, w, t, d, y, rot: span(r, -.14, .14), col });
      y += t;
    }
    const tex = S.build(), m = M(0xffffff, { map: tex, surface: 'fabric' });
    let topB = null;
    for (const b of books) {
      boxUV(b.geo, [b.R.px, b.R.nx, b.R.cover, b.R.under, b.R.spine, b.R.back]);
      const bk = new THREE.Group(); bk.position.y = b.y; bk.rotation.y = b.rot; g.add(bk);
      const mesh = part(b.geo, m); mesh.userData.ink.material.uniforms.c.value.set(b.col).multiplyScalar(.3).lerp(new THREE.Color(0x1d1238), .4); bk.add(mesh); topB = bk;
    }
    // A paper slip sticking out of a book in the middle.
    if (n > 3) { const b = books[1 + Math.floor(r() * (n - 2))], slip = new THREE.Mesh(new THREE.BoxGeometry(.14, .006, .07), M(pick(r, [0xfff3a8, 0xffc8d8, 0xffffff]))); slip.position.set(b.w / 2 + .02, b.y + b.t * .5, span(r, -.2, .2)); slip.rotation.y = b.rot; g.add(slip); }
    // The ribbon hangs out of the top book's page edge (the side you see) and swings on landing.
    const tb = books[n - 1], rib = new THREE.Group(); rib.position.set(tb.w / 2 - .02, tb.t - .03, span(r, -.15, .2)); topB.add(rib);
    const ribM = part(roundBox(.014, .34, .075, .006), M(pick(r, [0xd9483b, 0xf2c14e, 0x2f6f9f, 0xf28fb1]), { surface: 'fabric' }), { w: .005 }); ribM.position.set(.03, -.33, 0); ribM.rotation.z = .1; rib.add(ribM);
    const J = jiggles(); J.add(rib, { axis: 'x', amp: .35, w: 10, k: 2.4, delay: .04 });
    contact(g, 1.5, 1.1);
    return { g, h: y, hit: { box: [tb.w / 2, tb.d / 2] }, moving: [rib], jolt: () => J.jolt(), tick: dt => J.tick(dt) };
  },
  // Floor pouf in chunky knit: V stitches in rows (painted, one texture per colour for every pouf), raised seams,
  // piping and a button on top, and a few lilac hairs: the cat naps here.
  puff(r) {
    const g = new THREE.Group(), rr = span(r, .62, .92), h = span(r, .5, .8);
    const col = pick(r, [[0xf28fb1, 0xd8698f], [0x8ecae6, 0x5fa3c4], [0xf4d35e, 0xd9b030]]);
    // Picture: the bottom 75% is the knit side (chunky V stitches, a seam every tenth), the top 25% the smooth top,
    // gathered toward the button. The UVs below put the side and the top exactly there.
    const knit = sharedTex('knit2' + col[0], () => canvasTex(512, 256, (c, W, H) => {
      const a = '#' + new THREE.Color(col[0]).getHexString(), b = '#' + new THREE.Color(col[1]).getHexString();
      c.fillStyle = a; c.fillRect(0, 0, W, H); c.lineCap = 'round';
      const y0 = H * .25;
      for (let y = y0 + 6; y < H + 12; y += 14) for (let x = 0; x < W; x += 512 / 30) {
        c.strokeStyle = b; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 2.5, y); c.lineTo(x + 8.5, y + 8); c.lineTo(x + 14.5, y); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + 3.5, y - 1.5); c.lineTo(x + 8.5, y + 4.5); c.stroke();
      }
      // Soft gathers toward the button: a gentle darkening near the centre, no hard lines.
      const gr = c.createLinearGradient(0, 0, 0, y0); gr.addColorStop(0, 'rgba(0,0,0,.16)'); gr.addColorStop(.5, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, y0);
      // A few cat hairs on the top.
      c.strokeStyle = 'rgba(190,180,245,.7)'; c.lineWidth = 1.2; const rr2 = seeded(7);
      for (let i = 0; i < 14; i++) { const x = rr2() * W, y = H * (.06 + rr2() * .15), a2 = rr2() * 6.28, L = 5 + rr2() * 5; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a2) * L, y + Math.sin(a2) * L * .5, x + Math.cos(a2 + .6) * L * 1.3, y + Math.sin(a2 + .6) * L * .6); c.stroke(); }
    }));
    knit.wrapS = THREE.RepeatWrapping;
    // A pillowy profile: rounded foot, sides that bulge out a little, a soft shoulder and a top domed to the button.
    const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(rr * .8, 0), new THREE.Vector2(rr * .9, .025)], sh = h - .11;
    for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(rr * (.93 + .07 * Math.sin(Math.PI * t)), .06 + t * (sh - .06))); }
    for (let i = 1; i <= 6; i++) { const a = i / 6 * Math.PI / 2; pts.push(new THREE.Vector2(rr * .93 - .1 * (1 - Math.cos(a)) - rr * .03 * Math.sin(a), sh + .085 * Math.sin(a))); }
    for (let i = 1; i <= 6; i++) { const t = i / 6, rad = (rr * .8) * (1 - t); pts.push(new THREE.Vector2(Math.max(rad, .001), h - .025 * (1 - t) * (1 - t) - .0)); }
    const lg = new THREE.LatheGeometry(pts, 56), P = lg.attributes.position, UV = lg.attributes.uv;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), rad = Math.hypot(x, z);
      UV.setY(i, y >= sh + .084 ? 1 - .25 * Math.min(1, rad / (rr * .9 - .1)) : .75 * Math.min(1, y / (sh + .084)));
    }
    UV.needsUpdate = true; lg.computeVertexNormals();
    const body = part(lg, M(0xffffff, { map: knit, surface: 'knit' }));
    body.userData.ink.material.uniforms.c.value.set(col[0]).multiplyScalar(.3).lerp(new THREE.Color(0x1d1238), .4); g.add(body);
    // Piping on the shoulder, and the button sunk into the top.
    const pipe = new THREE.Mesh(new THREE.TorusGeometry(rr * .9 - .1, .03, 8, 56), M(col[1], { surface: 'fabric' })); pipe.rotation.x = Math.PI / 2; pipe.position.y = sh + .085; g.add(pipe);
    const btn = part(new THREE.SphereGeometry(.07, 16, 12), M(col[1], { surface: 'fabric' }), { w: .008 }); btn.scale.y = .5; btn.position.y = h - .01; g.add(btn);
    contact(g, rr * 2, rr * 2, true);
    return { g, h, hit: { r: rr - .02 } };
  },
  // Tall stool with a small round seat: the hard one.
  banco(r) {
    const g = new THREE.Group(), rr = span(r, .42, .55), h = span(r, 1.15, 1.45);
    const wood = M(0xc98a4b, { surface: 'leather' });
    // The seat shows its wood: growth rings on top (rings round the centre are rows of the picture), grain down
    // the edge. One picture for every stool.
    const grain = sharedTex('stoolseat', () => canvasTex(256, 256, (c, W, H) => {
      c.fillStyle = '#e9b872'; c.fillRect(0, 0, W, H); const rr2 = seeded(3);
      c.strokeStyle = 'rgba(150,90,40,.35)'; c.lineWidth = 2; for (let y = 10; y < H * .42; y += 7 + rr2() * 9) { c.beginPath(); for (let x = 0; x <= W; x += 8) c.lineTo(x, y + Math.sin(x / W * 6.283 * 3 + y) * 2.5); c.stroke(); }
      c.strokeStyle = 'rgba(150,90,40,.25)'; c.lineWidth = 1.5; for (let x = 0; x < W; x += 6 + rr2() * 10) { c.beginPath(); c.moveTo(x, H * .45); c.lineTo(x + rr2() * 4 - 2, H); c.stroke(); }
      c.fillStyle = 'rgba(120,70,30,.5)'; c.beginPath(); c.ellipse(W * .3, H * .2, 6, 3, 0, 0, 7); c.fill();
    }));
    grain.wrapS = THREE.RepeatWrapping;
    const seat = part(latheUV(roundCyl(rr, .14, .06)), M(0xffffff, { map: grain, surface: 'leather' })); seat.userData.ink.material.uniforms.c.value.set(0xe9b872).multiplyScalar(.3).lerp(new THREE.Color(0x1d1238), .4); seat.position.y = h - .14; g.add(seat);
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2 + .5, leg = part(new THREE.CylinderGeometry(.045, .055, h - .12, 10), wood);
      leg.position.set(Math.cos(a) * rr * .62, (h - .12) / 2, Math.sin(a) * rr * .62); leg.rotation.set(Math.sin(a) * -.08, 0, Math.cos(a) * .08); g.add(leg);
      contact(g, .17, .17, true).position.set(Math.cos(a) * rr * .66, .004, Math.sin(a) * rr * .66);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr * .6, .025, 8, 32), wood); ring.rotation.x = Math.PI / 2; ring.position.y = h * .35; g.add(ring);
    // Claw marks on the leg you see: the cat has been here.
    const la = 2 / 3 * Math.PI * 2 + .5, claws = merge([0, 1, 2].map(i => [new THREE.BoxGeometry(.008, .16, .006), mat4(Math.cos(la) * rr * .62 + .052, h * .55 + i * .012, Math.sin(la) * rr * .62 + (i - 1) * .022, 0, -la, Math.cos(la) * .08)]));
    g.add(new THREE.Mesh(claws, M(0x8a5a2b)));
    return { g, h, hit: { r: rr } };
  },
  // Laundry basket with folded towels on top.
  canasta(r) {
    const g = new THREE.Group(), rr = span(r, .7, .85), h = span(r, .65, .85);
    // Woven wicker (18 dic 2026): rows of reeds going in and out, the stakes showing between them.
    const wick = sharedTex('wicker', () => { const t = canvasTex(256, 128, (c, W, H) => {
      c.fillStyle = '#b98f5c'; c.fillRect(0, 0, W, H);
      for (let y = 0, row = 0; y < H; y += 16, row++) for (let x = (row % 2) * 16; x < W + 16; x += 32) {
        const gr = c.createLinearGradient(0, y, 0, y + 14); gr.addColorStop(0, '#e9cf9f'); gr.addColorStop(.5, '#d9b47c'); gr.addColorStop(1, '#a87d4c'); c.fillStyle = gr;
        c.beginPath(); c.roundRect(x - 13, y + 1, 26, 13, 6); c.fill(); }
      c.fillStyle = 'rgba(90,55,25,.35)'; for (let x = 0; x < W; x += 16) c.fillRect(x - 1, 0, 2, H);
    }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 5); return t; });
    g.add(part(latheUV(roundCyl(rr, h - .12, .1, 40, rr * 1.06)), M(0xffffff, { map: wick, surface: 'knit' }), { w: .012 }));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(rr * 1.04, .05, 10, 44), M(0xc9a370, { surface: 'leather' })); rim.rotation.x = Math.PI / 2; rim.position.y = h - .13; g.add(rim);
    // The clothes are the soft part (not the basket): they sit in their own group, squashed from the bottom.
    const y0 = h - .16, clothes = new THREE.Group(); clothes.position.y = y0; g.add(clothes);
    // Folded towels: terry with a woven band near each end, one sheet for the three.
    let y = y0; const TS = new Sheet(110), tws = [];
    for (let i = 0; i < 3; i++) { const c = folded(TS, r, rr * 1.25 - i * .06, .11, rr * .95 - i * .04, 'towel'); c.rotateY(span(r, -.2, .2)); c.translate(0, y - y0, 0); tws.push(c); y += .095; }
    const ttex = TS.build(); for (const c of tws) c.userData.lay();
    const towels = skinned(merge(tws.map(c => [c, new THREE.Matrix4()])), ttex, 0x8ecae6, { surface: 'fabric' }); tws.forEach(c => c.dispose()); towels.userData.ink.material.uniforms.w.value = .008; clothes.add(towels);
    // A sock hung over the rim on the right, so you see it side on; it swings when the cat lands.
    const sk = new THREE.Group(); const sa = 1.4; sk.position.set(Math.sin(sa) * rr * 1.02, h - .1, Math.cos(sa) * rr * 1.02); sk.rotation.y = sa; g.add(sk);
    // Flat like cloth (a round tube read as a cat's tail), striped, with its heel and toe in another colour.
    const [sa1, sa2] = pick(r, [['#f28fb1', '#ffffff'], ['#8ecae6', '#2f6f9f'], ['#f2c14e', '#e76f51'], ['#ffffff', '#9a6cc4']]);
    const sockT = sharedTex('sock' + sa1, () => canvasTex(64, 128, (c, W, H) => {
      c.fillStyle = sa1; c.fillRect(0, 0, W, H); c.fillStyle = sa2; for (let y = 22; y < H * .7; y += 18) c.fillRect(0, y, W, 8);
      c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, 14); c.fillStyle = 'rgba(0,0,0,.12)'; for (let x = 3; x < W; x += 6) c.fillRect(x, 0, 2, 14);
    }));
    const sh = new THREE.Shape(); sh.moveTo(-.055, .06); sh.lineTo(.055, .06); sh.lineTo(.055, -.2); sh.quadraticCurveTo(.06, -.27, .13, -.27); sh.lineTo(.2, -.27); sh.quadraticCurveTo(.25, -.27, .25, -.31); sh.quadraticCurveTo(.25, -.35, .2, -.35);
    sh.lineTo(.0, -.35); sh.quadraticCurveTo(-.06, -.35, -.06, -.28); sh.closePath();
    const sg = new THREE.ExtrudeGeometry(sh, { depth: .025, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelSegments: 2, curveSegments: 6 });
    const sp = sg.attributes.position, su = sg.attributes.uv; for (let i = 0; i < sp.count; i++) su.setXY(i, (sp.getX(i) + .07) / .33 * .5 + .25, (sp.getY(i) + .36) / .43);
    sg.rotateY(-Math.PI / 2); sg.translate(.0, 0, .03); sg.computeVertexNormals();
    const sock = part(sg, M(0xffffff, { map: sockT, surface: 'fabric' }), { w: .006 }); sock.userData.ink.material.uniforms.c.value.set(sa1).multiplyScalar(.35).lerp(new THREE.Color(0x1d1238), .4); sk.add(sock);
    const heel = part(merge([[new THREE.SphereGeometry(.045, 10, 8), mat4(-.012, -.31, -.01, 0, 0, 0, .55, 1, 1)], [new THREE.SphereGeometry(.045, 10, 8), mat4(-.012, -.31, .265, 0, 0, 0, .55, 1, 1)]]), M(new THREE.Color(sa2).getHex(), { surface: 'fabric' }), { w: .005 }); sk.add(heel);
    // The cuff folds over the rim into the basket.
    const cuff = part(roundBox(.03, .02, .1, .008), M(0xfffaf0, { surface: 'fabric' }), { w: .005 }); cuff.position.set(0, .055, -.02); sk.add(cuff);
    const J = jiggles(); J.add(sk, { axis: 'x', amp: .25, w: 8, k: 2.4, delay: .04 });
    contact(g, rr * 2, rr * 2, true);
    // The whole top counts: towels in the middle, the rim around them (lower).
    const ty = y + .01, rimY = h - .08;
    // Landing sinks the clothes with a soft bounce; they stay pressed down while the cat is on them and puff back
    // up when it leaves. The feet follow the clothes (top), the rim stays where it is.
    let sq = 1, v = 0;
    const p = { g, h: ty, hit: { r: rr * 1.06 }, ridden: false, moving: [sk, clothes],
      top: (x = 0, z = 0) => (Math.abs(x) < rr * .62 && Math.abs(z) < rr * .48 ? y0 + (ty - y0) * sq : rimY),
      jolt: () => { J.jolt(); v -= 3.2; },
      tick: dt => {
        J.tick(dt);
        const goal = p.ridden ? .62 : 1; v += ((goal - sq) * 90 - v * 9) * Math.min(dt, .05); sq = Math.max(.35, sq + v * Math.min(dt, .05));
        clothes.scale.set(1 + (1 - sq) * .12, sq, 1 + (1 - sq) * .12);
      } };
    return p;
  },
};
/* ---------- Mercado ---------- */
const beansTex = (base, dots) => canvasTex(256, 256, (c, w) => {
  c.fillStyle = base; c.fillRect(0, 0, w, w);
  for (let i = 0; i < 900; i++) { c.fillStyle = dots[i % dots.length]; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * w, 5, 3.4, Math.random() * 3, 0, 7); c.fill(); }
});
const stripesTex = (a, b, n = 9) => canvasTex(256, 128, (c, w, h) => {
  c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = b;
  for (let i = 0; i < n; i++) { const x = i / n * w; c.beginPath(); c.moveTo(x, 0); for (let y = 0; y <= h; y += 8) c.lineTo(x + Math.sin(y * .15 + i) * 4 + w / n * .45, y); for (let y = h; y >= 0; y -= 8) c.lineTo(x + Math.sin(y * .15 + i) * 4, y); c.fill(); }
});
Object.assign(PROPS, {
  // A big watermelon lying down. Round on top: land in the middle.
  sandia(r) {
    const g = new THREE.Group(), rx = span(r, .7, .88), ry = span(r, .48, .56), rz = span(r, .56, .66);
    // Poles on the long axis so the stripes run end to end.
    const geo = new THREE.SphereGeometry(1, 40, 28); geo.rotateZ(Math.PI / 2);
    const m = part(geo, M(0xffffff, { map: stripesTex('#5fae4a', '#2f6e2c') }));
    m.scale.set(rx, ry, rz); m.position.y = ry * .94; g.add(m);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(.02, .03, .08, 8), M(0x6b4424)); stem.position.set(rx * .98, ry * .94, 0); stem.rotation.z = Math.PI / 2; g.add(stem);
    contact(g, rx * 1.3, rz * 1.3, true);
    // Round top: the cat stands on the curve, lower toward the sides.
    return { g, h: ry * 1.88, hit: { ell: [rx * .78, rz * .78] }, foot: [rx, rz], top: (x = 0, z = 0) => ry * .94 * (1 + Math.sqrt(Math.max(0, 1 - (x / rx) ** 2 - (z / rz) ** 2))) };
  },
  // Market scale: red base, a dial with a needle, a steel pan on top.
  bascula(r) {
    const g = new THREE.Group(), h = span(r, 1.0, 1.2), pr = span(r, .52, .62);
    const red = M(0xd9483b, { surface: 'enamel' });
    g.add(part(roundBox(.85, .22, .7, .08), red));
    const col = part(roundBox(.32, h - .4, .3, .06), red); col.position.y = .2; g.add(col);
    const head = part(new THREE.CylinderGeometry(.27, .27, .16, 36), red); head.rotation.x = Math.PI / 2; head.position.set(0, h - .38, .08); g.add(head);
    const dial = canvasTex(256, 256, (c, w) => {
      c.fillStyle = '#fff8e8'; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill(); c.strokeStyle = '#2b2118'; c.lineWidth = 4;
      for (let i = 0; i <= 10; i++) { const a = Math.PI * (.8 + i * .14); c.beginPath(); c.moveTo(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96); c.lineTo(128 + Math.cos(a) * (i % 5 ? 108 : 116), 128 + Math.sin(a) * (i % 5 ? 108 : 116)); c.stroke(); }
      c.fillStyle = '#2b2118'; c.font = '800 34px "Baloo 2"'; c.textAlign = 'center'; c.fillText('kg', 128, 190);
      c.strokeStyle = '#d9483b'; c.lineWidth = 7; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.cos(-1.1) * 90, 128 + Math.sin(-1.1) * 90); c.stroke();
    });
    g.add(decal(dial, .42, .42, V(0, h - .38, .165)));
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .12, 10), M(0xb7c0c6, { surface: 'glossy' })); neck.position.y = h - .2; g.add(neck);
    const pan = part(roundCyl(pr, .1, .05, 40, pr * 1.08), M(0xc9d2d8, { surface: 'glossy' })); pan.position.y = h - .12; g.add(pan);
    contact(g, .9, .8);
    return { g, h: h - .02, hit: { r: pr * 1.06 }, foot: [.45, .38] };
  },

/* ---------- Calle ---------- */
  // Blue plastic drum with ridges.
  tambo(r) {
    const g = new THREE.Group(), rr = span(r, .5, .6), h = span(r, 1.05, 1.3);
    const m = M(0x2f6fc2, { surface: 'enamel' });
    g.add(part(roundCyl(rr, h, .07, 40), m));
    for (const f of [.33, .66]) { const rib = new THREE.Mesh(new THREE.TorusGeometry(rr, .04, 8, 40), m); rib.rotation.x = Math.PI / 2; rib.position.y = h * f; g.add(rib); }
    for (const x of [-.18, .2]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .03, 16), M(0x1d4f94)); cap.position.set(x * rr * 2, h + .01, -.12); g.add(cap); }
    contact(g, rr * 2, rr * 2, true);
    return { g, h, hit: { r: rr } };
  },
  // One to three old tires stacked flat.
  llantas(r) {
    const g = new THREE.Group(), n = 1 + Math.floor(r() * 3), R = span(r, .62, .72), t = .17;
    // Lighter rubber grey so the cel tones read; a white-wall stripe on the side of each tire.
    const rub = M(0x4a4852, { surface: 'leather' }), wall = M(0xe8e4dc);
    for (let i = 0; i < n; i++) {
      const tr = part(new THREE.TorusGeometry(R - t, t, 14, 40), rub); tr.rotation.x = Math.PI / 2; tr.scale.z = 1.25; tr.position.set(span(r, -.05, .05), t * 1.25 + i * t * 2.4, span(r, -.05, .05)); g.add(tr);
      const ww = new THREE.Mesh(new THREE.TorusGeometry(R - t * .2, .022, 6, 48), wall); ww.rotation.x = Math.PI / 2; ww.position.copy(tr.position); g.add(ww);
    }
    const hole = new THREE.Mesh(new THREE.CircleGeometry(R - 2 * t, 24), M(0x1a1a1f)); hole.rotation.x = -Math.PI / 2; hole.position.y = .02; g.add(hole);
    contact(g, R * 2, R * 2, true);
    return { g, h: n * t * 2.4 + .02, hit: { r: R } };
  },
});

/* ---------- helpers for the detailed pieces ---------- */
// Many small parts (fruit, chiles, bottles, grass) merged into one mesh: one draw call, one outline.
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3();
export function merge(list) {
  const pos = [], nor = [], uv = [], idx = []; let off = 0;
  for (const [g0, m] of list) {
    const g = g0.clone().applyMatrix4(m), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + off); else for (let i = 0; i < p.count; i++) idx.push(i + off);
    off += p.count; g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); out.setIndex(idx);
  return out;
}
const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
const darker = (c, k = .72) => new THREE.Color(c).multiplyScalar(k).getHex();
// Push a lathe/cylinder's vertices out radially with f(angle, y) -> extra radius.
function bulge(g, f) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 1e-4) continue; const a = Math.atan2(x, z), k = (r + f(a, y, r)) / r; p.setXYZ(i, x * k, y, z * k); }
  g.computeVertexNormals(); return g;
}
// A label that wraps around a round body (an open cylinder strip facing +z).
function wrapLabel(tex, r, h, y, arc = 1.1) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24, 1, true, -arc / 2, arc), flat(0xffffff, { map: tex, transparent: true }));
  m.position.y = y; return m;
}
const stencil = (text, col, bg = null, w = 256, h = 128) => canvasTex(w, h, (c) => {
  if (bg) { c.fillStyle = bg; c.beginPath(); c.roundRect(6, 10, w - 12, h - 20, 18); c.fill(); }
  c.fillStyle = col; c.font = `800 ${h * .42}px "Baloo 2", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 4);
  // Stencil gaps: thin vertical cuts across the letters.
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; for (let x = w * .18; x < w * .85; x += w * .135) c.fillRect(x, h * .3, 3, h * .42);
});
// Rounded panel with holes cut through, standing in the XY plane (thickness along z).
function holedPanel(w, h, t, holes) {
  const s = new THREE.Shape(); const rr = .03;
  s.moveTo(-w / 2 + rr, 0); s.lineTo(w / 2 - rr, 0); s.quadraticCurveTo(w / 2, 0, w / 2, rr); s.lineTo(w / 2, h - rr); s.quadraticCurveTo(w / 2, h, w / 2 - rr, h); s.lineTo(-w / 2 + rr, h); s.quadraticCurveTo(-w / 2, h, -w / 2, h - rr); s.lineTo(-w / 2, rr); s.quadraticCurveTo(-w / 2, 0, -w / 2 + rr, 0);
  for (const [cx, cy, hw, hh] of holes) { const p = new THREE.Path(), q = Math.min(hw, hh) * .4; p.moveTo(cx - hw + q, cy - hh); p.lineTo(cx + hw - q, cy - hh); p.quadraticCurveTo(cx + hw, cy - hh, cx + hw, cy - hh + q); p.lineTo(cx + hw, cy + hh - q); p.quadraticCurveTo(cx + hw, cy + hh, cx + hw - q, cy + hh); p.lineTo(cx - hw + q, cy + hh); p.quadraticCurveTo(cx - hw, cy + hh, cx - hw, cy + hh - q); p.lineTo(cx - hw, cy - hh + q); p.quadraticCurveTo(cx - hw, cy - hh, cx - hw + q, cy - hh); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -t / 2); g.computeVertexNormals(); return g;
}

Object.assign(PROPS, {
  // Wooden slat crate: gaps between the boards, thick corner posts, a printed label,
  // and a dome of fruit with stems and leaves (one kind per crate).
  huacal(r) {
    const g = new THREE.Group(), w = span(r, 1.1, 1.4), d = span(r, .85, 1.05), h = span(r, .55, .72);
    const wc = pick(r, [0xe6b97c, 0xdcaa68]), wood = M(wc), post = M(darker(wc, .85)), inside = M(0x6b4424);
    const box = new THREE.Mesh(roundBox(w - .08, h - .04, d - .08, .02), inside); g.add(box);
    const sh = h * .25, ys = [.03, h * .375, h - sh];
    for (const y of ys) {
      for (const z of [-1, 1]) { const sl = part(roundBox(w - .06, sh, .045, .016), wood); sl.position.set(0, y, z * (d / 2 - .02)); g.add(sl); }
      for (const x of [-1, 1]) { const sl = part(roundBox(.045, sh, d - .06, .016), wood); sl.position.set(x * (w / 2 - .02), y, 0); g.add(sl); }
    }
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const pp = part(roundBox(.1, h + .04, .1, .025), post); pp.position.set(x * (w / 2 - .03), 0, z * (d / 2 - .03)); g.add(pp); }
    // Label on the front boards.
    const kind = pick(r, [
      { name: 'NARANJA', col: 0xf28c28, ink: '#e0661c', fr: .125, sy: .92, leaf: .35 },
      { name: 'JITOMATE', col: 0xe3402f, ink: '#c2312a', fr: .12, sy: .82, calyx: true },
      { name: 'LIMÓN', col: 0x86c440, ink: '#3f8f3a', fr: .095, sy: 1.05, leaf: .2 },
    ]);
    g.add(decal(stencil(kind.name, kind.ink, '#fff6e0'), Math.min(.62, w * .5), .27, V(0, h * .5, d / 2 + .004)));
    // Fruit dome.
    const fruit = [], stems = [], fg = new THREE.SphereGeometry(kind.fr, 14, 10);
    const step = kind.fr * 1.85, rows = [];
    for (let x = -w / 2 + .1 + kind.fr; x <= w / 2 - .1 - kind.fr + 1e-3; x += step) for (let z = -d / 2 + .1 + kind.fr; z <= d / 2 - .1 - kind.fr + 1e-3; z += step) rows.push([x, z]);
    for (const [x, z] of rows) {
      const dome = (1 - (2 * x / w) ** 2) * (1 - (2 * z / d) ** 2);
      const y = h - .04 + kind.fr * .7 + dome * .14 + span(r, -.01, .02);
      const px = x + span(r, -.02, .02), pz = z + span(r, -.02, .02);
      fruit.push([fg, mat4(px, y, pz, r(), r() * 6, r(), 1, kind.sy, 1)]);
      const top = y + kind.fr * kind.sy;
      if (kind.calyx) for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; stems.push([new THREE.ConeGeometry(.018, .07, 4), mat4(px + Math.sin(a) * .03, top - .005, pz + Math.cos(a) * .03, Math.cos(a) * 1.3, 0, -Math.sin(a) * 1.3)]); }
      else { stems.push([new THREE.CylinderGeometry(.008, .012, .04, 5), mat4(px, top + .01, pz)]); if (r() < kind.leaf) stems.push([new THREE.SphereGeometry(.05, 8, 6), mat4(px + .03, top + .01, pz, 0, r() * 6, .3, 1, .22, .55)]); }
    }
    for (let k = 0; k < 2; k++) { const [x, z] = rows[Math.floor(r() * rows.length)]; fruit.push([fg, mat4(x * .5 + span(r, -.05, .05), h + kind.fr * 1.6 + .1, z * .5, r(), r(), r(), 1, kind.sy, 1)]); }
    g.add(part(merge(fruit), M(kind.col, { surface: 'glossy' }), { w: .007 }));
    g.add(part(merge(stems), M(0x3f8f3a), { line: false }));
    contact(g, w, d);
    // Fruit mound in the middle, the boards around it.
    const fy = (x, z) => h - .04 + kind.fr * (.7 + kind.sy) + .14 * Math.max(0, (1 - (2 * x / w) ** 2) * (1 - (2 * z / d) ** 2));
    return { g, h: fy(0, 0), hit: { box: [w / 2, d / 2] }, top: (x = 0, z = 0) => (Math.abs(x) < w / 2 - .1 && Math.abs(z) < d / 2 - .1 ? fy(x, z) : h + .02) };
  },
  // Burlap sack: lumpy and wrinkled, cuff rolled down with folds, a stencil stamp on the side,
  // a heap of beans or corn and a metal scoop stuck in it.
  costal(r) {
    const g = new THREE.Group(), rr = span(r, .5, .6), h = span(r, 1.0, 1.2);
    const sackC = 0xd7b47c, sack = M(sackC, { surface: 'fabric' });
    const prof = [V(0, 0, 0)]; for (let i = 0; i <= 14; i++) { const t = i / 14; prof.push(new THREE.Vector2(rr * (.9 + .12 * Math.sin(Math.min(1, t * 1.1) * Math.PI) - .06 * t * t), t * h)); }
    const body = bulge(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p.x, p.y)), 56, 0, Math.PI * 2), (a, y) => {
      const t = y / h; return (Math.sin(a * 5 + t * 4) * .018 + Math.sin(a * 11 + t * 9 + 1) * .009) * Math.sin(Math.min(1, t * 1.2) * Math.PI) - (t > .85 ? Math.abs(Math.sin(a * 9)) * .02 : 0);
    });
    g.add(part(body, sack));
    const top = rr * (.9 + .12 * Math.sin(Math.min(1, 1.1) * Math.PI) - .06);
    // Rolled cuff: a fat ring with folds.
    const cuff = bulge(new THREE.LatheGeometry([...Array(13)].map((_, i) => { const a = i / 12 * Math.PI * 2; return new THREE.Vector2(top + .02 + Math.cos(a) * .075, h - .02 + Math.sin(a) * .06); }), 56), (a) => Math.sin(a * 8) * .016);
    g.add(part(cuff, M(darker(sackC, .9), { surface: 'fabric' })));
    // Stamp around the front.
    const corn = r() < .4;
    g.add(wrapLabel(stencil(corn ? 'MAÍZ' : 'FRIJOL', '#8a3a2a'), rr * 1.075, .26, h * .45, 1.25));
    // Heap.
    const heapM = M(0xffffff, { map: corn ? beansTex('#f2c14e', ['#e5a92f', '#f7d36b', '#d9962a']) : beansTex('#7a2a22', ['#5a1c17', '#8f3a2c', '#a24a37']) });
    const heap = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), heapM); heap.scale.set(top - .02, .12, top - .02); heap.position.y = h - .05; g.add(heap);
    // Scoop: bowl and handle, stuck in at an angle.
    const sc = new THREE.Group(); sc.position.set(top * .38, h + .05, top * .15); sc.rotation.set(.5, .6, -.5); g.add(sc);
    const steel = M(0xc9d2d8, { surface: 'glossy' });
    const bowl = part(new THREE.SphereGeometry(.09, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), steel, { w: .006 }); bowl.rotation.x = Math.PI; bowl.scale.set(1, .8, 1.2); sc.add(bowl);
    const handle = part(new THREE.CylinderGeometry(.018, .018, .26, 8), M(0x8a5a32), { w: .006 }); handle.rotation.x = Math.PI / 2; handle.position.z = -.2; sc.add(handle);
    contact(g, rr * 2.1, rr * 2.1, true);
    // Heap in the middle, the rolled cuff around it.
    return { g, h: h + .07, hit: { r: top + .08 }, top: (x = 0, z = 0) => { const u = Math.hypot(x, z) / (top - .02); return Math.max(u < 1 ? h - .05 + .12 * Math.sqrt(1 - u * u) : 0, u > .8 ? h + .04 : 0); } };
  },
  // Woven basket (bands of weave and a thick rim) heaped high with curved chiles, mostly red, some green.
  chiles(r) {
    const g = new THREE.Group(), rr = span(r, .7, .84), h = span(r, .34, .44);
    const bc = 0xc99a58, basket = bulge(roundCyl(rr * .88, h, .08, 48, rr), (a, y) => (y > .06 && y < h - .04 ? Math.abs(Math.sin(a * 18 + (Math.floor(y / .07) % 2) * 1.57)) * .012 : 0));
    g.add(part(basket, M(bc, { surface: 'knit' })));
    for (const y of [h * .35, h * .7]) { const band = new THREE.Mesh(new THREE.TorusGeometry(rr * (.88 + .12 * y / h) + .006, .012, 6, 48), M(darker(bc, .7))); band.rotation.x = Math.PI / 2; band.position.y = y; g.add(band); }
    const rim = part(new THREE.TorusGeometry(rr + .01, .05, 10, 48), M(darker(bc, .85))); rim.rotation.x = Math.PI / 2; rim.position.y = h; g.add(rim);
    // One chile: a lathe with a pointed tip, bent like a hook.
    const prof = [[0, 0], [.03, .006], [.04, .03], [.042, .09], [.036, .15], [.024, .2], [.01, .24], [0, .255]].map(([x, y]) => new THREE.Vector2(x, y));
    const one = new THREE.LatheGeometry(prof, 10), op = one.attributes.position;
    for (let i = 0; i < op.count; i++) { const y = op.getY(i); op.setX(i, op.getX(i) + (y / .255) ** 2 * .08); }
    one.computeVertexNormals();
    const reds = [], greens = [], stems = [], fill = new THREE.Mesh(new THREE.CircleGeometry(rr - .03, 40), M(0x9e2a22)); fill.rotation.x = -Math.PI / 2; fill.position.y = h - .02; g.add(fill);
    const n = Math.round(95 * rr), sm = new THREE.CylinderGeometry(.01, .016, .05, 5);
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, dd = Math.sqrt(r()) * (rr - .1), mound = (1 - (dd / rr) ** 2) * .2;
      const m = mat4(Math.cos(a) * dd, h - .03 + mound * span(r, .6, 1.1), Math.sin(a) * dd, Math.PI / 2 + span(r, -.5, .5), r() * 6, span(r, -.5, .5), span(r, .9, 1.15));
      (r() < .2 ? greens : reds).push([one, m]);
      stems.push([sm, m.clone().multiply(mat4(0, -.01, 0, Math.PI, 0, 0))]);
    }
    g.add(part(merge(reds), M(0xc41a1a, { surface: 'glossy' }), { w: .006 }));
    if (greens.length) g.add(part(merge(greens), M(0x4f9e3a, { surface: 'glossy' }), { w: .006 }));
    g.add(part(merge(stems), M(0x3f7f2a), { line: false }));
    contact(g, rr * 2, rr * 2, true);
    // Chile mound in the middle, the rim around it.
    return { g, h: h + .2, hit: { r: rr + .05 }, top: (x = 0, z = 0) => { const dd = Math.hypot(x, z); return dd > rr - .08 ? h + .05 : h + .03 + (1 - (dd / rr) ** 2) * .17; } };
  },
  // Galvanized street can: corrugated sides, two side handles, a domed lid with a handle on top.
  bote(r) {
    const g = new THREE.Group(), rr = span(r, .46, .55), h = span(r, .95, 1.15);
    const metal = M(pick(r, [0xa9b6c0, 0x9fb0a6]), { surface: 'glossy' });
    const body = bulge(roundCyl(rr * .9, h - .12, .05, 72, rr), (a, y) => (y > .1 && y < h - .26 ? Math.max(0, Math.sin(a * 22)) * .02 : 0));
    g.add(part(body, metal));
    for (const y of [.08, h - .2]) { const band = new THREE.Mesh(new THREE.TorusGeometry(rr * (.9 + .1 * y / h) + .012, .022, 8, 48), metal); band.rotation.x = Math.PI / 2; band.position.y = y; g.add(band); }
    for (const s of [-1, 1]) { const hd = part(new THREE.TorusGeometry(.09, .02, 8, 16, Math.PI), M(0x6f7a84), { w: .006 }); hd.position.set(s * (rr + .02), h * .62, 0); hd.rotation.set(0, s * Math.PI / 2, -Math.PI / 2); g.add(hd); }
    const lidP = [[0, .1], [rr * .4, .095], [rr * .8, .07], [rr * 1.04, .03], [rr * 1.07, 0], [rr * 1.04, -.03], [0, -.03]].map(([x, y]) => new THREE.Vector2(x, y));
    const lid = part(new THREE.LatheGeometry(lidP.reverse(), 48), metal); lid.position.y = h - .1; g.add(lid);
    const top = part(new THREE.TorusGeometry(.1, .022, 8, 16, Math.PI), M(0x6f7a84), { w: .006 }); top.position.y = h; g.add(top);
    contact(g, rr * 2, rr * 2, true);
    // Domed lid.
    return { g, h: h, hit: { r: rr * 1.06 }, top: (x = 0, z = 0) => h - .1 + .1 * Math.max(0, 1 - (Math.hypot(x, z) / (rr * 1.07)) ** 2) + .01 };
  },
  // Concrete planter: a lip around the top, dark soil, tufts of grass and a few little flowers.
  jardinera(r) {
    const g = new THREE.Group(), w = span(r, 1.3, 1.75), d = span(r, .8, 1.0), h = span(r, .5, .68);
    const conc = 0xc4beb3;
    g.add(part(roundBox(w - .06, h - .08, d - .06, .05), M(conc, { surface: 'cardboard' })));
    const lip = part(roundBox(w, .1, d, .04), M(0xd8d3c9)); lip.position.y = h - .1; g.add(lip);
    const soil = new THREE.Mesh(roundBox(w - .16, .04, d - .16, .015), M(0x5a3d2a)); soil.position.y = h - .032; // top just above the lip, no z-fighting g.add(soil);
    const tufts = [], blade = new THREE.ConeGeometry(.012, .09, 4);
    for (let i = 0; i < Math.round(w * d * 110); i++) {
      const x = span(r, -w / 2 + .12, w / 2 - .12), z = span(r, -d / 2 + .12, d / 2 - .12);
      for (let k = 0; k < 3; k++) tufts.push([blade, mat4(x + span(r, -.02, .02), h + .04, z + span(r, -.02, .02), span(r, -.35, .35), r() * 6, span(r, -.35, .35), 1, span(r, .6, 1.1), 1)]);
    }
    g.add(part(merge(tufts), M(0x6cbf4a), { line: false }));
    const petals = [], centers = [], pg = new THREE.SphereGeometry(.032, 8, 6), cg = new THREE.SphereGeometry(.02, 8, 6), fl = pick(r, [0xf28fb1, 0xf4d35e, 0xe85d75]), stemsF = [], sg = new THREE.CylinderGeometry(.006, .006, .14, 4);
    for (let i = 0; i < 6; i++) {
      const x = span(r, -w / 2 + .15, w / 2 - .15), z = (r() < .5 ? -1 : 1) * span(r, d / 2 - .2, d / 2 - .12), y = h + .17;
      stemsF.push([sg, mat4(x, y - .07, z)]);
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; petals.push([pg, mat4(x + Math.cos(a) * .04, y, z + Math.sin(a) * .04, 0, -a, 0, 1.3, .35, .8)]); }
      centers.push([cg, mat4(x, y + .01, z, 0, 0, 0, 1, .6, 1)]);
    }
    g.add(part(merge(petals), M(fl), { w: .005 })); g.add(new THREE.Mesh(merge(centers), M(0x8a4a1a))); g.add(new THREE.Mesh(merge(stemsF), M(0x3f8f3a)));
    contact(g, w, d);
    // Grass inside, the concrete lip around it.
    return { g, h: h + .03, hit: { box: [w / 2, d / 2] }, top: (x = 0, z = 0) => (Math.abs(x) < w / 2 - .1 && Math.abs(z) < d / 2 - .1 ? h + .03 : h) };
  },
  // Plastic bottle crates: walls with windows and hand holes, glass bottles inside, caps on top.
  rejas(r) {
    const g = new THREE.Group(), n = 1 + Math.floor(r() * 3), w = .95, d = .7, hc = .34, t = .04;
    const col = pick(r, [0xe0463a, 0xf2b630, 0x3d8fd0]), m = M(col, { surface: 'enamel' });
    const longW = holedPanel(w, hc, t, [-.3, 0, .3].map(x => [x, hc * .45, .11, .08])), shortW = holedPanel(d - .02, hc, t, [[0, hc * .7, .1, .04], [0, hc * .3, .17, .07]]);
    const glass = pick(r, [0x4f9e6a, 0xa8642a]), bottles = [], caps = [];
    const bp = [[0, 0], [.065, 0], [.07, .02], [.07, .2], [.06, .26], [.03, .32], [.025, .4], [0, .4]].map(([x, y]) => new THREE.Vector2(x, y)), bg = new THREE.LatheGeometry(bp, 12), capG = new THREE.CylinderGeometry(.032, .032, .025, 10);
    for (let i = 0; i < n; i++) {
      const c = new THREE.Group(); c.position.y = i * hc; c.rotation.y = span(r, -.06, .06); g.add(c);
      for (const z of [-1, 1]) { const p = part(longW, m); p.position.z = z * (d / 2 - t / 2); c.add(p); }
      for (const x of [-1, 1]) { const p = part(shortW, m); p.rotation.y = Math.PI / 2; p.position.x = x * (w / 2 - t / 2); c.add(p); }
      const floor = new THREE.Mesh(roundBox(w - .04, .03, d - .04, .01), M(darker(col, .7))); c.add(floor);
      const cm = new THREE.Matrix4().compose(c.position, new THREE.Quaternion().setFromEuler(c.rotation), V(1, 1, 1));
      // Bottles in the lower crates are shorter so their necks clear the crate above.
      for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) { const bm = cm.clone().multiply(mat4((a - 1.5) * .205, .03, (b - 1) * .2, 0, 0, 0, 1, i < n - 1 ? .76 : 1, 1)); bottles.push([bg, bm]); caps.push([capG, bm.clone().multiply(mat4(0, .41, 0))]); }
    }
    g.add(part(merge(bottles), M(glass, { surface: 'glossy' }), { w: .006 }));
    g.add(new THREE.Mesh(merge(caps), M(0xe9e6df, { surface: 'glossy' })));
    contact(g, w, d);
    // Bottle caps inside, the crate wall around them.
    return { g, h: (n - 1) * hc + .45, hit: { box: [w / 2, d / 2] }, top: (x = 0, z = 0) => (n - 1) * hc + (Math.abs(x) < w / 2 - .07 && Math.abs(z) < d / 2 - .07 ? .45 : hc) };
  },
});


/* ---------- Casa, segunda tanda (15 dic 2026): ideas to vote in dev/objetos.html, not in the game yet ---------- */
const P2 = (x, y) => new THREE.Vector2(x, y);
const hex = c => parseInt(c.slice(1), 16);
// A cel-lit printed skin laid on a face (stripes, plaid): unlike decal() it takes the light.
function skin(tex, w, h, pos, rotY = 0, rotX = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M(0xffffff, { map: tex }));
  m.position.copy(pos); m.rotation.set(rotX, rotY, 0, 'YXZ'); m.receiveShadow = true; return m;
}
const feet = (g, w, d, col = 0x3d3a40, inset = .14) => {
  const geo = merge([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [new THREE.CylinderGeometry(.05, .06, .07, 12), mat4(x * (w / 2 - inset), .035, z * (d / 2 - inset))]));
  g.add(part(geo, M(col)));
};
const shine = (w, h, pos, o = .45) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat(0xffffff, { transparent: true, opacity: o })); m.position.copy(pos); m.rotation.z = -.6; return m; };

Object.assign(PROPS, {
  // 19 L water jug on a low wooden stand: round and tall, the cap is small. The shoulder counts too.
  garrafon(r) {
    const g = new THREE.Group(), R = span(r, .4, .46), hb = span(r, .82, .95), sh = .3, rn = .12, base = .16;
    g.add(part(roundBox(R * 2.2, base, R * 2.2, .04), M(0xc98a4b, { surface: 'leather' })));
    const slats = merge([-1, 0, 1].map(i => [roundBox(.03, .012, R * 2.1, .005), mat4(i * R * .6, base, 0)]));
    g.add(new THREE.Mesh(slats, M(0x9c6a3a)));
    const pts = [P2(0, 0), P2(R - .08, 0), P2(R - .02, .03), P2(R, .09), P2(R, hb)];
    for (let i = 1; i <= 10; i++) { const u = i / 10; pts.push(P2(rn + (R - rn) * (Math.cos(u * Math.PI) + 1) / 2, hb + sh * u)); }
    pts.push(P2(rn, hb + sh + .1));
    const jug = part(new THREE.LatheGeometry(pts, 44), M(0x8fd0f2, { surface: 'glossy', transparent: true, opacity: .78 }), { w: .013 }); jug.position.y = base; g.add(jug);
    // The water inside, a little lower than the shoulder: it reads as full.
    const water = new THREE.Mesh(new THREE.CylinderGeometry(R * .93, R * .93, hb * .9, 40), M(0x4fa6d8)); water.position.y = base + .03 + hb * .45; g.add(water);
    const ribs = merge([.28, .72].map(f => [new THREE.TorusGeometry(R + .004, .022, 8, 44), mat4(0, base + hb * f, 0, Math.PI / 2)]));
    g.add(new THREE.Mesh(ribs, M(0x6fbbe6, { surface: 'glossy' })));
    const cap = part(roundCyl(rn + .035, .09, .03, 24), M(0x2f6fd6, { surface: 'enamel' })); cap.position.y = base + hb + sh + .05; g.add(cap);
    const lab = canvasTex(256, 96, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 14, w, h - 28); c.fillStyle = '#2f6fd6'; c.fillRect(0, 14, w, 8); c.fillRect(0, h - 22, w, 8); c.font = '800 40px "Baloo 2", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('AGUA', w / 2, h / 2 + 3); });
    const l = wrapLabel(lab, R + .006, .28, base + hb * .5, 1.5); l.rotation.y = .6; g.add(l);
    g.add(shine(.05, hb * .6, V(-R * .45, base + hb * .55, R * .9), .5));
    contact(g, R * 2.2, R * 2.2);
    const capTop = base + hb + sh + .14;
    // Cap on top, then the shoulder sloping down to the body.
    return { g, h: capTop, hit: { r: R }, foot: [R * 1.1, R * 1.1], top: (x = 0, z = 0) => { const d = Math.hypot(x, z); if (d < rn + .035) return capTop; if (d >= R) return base + hb; return base + hb + sh * Math.acos(Math.max(-1, Math.min(1, 2 * (d - rn) / (R - rn) - 1))) / Math.PI; } };
  },
  // Clay pot with a painted band, two handles and a domed lid with a knob.
  olla(r) {
    const g = new THREE.Group(), R = span(r, .6, .74), h = span(r, .6, .74), rim = R * .76;
    const rad = t => t < .45 ? R * (.62 + .38 * Math.sin(t / .45 * Math.PI / 2)) : rim + (R - rim) * Math.cos((t - .45) / .55 * Math.PI / 2);
    const pts = [P2(0, 0)]; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(P2(rad(t), t * h)); }
    pts.push(P2(rim * 1.08, h + .015), P2(rim * 1.04, h + .045), P2(rim * .95, h + .035));
    // The band sits where the pot is widest (v follows the profile points).
    const vb = 1 - 8 / 20, tex = canvasTex(512, 256, (c, W, H) => {
      c.fillStyle = '#b3562a'; c.fillRect(0, 0, W, H); const y = (1 - vb) * H;
      c.fillStyle = '#7e3518'; c.fillRect(0, y - 22, W, 6); c.fillRect(0, y + 16, W, 6);
      c.strokeStyle = '#f6e3b4'; c.lineWidth = 7; c.beginPath(); for (let x = 0; x <= W; x += 4) c.lineTo(x, y + Math.sin(x / W * Math.PI * 24) * 9); c.stroke();
      c.fillStyle = '#f6e3b4'; for (let x = 10; x < W; x += W / 12) { c.beginPath(); c.arc(x, y - 34, 4, 0, 7); c.fill(); }
      // Fired clay (18 dic 2026): blackened from the fire at the bottom, glaze runs from the rim, a few chips, a
      // bean-broth drip that ran down once.
      const so = c.createLinearGradient(0, H, 0, H * .62); so.addColorStop(0, 'rgba(40,20,15,.85)'); so.addColorStop(1, 'rgba(40,20,15,0)'); c.fillStyle = so; c.fillRect(0, H * .62, W, H * .38);
      c.fillStyle = 'rgba(255,220,180,.13)'; for (let i = 0; i < 26; i++) { const x = span(r, 0, W), L = span(r, 14, 46); c.beginPath(); c.ellipse(x, H * .02 + L / 2, 3, L / 2, 0, 0, 7); c.fill(); }
      c.fillStyle = '#e8b48a'; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(span(r, 0, W), span(r, H * .15, H * .55), span(r, 3, 6), span(r, 2, 4), span(r, 0, 3), 0, 7); c.fill(); }
      const dx = span(r, 40, W - 40); c.fillStyle = 'rgba(70,35,20,.55)'; c.beginPath(); c.moveTo(dx - 5, 0); c.lineTo(dx + 5, 0); c.lineTo(dx + 3, 40); c.arc(dx, 44, 5, 0, Math.PI); c.closePath(); c.fill();
    });
    const lidTex = sharedTex('ollaLid', () => canvasTex(128, 128, (c, W) => { c.fillStyle = '#bf6234'; c.fillRect(0, 0, W, W); c.strokeStyle = 'rgba(80,30,10,.35)'; c.lineWidth = 2; for (let k = 1; k < 6; k++) { c.beginPath(); c.moveTo(0, W * k / 6); c.lineTo(W, W * k / 6 + 2); c.stroke(); } c.fillStyle = 'rgba(255,225,190,.15)'; for (let i = 0; i < 30; i++) c.fillRect(Math.random() * W, Math.random() * W, 3, 2); }));
    g.add(part(new THREE.LatheGeometry(pts, 48), M(0xffffff, { map: tex })));
    for (const sgn of [-1, 1]) { const hd = part(new THREE.TorusGeometry(.1, .032, 8, 16, Math.PI), M(0x9a4422), { w: .01 }); hd.position.set(sgn * rad(.72) * .96, h * .72, 0); hd.rotation.z = -sgn * Math.PI / 2; g.add(hd); }
    const rl = rim * 1.04, lh = span(r, .12, .16), lp = [P2(rl * .9, -.02), P2(rl, 0)];
    for (let i = 1; i <= 10; i++) { const a = i / 10 * Math.PI / 2; lp.push(P2(rl * Math.cos(a), lh * Math.sin(a))); }
    // The lid (with its knob) rattles when the cat lands on it.
    const lidG = new THREE.Group(); lidG.position.y = h + .04; g.add(lidG);
    lidG.add(part(new THREE.LatheGeometry(lp, 44), M(0xffffff, { map: lidTex }), { w: .011 }));
    const knob = part(new THREE.SphereGeometry(.075, 16, 12), M(0x9a4422), { w: .008 }); knob.scale.y = .7; knob.position.y = lh + .03; lidG.add(knob);
    const J = jiggles(); J.add(lidG, { axis: 'x', amp: .02, w: 30, k: 5, hop: .006 }); J.add(lidG, { axis: 'z', amp: .015, w: 34, k: 5, delay: .03 });
    // When the lid rattles a breath of steam escapes from under it (the beans are warm).
    const steamM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }), sg = new THREE.SphereGeometry(1, 10, 8);
    const steam = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2 + .4, m = new THREE.Mesh(sg, steamM); m.userData.a = a; m.visible = false; g.add(m); return m; });
    let st = 9;
    contact(g, R * 1.35, R * 1.35, true);
    const ly = h + .04;
    return { g, h: ly + lh, hit: { r: R * .98 }, moving: [lidG, ...steam], jolt: () => { J.jolt(); st = 0; }, tick: dt => { J.tick(dt);
        if (st < 1.6) { st += dt; const u = st / 1.6; steamM.opacity = .42 * Math.sin(Math.min(1, u) * Math.PI);
          for (const [i, m] of steam.entries()) { const v = Math.max(0, u - (i % 3) * .08); m.visible = u < 1; const a = m.userData.a + v * .8, rr = rl * (.98 + .2 * v); m.position.set(Math.cos(a) * rr, h + .05 + v * .38 + Math.sin(v * 9 + i) * .02, Math.sin(a) * rr); m.scale.set(.025 + .05 * v, .04 + .09 * v, .025 + .05 * v); } } }, top: (x = 0, z = 0) => { const d = Math.hypot(x, z); return d < rl ? ly + lh * Math.sqrt(Math.max(0, 1 - (d / rl) ** 2)) : h * .9; } };
  },
  // Microwave: door with a dark window, a green clock and a keypad.
  microondas(r) {
    const g = new THREE.Group(), w = span(r, 1.2, 1.45), h = span(r, .68, .8), d = span(r, .85, .95);
    const col = pick(r, [0xf2f0ea, 0xd5d8dc, 0x45485a]);
    const body = new THREE.Group(); body.position.y = .05; g.add(body); const hb = h - .05, fz = d / 2, pw = w * .27, dw = w - pw - .12, dx = -w / 2 + .06 + dw / 2;
    body.add(part(roundBox(w, hb, d, .06), M(col, { surface: 'enamel' })));
    feet(g, w, d, 0x2f2a30, .12);
    // The door swings open on its left hinge when the cat lands: the light is on inside, a bowl of soup on the
    // glass plate, a splash on the wall from the last time nobody covered it.
    const md = new THREE.Group(), hx = dx - dw / 2; md.position.set(hx, hb / 2, fz + .012); body.add(md);
    const doorM = part(new THREE.BoxGeometry(dw, hb - .12, .03), M(darker(col, .93), { surface: 'enamel' }), { w: .006 }); doorM.position.set(dw / 2, 0, 0); md.add(doorM);
    const win = new THREE.Mesh(new THREE.BoxGeometry(dw - .26, hb - .3, .02), M(0x2c3350, { surface: 'glossy' })); win.position.set(dw / 2 - .05, 0, .018); md.add(win);
    md.add(shine(.06, hb * .45, V(dw / 2 - .2, .02, .03), .35));
    const handle = part(new THREE.BoxGeometry(.05, hb - .32, .06), M(0x9aa0a8, { surface: 'glossy' }), { w: .006 }); handle.position.set(dw - .07, 0, .038); md.add(handle);
    const inside = sharedTex('mwin', () => canvasTex(256, 160, (c, W, H) => {
      const gr = c.createRadialGradient(W * .5, H * .25, 10, W * .5, H * .5, W * .6); gr.addColorStop(0, '#fff3c4'); gr.addColorStop(1, '#d8c48a'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(200,80,40,.35)'; for (const [x, y, rr2] of [[60, 40, 9], [74, 34, 5], [190, 52, 7], [52, 56, 4]]) { c.beginPath(); c.arc(x, y, rr2, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(W / 2, H * .82, 96, 20, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(150,140,110,.6)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#3d8fb5'; c.beginPath(); c.moveTo(W / 2 - 48, H * .58); c.quadraticCurveTo(W / 2, H * .98, W / 2 + 48, H * .58); c.fill();
      c.fillStyle = '#e2763a'; c.beginPath(); c.ellipse(W / 2, H * .58, 48, 9, 0, 0, 7); c.fill(); c.fillStyle = '#f2c14e'; for (const x of [-20, 4, 22]) { c.beginPath(); c.arc(W / 2 + x, H * .58, 4, 0, 7); c.fill(); }
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; for (const x of [-14, 6]) { c.beginPath(); c.moveTo(W / 2 + x, H * .48); c.quadraticCurveTo(W / 2 + x - 8, H * .38, W / 2 + x, H * .28); c.stroke(); }
    }));
    const cave = new THREE.Mesh(new THREE.PlaneGeometry(dw - .08, hb - .16), flat(0xffffff, { map: inside })); cave.position.set(dx, hb / 2, fz + .002); body.add(cave);
    const px = w / 2 - pw / 2 - .02;
    // The clock was never set: «12:00» blinks (two pictures, every microwave shares them).
    const clk = on => sharedTex('clock' + on, () => canvasTex(192, 64, (c, W, H) => { c.fillStyle = '#1d2230'; c.beginPath(); c.roundRect(0, 0, W, H, 10); c.fill(); c.fillStyle = on ? '#7ef0a6' : '#2a3a3a'; c.font = '700 44px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('12:00', W / 2, H / 2 + 2); }));
    const clock = decal(clk(1), pw * .78, pw * .26, V(px, hb - .15, fz + .004)); body.add(clock);
    // A sticky note on the door.
    const note = decal(sharedTex('mwnote', () => canvasTex(96, 96, (c, W) => { c.fillStyle = '#fff3a8'; c.fillRect(0, 0, W, W); c.fillStyle = '#f0de80'; c.fillRect(0, 0, W, 12); c.fillStyle = '#2f4858'; c.font = '600 22px "Baloo 2", sans-serif'; c.textAlign = 'center'; c.fillText('3 min', W / 2, 46); c.fillText('tapar', W / 2, 72); })), .17, .17, V(dw * .78, hb * .22, .034), 0);
    note.rotation.z = span(r, -.25, .15); md.add(note);
    let blink = 0;
    const keys = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) keys.push([roundBox(pw * .2, .05, .025, .01), mat4(px + (j - 1) * pw * .26, hb - .3 - i * .08, fz)]);
    body.add(new THREE.Mesh(merge(keys), M(darker(col, .78))));
    const dial = part(new THREE.CylinderGeometry(.08, .08, .05, 24), M(darker(col, .7), { surface: 'glossy' }), { w: .006 }); dial.rotation.x = Math.PI / 2; dial.position.set(px, .16, fz + .02); body.add(dial);
    contact(g, w, d);
    const D = popDoor(md, 'y', -1.5, .7);
    return { g, h, hit: { box: [w / 2, d / 2] }, moving: [clock, md], jolt: () => D.go(), tick: dt => { D.tick(dt); blink = (blink + dt) % 1.2; clock.material.map = clk(blink < .7 ? 1 : 0); } };
  },
  // Small fridge: tall and narrow, freezer line, chrome handle, magnets and a shopping note.
  frigobar(r) {
    const g = new THREE.Group(), w = span(r, .85, 1.0), d = span(r, .85, .95), h = span(r, 1.3, 1.55);
    const col = pick(r, [0xe25b4f, 0xf3e6c8, 0x8ecae6, 0xf2c14e]);
    const body = new THREE.Group(); body.position.y = .06; g.add(body); const hb = h - .06, fz = d / 2;
    body.add(part(roundBox(w, hb, d, .1), M(col, { surface: 'enamel' })));
    feet(g, w, d, 0x2f2a30, .12);
    const n0 = body.children.length;
    const seam = new THREE.Mesh(new THREE.BoxGeometry(w - .12, .018, .01), M(darker(col, .6))); seam.position.set(0, hb * .7, fz + .002); body.add(seam);
    const chrome = M(0xc9cfd2, { surface: 'glossy' });
    for (const [y, l] of [[hb * .8, .2], [hb * .45, .42]]) { const hd = part(roundBox(.06, l, .06, .02), chrome, { w: .006 }); hd.position.set(-w / 2 + .14, y - l / 2, fz + .03); body.add(hd); }
    const badge = new THREE.Mesh(roundBox(.22, .045, .02, .006), chrome); badge.position.set(0, hb * .93, fz + .002); body.add(badge);
    const note = canvasTex(128, 160, (c, W, H) => { c.fillStyle = '#fffbe8'; c.fillRect(0, 0, W, H); c.strokeStyle = '#9fc3e6'; c.lineWidth = 2; for (let y = 46; y < H; y += 26) { c.beginPath(); c.moveTo(8, y); c.lineTo(W - 8, y); c.stroke(); } c.fillStyle = '#2f4858'; c.font = '700 20px "Baloo 2", sans-serif'; ['leche', 'huevos', 'tortillas', 'pan'].forEach((t, i) => c.fillText(t, 14, 40 + i * 26)); });
    // The list hangs from its magnet and flutters when the cat lands; next to it a crayon drawing of the cat.
    const list = new THREE.Group(); list.position.set(w * .12, hb * .45 + .16, fz + .006); body.add(list);
    const nm = decal(note, .26, .32, V(0, -.16, 0), 0, 0); list.add(nm);
    const art = sharedTex('crayon', () => canvasTex(128, 112, (c, W, H) => {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.lineCap = c.lineJoin = 'round';
      c.strokeStyle = '#f2c14e'; c.lineWidth = 4; c.beginPath(); c.arc(W - 22, 20, 10, 0, 7); c.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; c.beginPath(); c.moveTo(W - 22 + Math.cos(a) * 15, 20 + Math.sin(a) * 15); c.lineTo(W - 22 + Math.cos(a) * 21, 20 + Math.sin(a) * 21); c.stroke(); }
      c.strokeStyle = '#9a6cc4'; c.fillStyle = 'rgba(154,108,196,.35)'; c.lineWidth = 4;
      c.beginPath(); c.ellipse(52, 74, 26, 20, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(52, 42, 16, 0, 7); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(40, 32); c.lineTo(38, 16); c.lineTo(48, 27); c.moveTo(58, 27); c.lineTo(66, 16); c.lineTo(65, 32); c.stroke();
      c.beginPath(); c.moveTo(78, 78); c.quadraticCurveTo(100, 70, 96, 50); c.stroke();
      c.fillStyle = '#2f2a30'; c.beginPath(); c.arc(46, 41, 2.5, 0, 7); c.arc(58, 41, 2.5, 0, 7); c.fill();
      c.strokeStyle = '#d9483b'; c.lineWidth = 3; c.beginPath(); c.moveTo(16, H - 8); c.lineTo(W - 10, H - 10); c.stroke();
    }));
    const pic = decal(art, .3, .26, V(-w * .14, hb * .78, fz + .006), 0, 0); pic.rotation.z = span(r, -.12, .12); body.add(pic);
    const J = jiggles(); J.add(list, { axis: 'z', amp: .18, w: 9, k: 2.6, delay: .03 });
    const mags = [[0xd9483b, w * .12, hb * .45 + .15], [0x4fae6a, w * .26, hb * .6], [0xf2c14e, -w * .1, hb * .22], [0x3d8fb5, -w * .14, hb * .78 + .12]];
    for (const [c, x, y] of mags) { const m = part(new THREE.CylinderGeometry(.045, .045, .03, 16), M(c, { surface: 'glossy' }), { w: .005 }); m.rotation.x = Math.PI / 2; m.position.set(x, y, fz + .02); body.add(m); }
    // Everything on the front rides on its door, both hinged on the right: the freezer on top, the fridge below.
    // They take turns when the cat lands: the freezer flings out ice cubes that skid on the floor and melt; the
    // fridge shows its shelves with the light on (milk, eggs, a jelly, salsa, a lemon).
    const hx = w / 2 - .03, fy = hb * .7, fd = new THREE.Group(), zd = new THREE.Group(); fd.position.set(hx, 0, fz); zd.position.set(hx, fy, fz); body.add(fd, zd);
    for (const o of body.children.slice(n0, -2)) { if (o === seam) { body.remove(o); continue; } const up = o.position.y > fy; o.position.x -= hx; o.position.z += .035 - fz; if (up) { o.position.y -= fy; zd.add(o); } else fd.add(o); }
    const slab = part(roundBox(w - .06, fy - .04, .05, .015), M(col, { surface: 'enamel' }), { w: .006 }); slab.position.set(-hx, .03, -.008); fd.add(slab);
    const slabZ = part(roundBox(w - .06, hb - fy - .05, .05, .015), M(col, { surface: 'enamel' }), { w: .006 }); slabZ.position.set(-hx, .01, -.008); zd.add(slabZ);
    const inside = sharedTex('fridgein', () => canvasTex(160, 256, (c, W, H) => {
      c.fillStyle = '#eef6fb'; c.fillRect(0, 0, W, H); c.fillStyle = '#cfe0ea'; for (const y of [80, 160, 228]) c.fillRect(0, y, W, 6);
      c.fillStyle = '#ffffff'; c.fillRect(18, 18, 34, 60); c.fillStyle = '#3d8fb5'; c.fillRect(18, 40, 34, 16); c.beginPath(); c.moveTo(18, 18); c.lineTo(35, 6); c.lineTo(52, 18); c.fill();
      c.fillStyle = '#d9483b'; c.fillRect(70, 46, 22, 34); c.fillStyle = '#2f8a3c'; c.fillRect(72, 38, 18, 9);
      c.fillStyle = '#f2c14e'; c.beginPath(); c.ellipse(120, 70, 16, 11, 0, 0, 7); c.fill();
      c.fillStyle = '#f7b7c8'; c.beginPath(); c.moveTo(30, 158); c.lineTo(38, 120); c.lineTo(78, 120); c.lineTo(86, 158); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(42, 124, 8, 30);
      c.fillStyle = '#d9b98c'; c.fillRect(96, 132, 52, 26); c.fillStyle = '#fff6e0'; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(104 + i * 12, 131, 6, 8, 0, 0, 7); c.fill(); }
      c.fillStyle = '#8fd16a'; c.fillRect(20, 170, 120, 54); c.fillStyle = '#e76f51'; for (const x of [40, 70, 104]) { c.beginPath(); c.arc(x, 196, 11, 0, 7); c.fill(); }
    }));
    const frost = sharedTex('freezerin', () => canvasTex(160, 96, (c, W, H) => {
      c.fillStyle = '#dff1fb'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffffff'; for (let i = 0; i < 30; i++) c.fillRect((i * 37) % W, (i * 23) % H, 3, 3);
      c.fillStyle = '#9fd0ea'; c.fillRect(14, 40, 80, 40); c.fillStyle = '#e8f7ff'; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) c.fillRect(18 + i * 19, 44 + j * 18, 15, 14);
      c.fillStyle = '#f28fb1'; c.fillRect(106, 30, 40, 52); c.fillStyle = '#fff'; c.fillRect(110, 46, 32, 10);
    }));
    const cave = new THREE.Mesh(new THREE.PlaneGeometry(w - .16, fy - .1), flat(0xffffff, { map: inside })); cave.position.set(0, fy / 2, fz + .003); body.add(cave);
    const caveZ = new THREE.Mesh(new THREE.PlaneGeometry(w - .16, hb - fy - .1), flat(0xffffff, { map: frost })); caveZ.position.set(0, (fy + hb) / 2, fz + .003); body.add(caveZ);
    const D = popDoor(fd, 'y', 1.4, .75), DZ = popDoor(zd, 'y', 1.5, .5);
    // Ice cubes: a few, made once per fridge, flung out of the freezer.
    const iceM = M(0xdff4ff, { surface: 'glossy', transparent: true, opacity: .85 }), iceG = roundBox(.09, .08, .09, .02);
    const ice = Array.from({ length: 5 }, () => { const m = part(iceG, iceM, { w: .004, cast: false }); m.visible = false; body.add(m); return { m, v: new THREE.Vector3(), t: 9 }; });
    const fling = () => { ice.forEach((c, i) => { c.m.visible = true; c.m.scale.setScalar(1); c.m.position.set(span(Math.random, -.3, .3) * w, fy + .12, fz + .06); c.v.set(span(Math.random, -.9, .9), span(Math.random, 1.2, 2.4), span(Math.random, 1.4, 2.6)); c.t = -i * .05; c.spin = span(Math.random, -8, 8); }); };
    const iceTick = dt => { for (const c of ice) { if (c.t > 3) continue; c.t += dt; if (c.t < 0) { c.m.visible = false; continue; } c.m.visible = true;
      c.v.y -= 11 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.y += c.spin * dt; c.m.rotation.x += c.spin * .5 * dt;
      const floor = .04 - body.position.y; if (c.m.position.y < floor) { c.m.position.y = floor; c.v.y = Math.abs(c.v.y) > .6 ? -c.v.y * .3 : 0; c.v.x *= .7; c.v.z *= .7; c.spin *= .5; if (!c.v.y) c.m.rotation.x = 0; }
      if (c.t > 2.2) c.m.scale.setScalar(Math.max(0, 1 - (c.t - 2.2) / .8)); if (c.t > 3) c.m.visible = false; } };
    let turn = 0;
    return { g, h, hit: { box: [w / 2, d / 2] }, moving: [fd, zd, ...ice.map(c => c.m)], jolt: () => { J.jolt(); if (turn++ % 2 === 0) { DZ.go(); fling(); } else D.go(); }, tick: dt => { J.tick(dt); D.tick(dt); DZ.tick(dt); iceTick(dt); } };
  },
  // Old tube TV: thick case, bulging screen, two knobs, speaker slots, rabbit-ear antenna at the back.
  tele(r) {
    const g = new THREE.Group(), w = span(r, 1.1, 1.3), h = span(r, .82, .95), d = span(r, .9, 1.0);
    const [col, surf] = pick(r, [[0x9a5b34, 'leather'], [0xeadcc0, 'enamel'], [0xd9483b, 'enamel']]);
    const body = new THREE.Group(); body.position.y = .05; g.add(body); const hb = h - .05, fz = d / 2;
    body.add(part(roundBox(w, hb, d, .09), M(col, { surface: surf })));
    feet(g, w, d, 0x2f2a30, .14);
    const sw = w * .64, sh = hb * .72, sx = -w / 2 + .08 + (sw + .08) / 2, sy = hb * .52;
    const bez = part(new THREE.BoxGeometry(sw + .1, sh + .1, .04), M(0x2f2a30), { w: .006 }); bez.position.set(sx, sy, fz + .005); body.add(bez);
    const glassGeo = new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2); glassGeo.rotateX(Math.PI / 2);
    { const P = glassGeo.attributes.position, U = glassGeo.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, (P.getX(i) + 1) / 2, (P.getY(i) + 1) / 2); } // the picture laid flat on the bulge
    // The screen is off until the cat steps on the TV (18 dic 2026, Mau: «pisa y se encienda»): a dot, a line that
    // opens into a flash, a breath of snow, then the bird channel; it stays on while the cat is up there and shuts
    // down into a line and a dot when it leaves. Its own small picture, redrawn only while it changes.
    const scr = tvScreen(), glass = new THREE.Mesh(glassGeo, flat(0xffffff, { map: scr.tex })); glass.scale.set(sw / 2, sh / 2, .07); glass.position.set(sx, sy, fz + .02);
    // A superellipse would be truer, but a soft bulge inside a square bezel reads as a tube screen.
    body.add(glass);
    // The blue light it throws on the floor in front, only while it's on.
    const spill = new THREE.Mesh(new THREE.CircleGeometry(.5, 32), new THREE.MeshBasicMaterial({ map: glowTex(), color: 0x9fdcff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    spill.scale.set(w * 1.3, .9, 1); spill.rotation.x = -Math.PI / 2; spill.position.set(sx, .006, fz + .5); spill.renderOrder = 1; g.add(spill);
    body.add(shine(.07, sh * .5, V(sx - sw * .22, sy + sh * .1, fz + .09), .4));
    const px = (sx + sw / 2 + .05 + w / 2 - .06) / 2;
    const knobs = [hb * .72, hb * .52].map(y => { const k = new THREE.Group(); k.position.set(px, y, fz + .03); body.add(k); const c = part(new THREE.CylinderGeometry(.075, .085, .06, 20), M(0x2f2a30, { surface: 'glossy' }), { w: .006 }); c.rotation.x = Math.PI / 2; k.add(c);
      const tick = new THREE.Mesh(new THREE.BoxGeometry(.016, .06, .012), flat(0xe8e0d0)); tick.position.set(0, .03, .033); k.add(tick); return k; });
    body.add(new THREE.Mesh(merge([0, 1, 2, 3].map(i => [new THREE.BoxGeometry(.16, .018, .02), mat4(px, hb * .3 - i * .045, fz)])), M(darker(col, .55))));
    // Antenna at the back so the top stays free.
    const ant = merge([[new THREE.SphereGeometry(.09, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat4(0, 0, 0)],
      [new THREE.CylinderGeometry(.012, .012, .62, 6), mat4(-.17, .27, -.08, -.3, 0, .62)], [new THREE.CylinderGeometry(.012, .012, .62, 6), mat4(.17, .27, -.08, -.3, 0, -.62)],
      [new THREE.SphereGeometry(.028, 10, 8), mat4(-.36, .52, -.17)], [new THREE.SphereGeometry(.028, 10, 8), mat4(.36, .52, -.17)]]);
    const a = part(ant, M(0x9aa0a8, { surface: 'glossy' }), { w: .006 }); a.position.set(w * .12, h, -d / 2 + .16); g.add(a);
    // A crocheted doily on top, the way the TV always wore one.
    const lace = sharedTex('doily', () => canvasTex(256, 256, (c, W) => {
      c.clearRect(0, 0, W, W); const C = W / 2; c.fillStyle = '#fffaf0';
      c.beginPath(); for (let i = 0; i <= 96; i++) { const t = i / 96 * 6.283, rr = 118 + Math.cos(t * 16) * 8; c.lineTo(C + Math.cos(t) * rr, C + Math.sin(t) * rr); } c.fill();
      c.globalCompositeOperation = 'destination-out';
      for (let k = 0; k < 16; k++) { const t = k / 16 * 6.283; c.beginPath(); c.arc(C + Math.cos(t) * 96, C + Math.sin(t) * 96, 9, 0, 7); c.fill(); c.beginPath(); c.arc(C + Math.cos(t + .2) * 66, C + Math.sin(t + .2) * 66, 6, 0, 7); c.fill(); }
      for (let k = 0; k < 8; k++) { const t = k / 8 * 6.283; c.beginPath(); c.ellipse(C + Math.cos(t) * 32, C + Math.sin(t) * 32, 11, 5, t, 0, 7); c.fill(); }
      c.globalCompositeOperation = 'source-over'; c.strokeStyle = '#f0e4cc'; c.lineWidth = 2; c.beginPath(); c.arc(C, C, 80, 0, 7); c.stroke(); c.beginPath(); c.arc(C, C, 48, 0, 7); c.stroke();
    }));
    const dm = M(0xffffff, { map: lace, surface: 'fabric' }); dm.alphaTest = .5;
    const doily = new THREE.Mesh(new THREE.PlaneGeometry(.62, .62), dm); doily.rotation.set(-Math.PI / 2, 0, span(r, 0, 1)); doily.position.set(-w * .08, h + .003, .05); doily.receiveShadow = true; g.add(doily);
    const J = jiggles(); J.add(a, { axis: 'z', amp: .12, w: 14, k: 2.4, delay: .02 });
    contact(g, w, d);
    // on: 0 off, rising to 1 while it warms up; `away` counts the time since the cat left.
    let st = 'off', t = 0, away = 0, knob = 0, knobV = 0;
    const p = { g, h, hit: { box: [w / 2, d / 2 - .05] }, moving: [a, glass, knobs[0], spill], ridden: false,
      jolt: () => { J.jolt(); if (st === 'off' || st === 'down') { st = 'up'; t = 0; knobV = 9; hearProp('tvOn'); } away = 0; },
      tick: dt => {
        J.tick(dt); t += dt;
        if (p.ridden) away = 0; else if (st === 'up' || st === 'live') { away += dt; if (away > 2.2) { st = 'down'; t = 0; hearProp('tvOff'); knobV = -9; } }
        if (st === 'up' && t > .75) { st = 'live'; t = .75; }
        if (st === 'down' && t > .55) st = 'off';
        knob += knobV * dt; knobV *= Math.exp(-dt * 8); knobs[0].rotation.z = Math.min(.9, Math.max(0, knob));
        const lit = st === 'live' ? 1 : st === 'up' ? Math.min(1, t / .5) : st === 'down' ? Math.max(0, 1 - t / .3) : 0;
        spill.material.opacity = .32 * lit * (.9 + .1 * Math.sin(t * 23));
        scr.draw(st, t, dt);
      } };
    scr.draw('off', 0, 1);
    return p;
  },
  // Stack of plastic party chairs: land on the top seat.
  sillas(r) {
    const g = new THREE.Group(), n = 3 + Math.floor(r() * 2), w = span(r, .9, 1.0), d = span(r, .85, .95), seatH = .46, step = .11;
    const pal = [0xf2f0ea, 0xd9483b, 0x3d8fb5, 0x4fae6a, 0xf2c14e], mono = r() < .5 ? pick(r, pal) : null;
    const stack = new THREE.Group(); stack.position.z = .05; g.add(stack);
    for (let i = 0; i < n; i++) {
      const mat = M(mono ?? pick(r, pal), { surface: 'enamel' }), ch = new THREE.Group(); ch.position.set(0, i * step, -i * .03); stack.add(ch);
      ch.scale.set(1 + i * .025, 1, 1 + i * .012); // each one sits a little out and back, like real stacked chairs: no two faces in the same place (they flickered)
      const seat = part(roundBox(w, .06, d, .025), mat); seat.position.y = seatH - .06; ch.add(seat);
      const legs = merge([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [new THREE.CylinderGeometry(.04, .055, seatH - .04, 6), mat4(x * (w / 2 - .08), (seatH - .04) / 2, z * (d / 2 - .08), -z * .09, 0, x * .09)]));
      ch.add(part(legs, mat, { w: .008 }));
      const back = part(holedPanel(w * .94, .5, .05, [[0, .36, w * .3, .045], [0, .22, w * .3, .035]]), mat, { w: .008 }); back.position.set(0, seatH - .02, -d / 2 + .03); back.rotation.x = -.16; ch.add(back);
    }
    // A tie-on seat cushion on the top chair: gingham, puffed up with a button in the middle, two ties hanging at
    // the back. It squashes when the cat lands and the ties swing.
    const topCh = stack.children[n - 1], cw = w * .84, cd = d * .8, cth = .09;
    const cg = softBox(cw, cth, cd, .04, 6);
    deform(cg, (x, y, z) => { const up = (y / cth) ** 3, u = Math.max(0, 1 - (2 * x / cw) ** 2), v = Math.max(0, 1 - (2 * z / cd) ** 2); return [0, (u * v * .045 - .03 * Math.exp(-(x * x + z * z) / .004)) * up, 0]; });
    const P = cg.attributes.position, uv = new Float32Array(P.count * 2);
    for (let i = 0; i < P.count; i++) { uv[i * 2] = P.getX(i) / cw + .5; uv[i * 2 + 1] = P.getZ(i) / cd + .5; }
    cg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); cg.computeVertexNormals();
    const cc = pick(r, ['#e8457a', '#f2a516', '#58b968', '#8a4fb0']);
    const gingham = sharedTex('gingham' + cc, () => canvasTex(256, 256, (c, W) => {
      c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, W); c.fillStyle = cc; c.globalAlpha = .55;
      for (let i = 0; i < 8; i++) { c.fillRect(i * 32, 0, 16, W); c.fillRect(0, i * 32, W, 16); }
      c.globalAlpha = 1; c.strokeStyle = cc; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, W - 10);
      c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.setLineDash([7, 6]); c.strokeRect(18, 18, W - 36, W - 36);
    }));
    const cushion = new THREE.Group(); cushion.position.set(0, seatH - .01, .02); topCh.add(cushion);
    const cm = part(cg, M(0xffffff, { map: gingham, surface: 'fabric' }), { w: .008 }); cm.userData.ink.material.uniforms.c.value.set(cc).multiplyScalar(.35).lerp(new THREE.Color(0x1d1238), .4); cushion.add(cm);
    const btn = part(new THREE.SphereGeometry(.03, 12, 8), M(new THREE.Color(cc).getHex(), { surface: 'glossy' }), { w: .004 }); btn.position.y = cth + .018; btn.scale.y = .6; cushion.add(btn);
    const J = jiggles();
    for (const s of [-1, 1]) {
      const tie = new THREE.Group(); tie.position.set(s * (cw / 2 - .06), 0, -cd / 2 + .02); cushion.add(tie);
      const rb = part(roundBox(.045, .26, .012, .005), M(new THREE.Color(cc).getHex(), { surface: 'fabric' }), { w: .004 }); rb.position.y = -.26; tie.add(rb);
      const knot = part(new THREE.SphereGeometry(.03, 10, 8), M(new THREE.Color(cc).getHex(), { surface: 'fabric' }), { w: .004 }); tie.add(knot);
      tie.rotation.z = s * .08; J.add(tie, { axis: 'x', amp: .35, w: 8, k: 2.2, delay: s > 0 ? .05 : 0 });
    }
    // A price sticker still on the top chair's back and a few scuffs from the party hall (18 dic 2026); the whole
    // stack wobbles a little on its legs when the cat lands.
    const price = sharedTex('chairPrice', () => canvasTex(96, 64, (c, W, H) => { c.fillStyle = '#ffd84d'; c.beginPath(); c.roundRect(2, 2, W - 4, H - 4, 10); c.fill(); c.strokeStyle = '#e09a1a'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#2b2430'; c.font = '800 30px "Baloo 2", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$89', W / 2, H / 2 + 2); }));
    const stk = decal(price, .15, .1, V(w * .34, .4, .037)); stk.rotation.z = .12; topCh.children[2].add(stk); // on the backrest's front, low (the cushion's ties hide nothing there)
    const scuff = sharedTex('chairScuff', () => canvasTex(64, 64, (c, W) => { c.strokeStyle = 'rgba(60,50,60,.35)'; c.lineCap = 'round'; for (let i = 0; i < 7; i++) { c.lineWidth = 1 + Math.random() * 2; const x = Math.random() * W, y = Math.random() * W; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (Math.random() - .5) * 26, y + (Math.random() - .5) * 8); c.stroke(); } }));
    for (let i = 0; i < n; i++) { const sc = decal(scuff, .3, .14, V(span(r, -.2, .2) * w, seatH - .062, d / 2 + .002)); stack.children[i].add(sc); }
    J.add(stack, { axis: 'z', amp: .025, w: 16, k: 4, delay: .02 }); J.add(stack, { axis: 'x', amp: .018, w: 14, k: 4, delay: .05 });
    let sq = 9;
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) contact(g, .16, .16, true).position.set(x * (w / 2 - .04), .004, z * (d / 2 - .04) + .05);
    return { g, h: (n - 1) * step + seatH + .1, hit: { box: [w / 2 - .02, d / 2 - .08] }, foot: [w / 2, d / 2], moving: [stack],
      jolt: () => { J.jolt(); sq = 0; },
      tick: dt => { J.tick(dt); if (sq > 2) return; sq += dt; cushion.scale.y = 1 - .35 * Math.exp(-sq * 5) * Math.cos(sq * 14); cushion.scale.x = cushion.scale.z = 1 + .05 * Math.exp(-sq * 5) * Math.cos(sq * 14); } };
  },
  // Folded blankets, striped like a sarape, some with fringe: wide and soft, the easy one.
  // Painted (18 dic 2026, «pule en el orden que quieras»): same stack, sizes and stripes as before, now one soft
  // box per blanket on one sheet for the stack: the nap, a stitched hem round the top, the fold's crease on the
  // front, the folded layers on the other sides, a few pills. The care tag swings when the cat lands.
  cobijas(r) {
    const g = new THREE.Group(), n = 3 + Math.floor(r() * 3), pal = ['#e24b4b', '#f2a516', '#3d8fb5', '#4fae6a', '#9a6cc4', '#f28fb1', '#2f4858', '#fff4e0'];
    const S = new Sheet(120), list = [];
    let y = 0, top = [1.4, 1], tagAt = null;
    for (let i = 0; i < n; i++) {
      const w = span(r, 1.35, 1.6), d = span(r, .95, 1.1), t = span(r, .13, .18), b = t * .42, base = pick(r, pal), rot = span(r, -.09, .09);
      const seq = []; for (let k = 0; k < 14; k++) seq.push([pick(r, pal), (3 + r() * 12) / 256 * w, r() < .5]);
      const geo = softBox(w, t, d, b, 4, 3);
      deform(geo, (x, yy, z) => { const ex = (2 * x / w) ** 2, ez = (2 * z / d) ** 2; return [0, (yy / t) * .022 * (1 - ex) * (1 - ez), 0]; });
      const topR = S.rect(w, d), front = S.rect(w, t, 160), side = S.rect(d, t, 90), back = S.rect(w, t, 90), bot = S.rect(.1, .1, 20, base);
      const darkB = '#' + new THREE.Color(base).multiplyScalar(.62).getHexString(), lightB = '#' + new THREE.Color(base).lerp(new THREE.Color('#ffffff'), .35).getHexString();
      const stripes = (c, W, H) => { c.fillStyle = base; c.fillRect(-.05, -.05, W + .1, H + .1); let x = 6 / 256 * W; for (const [col, sw, on] of seq) { if (on) { c.fillStyle = col; c.fillRect(x, -.05, sw, H + .1); } x += sw + 6 / 256 * W; if (x > W) break; } };
      const nap = (c, W, H, k = 120) => { c.fillStyle = 'rgba(255,255,255,.09)'; for (let q = 0; q < k; q++) c.fillRect(span(r, 0, W), span(r, 0, H), .014, .004); c.fillStyle = 'rgba(30,20,50,.07)'; for (let q = 0; q < k; q++) c.fillRect(span(r, 0, W), span(r, 0, H), .01, .004); };
      S.on(topR, (c, W, H) => { stripes(c, W, H); nap(c, W, H, 260);
        stitches(c, [[.09, .09], [W - .09, .09], [W - .09, H - .09], [.09, H - .09], [.09, .09]], .025, .02, .008, lightB);
        for (let q = 0; q < 9; q++) { c.fillStyle = lightB; c.beginPath(); c.arc(span(r, .1, W - .1), span(r, .1, H - .1), .008, 0, 7); c.fill(); } });
      S.on(front, (c, W, H) => { stripes(c, W, H); nap(c, W, H, 60); const gr = c.createLinearGradient(0, H * .3, 0, H * .7); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, 'rgba(30,15,50,.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, H * .3, W, H * .4); });
      const layers = (c, W, H) => { c.fillStyle = base; c.fillRect(-.05, -.05, W + .1, H + .1); nap(c, W, H, 40); c.strokeStyle = darkB; c.lineWidth = .008; for (let k = 1; k < 4; k++) { const yy = H * k / 4; c.beginPath(); c.moveTo(0, yy); for (let x = 0; x <= W; x += .08) c.lineTo(x, yy + Math.sin(x * 11 + k * 2) * .005); c.stroke(); } };
      S.on(side, layers); S.on(back, layers);
      geo.userData.lay = () => boxUV(geo, [side, side, topR, bot, front, back]);
      geo.rotateY(rot); geo.translate(0, y, 0); list.push({ geo, base });
      if (r() < .5) g.add(new THREE.Mesh(merge(Array.from({ length: Math.floor((d - .2) / .055) }, (_, k) => [new THREE.CylinderGeometry(.011, .007, .1, 4), mat4(w / 2 + .012, t * .45 - .05, -d / 2 + .1 + k * .055, 0, 0, .12)]).map(([gg, m]) => [gg, new THREE.Matrix4().makeTranslation(0, y, 0).multiply(new THREE.Matrix4().makeRotationY(rot)).multiply(m)])), M(hex(base))));
      if (i === 1) tagAt = [span(r, -.3, .3) * w, y + t * .5, d / 2 + .02, rot];
      y += t - .006; top = [w, d];
    }
    const tex = S.build(); for (const c of list) c.geo.userData.lay();
    const body = skinned(merge(list.map(c => [c.geo, new THREE.Matrix4()])), tex, hex(list[0].base), { surface: 'fabric' }); list.forEach(c => c.geo.dispose());
    body.userData.ink.material.uniforms.c.value.set(0x3a2a5a); body.userData.ink.material.uniforms.w.value = .01; g.add(body);
    // The care tag of one blanket sticks out at the front, hinged at its top edge.
    const tag = new THREE.Group(); tag.position.set(tagAt[0], tagAt[1], tagAt[2] - .02); tag.rotation.y = tagAt[3]; g.add(tag);
    const tg = new THREE.Mesh(roundBox(.07, .006, .1, .002), M(0xffffff, { surface: 'fabric' })); tg.position.z = .05; tg.rotation.x = .9; tag.add(tg);
    const J = jiggles(); J.add(tag, { axis: 'x', amp: .5, w: 10, k: 2.6, delay: .03 });
    contact(g, 1.5, 1.05);
    return { g, h: y, hit: { box: [top[0] / 2, top[1] / 2] }, moving: [tag], jolt: () => J.jolt(), tick: dt => J.tick(dt) };
  },
  // Rolled rug lying down, a little flattened by its weight: a border at each end, fringe sticking out
  // and two rope ties with a knot. Land on the curved ridge.
  tapete(r) {
    const g = new THREE.Group(), R = span(r, .42, .5), L = span(r, 1.5, 1.85), ry = R * .9, rz = R * 1.08;
    const [a, b, c2] = pick(r, [['#c8383a', '#f2c14e', '#2f4858'], ['#3d8fb5', '#f6e3b4', '#c8383a'], ['#4fae6a', '#fff4e0', '#9a6cc4']]);
    // x runs around the roll, y along it: borders near both ends, a row of diamonds in between.
    const tex = canvasTex(512, 256, (c, W, H) => {
      c.fillStyle = a; c.fillRect(0, 0, W, H);
      for (const y of [10, H - 38]) { c.fillStyle = c2; c.fillRect(0, y, W, 28); c.fillStyle = b; c.fillRect(0, y + 10, W, 8); }
      c.fillStyle = b; for (let x = 0; x < W; x += 64) { c.beginPath(); c.moveTo(x + 32, 70); c.lineTo(x + 58, 128); c.lineTo(x + 32, 186); c.lineTo(x + 6, 128); c.closePath(); c.fill(); c.fillStyle = c2; c.beginPath(); c.arc(x + 32, 128, 9, 0, 7); c.fill(); c.fillStyle = b; }
      c.strokeStyle = b; c.lineWidth = 3; for (const y of [56, H - 56]) { c.beginPath(); for (let x = 0; x <= W; x += 8) c.lineTo(x, y + (x / 8 % 2 ? 5 : -5)); c.stroke(); }
      // Woven: warp and weft a shade off, worn paler where it's been walked on, a bit of dust (18 dic 2026).
      c.fillStyle = 'rgba(255,255,255,.07)'; for (let x = 0; x < W; x += 4) c.fillRect(x, 0, 1, H); c.fillStyle = 'rgba(0,0,0,.07)'; for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1);
      for (let i = 0; i < 5; i++) { const gr = c.createRadialGradient(0, 0, 0, 0, 0, 40); gr.addColorStop(0, 'rgba(255,245,225,.22)'); gr.addColorStop(1, 'rgba(255,245,225,0)'); c.save(); c.translate(span(r, 0, W), span(r, 60, H - 60)); c.scale(1.8, 1); c.fillStyle = gr; c.fillRect(-40, -40, 80, 80); c.restore(); }
      c.fillStyle = 'rgba(90,70,50,.18)'; for (let i = 0; i < 90; i++) c.fillRect(span(r, 0, W), span(r, 0, H), 2, 2);
    });
    const end = canvasTex(256, 256, (c, W) => { c.fillStyle = a; c.fillRect(0, 0, W, W); c.strokeStyle = darkerHex(a); c.lineWidth = 6; c.beginPath(); for (let t = 0; t < 30; t += .05) { const rr = t * 4.1; c.lineTo(128 + Math.cos(t) * rr, 128 + Math.sin(t) * rr); } c.stroke(); c.fillStyle = darkerHex(a); c.beginPath(); c.arc(128, 128, 10, 0, 7); c.fill(); });
    const body = new THREE.Group(); body.position.y = ry; body.scale.set(1, ry / R, rz / R); g.add(body);
    const roll = part(new THREE.CylinderGeometry(R, R, L, 48), [M(0xffffff, { map: tex }), M(0xffffff, { map: end }), M(0xffffff, { map: end })], { w: .012 });
    roll.userData.ink.material.uniforms.c.value.set(darkerHex(a)).multiplyScalar(.45);
    roll.rotation.z = Math.PI / 2; body.add(roll);
    // Fringe out of both ends, around the outer turn.
    const fr = []; for (const sx of [-1, 1]) for (let i = 0; i < 20; i++) { const t = i / 20 * Math.PI * 2; fr.push([new THREE.CylinderGeometry(.02, .013, .075, 5), mat4(sx * (L / 2 + .032), Math.cos(t) * R * .93, Math.sin(t) * R * .93, 0, 0, Math.PI / 2 + sx * .1)]); }
    // The fringe at each end is its own piece so it can flick when the cat lands.
    const fringe = [-1, 1].map(sx => { const f = new THREE.Mesh(merge(fr.filter(([, m]) => Math.sign(new THREE.Vector3().setFromMatrixPosition(m).x) === sx).map(([gg, m]) => [gg, new THREE.Matrix4().makeTranslation(-sx * (L / 2), 0, 0).multiply(m)])), M(0xf6ecd2)); f.position.x = sx * L / 2; body.add(f); return f; });
    const rope = M(0xd9b98c);
    for (const f of [-.3, .3]) {
      const t = part(new THREE.TorusGeometry(R + .014, .028, 8, 44), rope, { w: .006 }); t.rotation.y = Math.PI / 2; t.position.x = f * L; body.add(t);
      const knot = merge([[new THREE.SphereGeometry(.05, 12, 8), mat4(f * L, R + .02, 0)], [new THREE.CylinderGeometry(.016, .012, .16, 6), mat4(f * L + .03, R - .02, .09, .9, 0, -.3)], [new THREE.CylinderGeometry(.016, .012, .13, 6), mat4(f * L - .03, R - .03, .08, 1.1, 0, .4)]]);
      const k = part(knot, rope, { w: .006 }); body.add(k);
    }
    const J = jiggles(); fringe.forEach((f, i) => J.add(f, { axis: 'x', amp: .18, w: 13, k: 3, delay: i * .04 }));
    contact(g, L + .1, rz * 1.3);
    return { g, h: 2 * ry, hit: { box: [L / 2, rz * .9] }, moving: fringe, jolt: () => J.jolt(), tick: dt => J.tick(dt), top: (x = 0, z = 0) => ry + ry * Math.sqrt(Math.max(0, 1 - (z / rz) ** 2)) };
  },
  // Plaid market bag, full and closed, handles hanging on the sides (Mau: no groceries on top).
  bolsa(r) {
    const g = new THREE.Group(), w = span(r, 1.0, 1.2), h = span(r, .7, .82), d = span(r, .7, .8);
    const [a, b, c2] = pick(r, [['#e24b4b', '#2f6f9f', '#fff4e0'], ['#3d8fb5', '#e24b4b', '#ffffff'], ['#4fae6a', '#f2a516', '#ffffff']]);
    // Woven plastic (18 dic 2026): the same check, with the flat strands of raffia crossing over and under.
    const tex = sharedTex('bolsa' + a, () => { const t = canvasTex(128, 128, (c, W) => { c.fillStyle = c2; c.fillRect(0, 0, W, W); c.globalAlpha = .75; c.fillStyle = a; c.fillRect(0, 0, W, W * .42); c.fillRect(0, 0, W * .42, W); c.globalAlpha = 1; c.fillStyle = b; c.fillRect(0, W * .66, W, 7); c.fillRect(W * .66, 0, 7, W);
      for (let y = 0; y < W; y += 4) for (let x = (y / 4 % 2) * 4; x < W; x += 8) { c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(x, y, 4, 3); c.fillStyle = 'rgba(0,0,0,.09)'; c.fillRect(x + 4, y, 4, 1); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3.2, 3.2); return t; });
    // Full: the sides bulge, the top sags a little in the middle.
    const bg = roundBox(w, h, d, .08), bp = bg.attributes.position;
    for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), u = y / h, mid = Math.sin(Math.min(1, Math.max(0, u)) * Math.PI); bp.setXYZ(i, x * (1 + .05 * mid), y - (u > .9 ? .03 * (1 - (2 * x / w) ** 2) : 0), z * (1 + .07 * mid)); }
    bg.computeVertexNormals(); g.add(part(bg, M(0xffffff, { map: tex })));
    // The zipper along the top, its pull hanging at the front; the pull swings when the cat lands.
    const zip = new THREE.Mesh(new THREE.BoxGeometry(.05, .012, d * .86), M(0x2f2a30)); zip.position.y = h - .028; g.add(zip);
    const teeth = new THREE.Mesh(merge(Array.from({ length: Math.floor(d * .86 / .03) }, (_, k) => [new THREE.BoxGeometry(.03, .01, .012), mat4(0, h - .02, -d * .43 + k * .03)])), M(0xc9ccd4, { surface: 'glossy' })); g.add(teeth);
    const pull = new THREE.Group(); pull.position.set(0, h - .02, d * .43); g.add(pull);
    const tab = part(roundBox(.04, .012, .08, .005), M(0xc9ccd4, { surface: 'glossy' }), { w: .004 }); tab.position.set(0, -.04, .02); tab.rotation.x = 1.2; pull.add(tab);
    const hem = part(roundBox(w + .012, .06, d + .012, .03), M(hex(a)), { w: .006 }); hem.position.y = h - .11; g.add(hem);
    const J = jiggles(), moving = [];
    J.add(pull, { axis: 'x', amp: .6, w: 12, k: 2.4, delay: .02 }); moving.push(pull);
    for (const z of [-1, 1]) { const pv = new THREE.Group(); pv.position.set(0, h - .06, z * (d / 2 + .035) * 1.07); g.add(pv); const hd = part(new THREE.TorusGeometry(.2, .03, 8, 20, Math.PI), M(hex(a)), { w: .006 }); hd.rotation.z = Math.PI; pv.add(hd); moving.push(pv); J.add(pv, { axis: 'x', amp: z * .3, w: 9, k: 2.5, delay: z > 0 ? .02 : .06 }); }
    contact(g, w, d);
    return { g, h, hit: { box: [w / 2, d / 2] }, moving, jolt: () => J.jolt(), tick: dt => J.tick(dt) };
  },
  // Kitchen stove: black top with four grates (sometimes a comal), knobs and an oven door with a window.
  estufa(r) {
    const g = new THREE.Group(), w = span(r, 1.15, 1.35), h = span(r, .95, 1.08), d = span(r, .85, .95);
    const col = pick(r, [0xf2f0ea, 0xf3e6c8, 0xe9b872]);
    const body = new THREE.Group(); body.position.y = .06; g.add(body); const hb = h - .06, fz = d / 2;
    body.add(part(roundBox(w, hb, d, .06), M(col, { surface: 'enamel' })));
    feet(g, w, d, 0x2f2a30, .12);
    const plate = new THREE.Mesh(roundBox(w - .04, .03, d - .04, .012), M(0x3c3f48, { surface: 'glossy' })); plate.position.y = hb - .012; body.add(plate);
    const spots = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [x * w * .23, z * d * .22]);
    const gr = []; for (const [x, z] of spots) { gr.push([new THREE.TorusGeometry(.17, .018, 6, 28), mat4(x, hb + .045, z, Math.PI / 2)]); for (const a of [0, Math.PI / 2]) gr.push([new THREE.BoxGeometry(.38, .025, .025), mat4(x, hb + .045, z, 0, a)]); gr.push([new THREE.CylinderGeometry(.08, .095, .04, 16), mat4(x, hb + .02, z)]); }
    // Grates and comal rattle when the cat lands.
    const grates = new THREE.Group(); body.add(grates); grates.add(part(merge(gr), M(0x2a2a32, { surface: 'glossy' }), { w: .006 }));
    const J = jiggles(), moving = [grates]; J.add(grates, { axis: 'z', amp: .006, w: 40, k: 7, hop: .008 });
    if (r() < .6) { const [x, z] = pick(r, spots); const comal = part(new THREE.CylinderGeometry(.23, .21, .025, 32), M(0x34343e, { surface: 'glossy' }), { w: .006 }); comal.position.set(x, hb + .07, z); body.add(comal); moving.push(comal); J.add(comal, { axis: 'x', amp: .03, w: 26, k: 5, hop: .02, delay: .02 }); }
    // The knob strip: a little flame under each knob, ticks for low and high.
    const sc = '#' + new THREE.Color(darker(col, .9)).getHexString(), stripTex = canvasTex(512, 64, (c, W, H) => {
      c.fillStyle = sc; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 4; i++) { const x = ((i - 1.5) * (w - .3) / 3 + (w - .1) / 2) / (w - .1) * W;
        c.fillStyle = '#e76f51'; c.beginPath(); c.moveTo(x + 22, H * .78); c.quadraticCurveTo(x + 32, H * .5, x + 26, H * .22); c.quadraticCurveTo(x + 22, H * .45, x + 18, H * .36); c.quadraticCurveTo(x + 13, H * .55, x + 22, H * .78); c.fill();
        c.fillStyle = '#5a5560'; for (const a of [-.9, -.45, 0]) { c.beginPath(); c.arc(x - 28 + Math.cos(a) * 3, H / 2 + Math.sin(a) * 18, 2.4, 0, 7); c.fill(); } }
    });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(w - .1, .13, .02), M(0xffffff, { map: stripTex, surface: 'enamel' })); strip.position.set(0, hb - .11, fz + .004); body.add(strip);
    for (let i = 0; i < 4; i++) { const k = part(new THREE.CylinderGeometry(.055, .06, .06, 18), M(0x2f2a30, { surface: 'glossy' }), { w: .006 }); k.rotation.x = Math.PI / 2; k.position.set((i - 1.5) * (w - .3) / 3, hb - .11, fz + .03); body.add(k); }
    // The oven door hangs on a hinge at its foot and drops open when the cat lands: inside, a tray of conchas.
    const dh = hb * .58, od = new THREE.Group(); od.position.set(0, .06, fz + .012); body.add(od);
    const door = part(new THREE.BoxGeometry(w - .16, dh, .03), M(darker(col, .96), { surface: 'enamel' }), { w: .006 }); door.position.set(0, dh / 2, 0); od.add(door);
    // Through the oven window: a tray of conchas.
    const ovenTex = canvasTex(256, 144, (c, W, H) => {
      c.fillStyle = '#1f2538'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(255,170,80,.12)'; c.fillRect(0, H * .5, W, H * .5);
      c.strokeStyle = '#3a4058'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, H * .7); c.lineTo(W, H * .7); c.stroke();
      c.fillStyle = '#5a5f70'; c.fillRect(W * .12, H * .62, W * .76, 8);
      for (const x of [.27, .5, .73]) { c.fillStyle = '#e9b872'; c.beginPath(); c.ellipse(W * x, H * .6, 26, 16, 0, Math.PI, 0); c.fill(); c.fillStyle = x === .5 ? '#f6d6a8' : '#f7e8d0'; c.beginPath(); c.ellipse(W * x, H * .56, 22, 11, 0, Math.PI, 0); c.fill(); c.strokeStyle = '#d9a066'; c.lineWidth = 1.6; for (const k of [-10, 0, 10]) { c.beginPath(); c.moveTo(W * x + k, H * .47); c.lineTo(W * x + k * 1.3, H * .58); c.stroke(); } }
    });
    const win = new THREE.Mesh(new THREE.BoxGeometry(w * .5, dh * .42, .02), M(0xffffff, { map: ovenTex, surface: 'glossy' })); win.position.set(0, dh * .45, .018); od.add(win);
    od.add(shine(.05, dh * .3, V(-w * .14, dh * .46, .03), .35));
    const cave = new THREE.Mesh(new THREE.PlaneGeometry(w - .22, dh - .08), flat(0xffffff, { map: ovenTex })); cave.position.set(0, .06 + dh / 2, fz + .002); body.add(cave);
    const by = dh - .08, bar = part(new THREE.CylinderGeometry(.025, .025, w * .62, 12), M(0xc9cfd2, { surface: 'glossy' }), { w: .006 }); bar.rotation.z = Math.PI / 2; bar.position.set(0, by, .068); od.add(bar);
    // A checked kitchen towel hung over the bar; it swings when the cat lands.
    const tc = pick(r, ['#d9483b', '#3d8fb5', '#4fae6a']), hang = new THREE.Group(); hang.position.set(span(r, -.2, .2) * w, by, .068); od.add(hang); const towel = new THREE.Group(); towel.rotation.y = span(r, -.15, .15); hang.add(towel);
    const ttex = sharedTex('towel' + tc, () => canvasTex(64, 96, (c, W, H) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, H); c.globalAlpha = .6; c.fillStyle = tc; for (let i = 0; i < W; i += 16) c.fillRect(i, 0, 8, H); for (let j = 0; j < H; j += 16) c.fillRect(0, j, W, 8); c.globalAlpha = 1; c.fillRect(0, H - 10, W, 4); }));
    const all = { uv: [0, 0, 1, 1] }, tw = part(boxUV(softBox(.3, .42, .02, .008, 1, 1), [all, all, all, all, all, all]), M(0xffffff, { map: ttex, surface: 'fabric' }), { w: .005 });
    tw.position.set(0, -.4, .035); tw.rotation.x = .05; towel.add(tw);
    const fold = part(boxUV(softBox(.3, .1, .02, .008, 1, 1), [all, all, all, all, all, all]), M(0xffffff, { map: ttex, surface: 'fabric' }), { w: .005 }); fold.position.set(0, -.08, -.03); towel.add(fold);
    moving.push(od); J.add(towel, { axis: 'x', amp: .22, w: 8, k: 2.2, delay: .05 });
    const D = popDoor(od, 'x', 1.25, .6);
    contact(g, w, d);
    const ht = h + .06;
    return { g, h: ht, hit: { box: [w / 2, d / 2] }, moving, jolt: () => { J.jolt(); D.go(); }, tick: dt => { J.tick(dt); D.tick(dt); hang.rotation.x = -od.rotation.x * .7; } };
  },
});
const darkerHex = c => '#' + new THREE.Color(c).multiplyScalar(.6).getHexString();

export const HOME = ['caja', 'lavadora', 'puff', 'maleta', 'torre', 'libros', 'banco', 'canasta', 'olla', 'microondas', 'frigobar', 'tele', 'sillas', 'cobijas', 'estufa', 'tapete', 'bolsa'];
// Pieces join the game as the score grows (Mau, 15 dic 2026): wide and flat first, round and small later.
export const HOME_TIERS = [
  { at: 0, add: ['caja', 'maleta', 'libros', 'cobijas', 'lavadora', 'puff', 'estufa'] },
  { at: 20, add: ['canasta', 'microondas', 'bolsa', 'tele', 'frigobar', 'torre'] },
  { at: 50, add: ['olla', 'tapete', 'sillas'] },
  { at: 100, add: ['banco'] },
];
export const homeAt = score => HOME_TIERS.filter(t => score >= t.at).flatMap(t => t.add);
export const MERCADO = ['huacal', 'costal', 'sandia', 'chiles', 'bascula'];
export const CALLE = ['bote', 'tambo', 'llantas', 'jardinera', 'rejas'];
// Second batch for Casa, to vote (15 dic 2026); not in the game until approved.
// Votes (15 dic 2026): all went into HOME except garrafon, which is out (top too small; maybe for advanced levels).
export const CASA_NUEVOS = ['garrafon', 'olla', 'microondas', 'frigobar', 'tele', 'sillas', 'cobijas', 'tapete', 'bolsa', 'estufa'];
// Display names for the player (Spanish).
export const NAMES = { caja: 'Caja', torre: 'Torre de cajas', lavadora: 'Lavadora', maleta: 'Maleta', libros: 'Libros', puff: 'Puf', banco: 'Banco alto', canasta: 'Canasta de ropa', huacal: 'Huacal de fruta', costal: 'Costal de frijol', sandia: 'Sandía', chiles: 'Canasta de chiles', bascula: 'Báscula', bote: 'Bote de basura', tambo: 'Tambo', llantas: 'Llantas', jardinera: 'Jardinera', rejas: 'Rejas de refresco', garrafon: 'Garrafón de agua', olla: 'Olla de barro', microondas: 'Microondas', frigobar: 'Frigobar', tele: 'Tele de bulto', sillas: 'Sillas apiladas', cobijas: 'Cobijas dobladas', tapete: 'Tapete enrollado', bolsa: 'Bolsa del mandado', estufa: 'Estufa' };

// Fewer draw calls (the phone draws every mesh twice: colour and shadow): every still mesh under root that shares
// a material with others becomes one mesh. Nodes in skip (and all below them) move, so they are left alone.
const matKey = m => [m.type, m.color?.getHex(), m.map?.uuid, m.transparent, m.opacity, m.side, m.userData.spec].join('|');
export function compact(root, skip = []) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), bins = new Map();
  const walk = o => {
    for (const c of [...o.children]) {
      if (skip.includes(c) || o.userData.ink === c) continue;
      if (c.isMesh && !Array.isArray(c.material) && !c.children.some(k => k !== c.userData.ink)) {
        const ink = c.userData.ink, key = matKey(c.material) + '|' + (ink ? ink.material.uniforms.w.value : 'no');
        if (!bins.has(key)) bins.set(key, []);
        bins.get(key).push(c);
      } else walk(c);
    }
  };
  walk(root);
  for (const list of bins.values()) {
    if (list.length < 2) continue;
    const geo = merge(list.map(m => [m.geometry, inv.clone().multiply(m.matrixWorld)]));
    const first = list[0], ink = first.userData.ink;
    const one = ink ? part(geo, first.material, { w: ink.material.uniforms.w.value, cast: list.some(m => m.castShadow) }) : new THREE.Mesh(geo, first.material);
    if (!ink) { one.castShadow = list.some(m => m.castShadow); one.receiveShadow = list.some(m => m.receiveShadow); one.renderOrder = first.renderOrder; }
    for (const m of list) m.parent.remove(m);
    root.add(one);
  }
  return root;
}

// How far a piece reaches from its center along a direction (for spacing). `space` is for spacing only
// (the toy train's track is long but low: it must not count as a wall).
export const reach = (p, dir) => { const f = p.space || p.foot || p.hit.box; return f ? (Math.abs(dir.x) > .5 ? f[0] : f[1]) : p.hit.r + .06; };

// Every piece made here comes out compacted (17 dic 2026: the plain pieces were drawn part by part, 30% more draws
// than needed). Parts that move are listed in p.moving and stay apart. Little parts (knobs, magnets, a sock) don't
// cast: their shadow can't be seen, and each caster is drawn again into the shadow map.
export function tidy(g, moving = []) { compact(g, moving); return noTinyShadows(g); }
export function noTinyShadows(g) {
  g.updateMatrixWorld(true);
  const s = new THREE.Vector3();
  g.traverse(o => { if (!o.isMesh || !o.castShadow) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); o.getWorldScale(s); if (o.geometry.boundingSphere.radius * Math.max(s.x, s.y, s.z) < .12) o.castShadow = false; });
  return g;
}
for (const k of Object.keys(PROPS)) {
  const make = PROPS[k];
  PROPS[k] = (...a) => { const p = make(...a); tidy(p.g, p.moving || []); return p; };
}
