// The living pieces (approved 15 dic 2026, Mau: «todas van»): each one does something when the cat lands.
// Shared by the game (js/game.js) and the ideas page (dev/vivas.html). A maker takes an env from its host:
//   run(generator) — step it every frame with dt;  dust(at, n, col, spread, size);  ring(at, size, col, delay, life);
//   add(mesh) / remove(mesh) — short-lived meshes;  riding(p) — the cat stands on p;  turn(dA) — turn the cat;
//   holding(p) — the cat is charging on p;  carry(p, dA) — carry the cat round p's centre (it keeps facing
//   where it looks while charging);  sfx(name).
// A piece returns { g, h, hit, top() } like props.js, plus what the host reads: start() (on landing), tick(dt),
// soft, magnet, bounce, slide, aim, boost(), opened, closed, state.
import * as THREE from 'three';
import { M, flat, part, canvasTex } from './look.js';
import { seeded, roundBox, roundCyl, merge, compact, PROPS, NAMES, HOME_TIERS } from './props.js';
import { NUEVAS } from './nuevas.js';
import { softBox, deform } from './skin.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = x => Math.min(1, Math.max(0, x));
const smooth = u => { u = clamp01(u); return u * u * (3 - 2 * u); };
const easeIn = u => clamp01(u) ** 3;
// A damped spring from 0 to 1 (overshoots a little).
const spring = (t, k = 6, w = 10) => t <= 0 ? 0 : 1 - Math.exp(-k * t) * (Math.cos(w * t) + k / w * Math.sin(w * t));
// Drawn textures are made once and shared by every copy of a piece.
const cache = {}, once = (k, f) => cache[k] ??= (t => (t.userData.shared = true, t))(f()); // shared: the game never frees them
/* ---------- Shared drawing helpers ---------- */
function decal(tex, w, h, p, rotY = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat(0xffffff, { map: tex, transparent: true })); m.position.copy(p); m.rotation.y = rotY; return m; }
const footprint = (g, w, d, round = false, o = .34) => { const m = new THREE.Mesh(round ? new THREE.CircleGeometry(.5, 48).scale(w, d, 1) : new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: 0x2a2160, transparent: true, opacity: o, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .004; g.add(m); return m; };


/* ---------- Fragile box: the tape peels off and the flaps spring open ---------- */
const CARD = 0xd9a066, TAPE = 0xf3dfae;
const stampTex = (text, col) => canvasTex(256, 128, (c, w, h) => {
  c.strokeStyle = col; c.lineWidth = 7; c.beginPath(); c.roundRect(14, 22, w - 28, h - 44, 12); c.stroke();
  c.fillStyle = col; c.font = `800 ${h * .36}px "Baloo 2", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 3);
});
// Our own "handle with care" mark: a cup with a little heart.
const cupTex = col => canvasTex(128, 128, (c) => {
  c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 8; c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath(); c.moveTo(30, 30); c.lineTo(86, 30); c.lineTo(80, 92); c.quadraticCurveTo(58, 102, 36, 92); c.closePath(); c.stroke();
  c.beginPath(); c.arc(94, 58, 13, -1.3, 1.3); c.stroke();
  c.beginPath(); c.moveTo(58, 74); c.bezierCurveTo(40, 60, 46, 46, 58, 54); c.bezierCurveTo(70, 46, 76, 60, 58, 74); c.fill();
});
function fragil(env) {
  const g = new THREE.Group();
  const w = 1.45, d = 1.3, h = .92, card = M(CARD, { surface: 'cardboard' });
  g.add(part(roundBox(w, h, d, .05), card));
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(w - .1, d - .1), M(0x6e4526)); inside.rotation.x = -Math.PI / 2; inside.position.y = h + .002; g.add(inside);
  // Crumpled packing paper, hidden until the box opens.
  const crumple = [];
  for (let i = 0; i < 6; i++) { const r = seeded(50 + i); crumple.push([new THREE.IcosahedronGeometry(.16 + r() * .06, 0), new THREE.Matrix4().compose(V((r() - .5) * (w - .45), 0, (r() - .5) * (d - .45)), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 3, r() * 3, r() * 3)), V(1, 1, 1))]); }
  const paperM = part(merge(crumple), M(0xf7f0e2, { surface: 'paper' }), { w: .006 }); paperM.position.y = h - .03; paperM.scale.setScalar(.001); g.add(paperM);
  const paper = [paperM];
  // Inner flaps (front/back) under the outer ones (left/right), all hinged at the rim.
  const inner = [1, -1].map(s => { const hg = new THREE.Group(); hg.position.set(0, h + .002, s * d / 2); const f = part(roundBox(w - .05, .02, d / 2 - .015, .008), card, { w: .006 }); f.position.z = -s * (d / 4); hg.add(f); g.add(hg); return { hg, s }; });
  const outer = [1, -1].map(s => { const hg = new THREE.Group(); hg.position.set(s * w / 2, h + .022, 0); const f = part(roundBox(w / 2 - .012, .02, d - .02, .008), card, { w: .006 }); f.position.x = -s * (w / 4); hg.add(f); g.add(hg); return { hg, s }; });
  g.add(decal(once('fragil', () => stampTex('FRÁGIL', '#d9483b')), .8, .4, V(w / 2 + .004, h * .45, 0), Math.PI / 2));
  g.add(decal(once('taza', () => cupTex('#d9483b')), .3, .3, V(-w * .28, h * .5, d / 2 + .004)));
  footprint(g, w * 1.04, d * 1.04);
  // Tape: one strip from low on the front, over the edge, along the top seam. Peeling lifts it from the front end.
  const hf = .34, Ltot = hf + d, tw = .3, ty = h + .046, tz = d / 2 + .006, N = 80;
  const P = u => u < hf ? [tz, ty - hf + u] : [tz - (u - hf), ty];
  const tpos = new Float32Array((N + 1) * 6), idx = [];
  for (let i = 0; i < N; i++) { const a = 2 * i; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const tgeo = new THREE.BufferGeometry(); tgeo.setAttribute('position', new THREE.BufferAttribute(tpos, 3)); tgeo.setIndex(idx);
  const tapeM = M(TAPE, { surface: 'enamel', transparent: true, opacity: .92, side: THREE.DoubleSide });
  const tape = new THREE.Mesh(tgeo, tapeM); tape.castShadow = true; g.add(tape);
  let peelAt = V();
  function setTape(L) {
    const Lc = Math.min(L, Ltot - 1e-4), onFront = Lc < hf, t = onFront ? [0, 1] : [-1, 0], n = onFront ? [1, 0] : [0, 1];
    let [cz, cy] = P(Lc), prevU = Lc; peelAt.set(0, cy, cz);
    for (let i = N; i >= 0; i--) {
      const u = i / N * Ltot; let z, y;
      if (u >= L) [z, y] = P(u);
      else {
        const step = prevU - u, q = L - u - step / 2, ph = Math.min(2.8, .35 + q * 2.6);
        cz += (-t[0] * Math.cos(ph) + n[0] * Math.sin(ph)) * step; cy += (-t[1] * Math.cos(ph) + n[1] * Math.sin(ph)) * step; z = cz; y = cy; prevU = u;
      }
      tpos.set([-tw / 2, y, z, tw / 2, y, z], i * 6);
    }
    tgeo.attributes.position.needsUpdate = true; tgeo.computeVertexNormals(); tgeo.computeBoundingSphere();
  }
  setTape(0);
  compact(g, [tape, ...paper, ...inner.map(o => o.hg), ...outer.map(o => o.hg)]);
  const PEEL = 2.6; // long enough to charge a full jump after landing
  const p = { g, h: ty, hit: { box: [w / 2, d / 2] }, top: () => ty, opened: false, PEEL };
  p.start = () => env.run((function* () {
    let t = 0;
    while (t < PEEL) {
      const dt = yield; t += dt; const k = t / PEEL;
      setTape(Ltot * (.04 + .96 * k ** 1.5));
      for (const o of outer) o.hg.rotation.z = -o.s * .06 * k * k; // the flaps push up as the tape lets go
      if (Math.random() < dt * 8) { env.sfx('rip'); env.dust(g.localToWorld(peelAt.clone()), 1, TAPE, .3, .7); }
    }
    // The tape lets go and flies off; the flaps spring open, paper pops out.
    p.opened = true; env.sfx('open'); env.dust(g.position.clone().add(V(0, h + .1, 0)), 10, 0xe6c391, 1.1);
    const tv = V(.4, 2.6, 1.2); t = 0;
    while (t < 1.2) {
      const dt = yield; t += dt;
      tv.y -= 6 * dt; tape.position.addScaledVector(tv, dt); tape.rotation.x += dt * 3; tapeM.opacity = .92 * clamp01(1 - (t - .5) / .6);
      for (const o of outer) o.hg.rotation.z = -o.s * (.06 + 2.05 * spring(t, 6, 11));
      for (const o of inner) o.hg.rotation.x = o.s * 1.75 * spring(t - .08, 6, 11);
      paperM.scale.setScalar(Math.max(.001, spring(t - .1, 7, 14)));
    }
    tape.visible = false;
  })());
  return p;
}

/* ---------- Gelatin (approved as it is) ---------- */
function gelatina(env) {
  const g = new THREE.Group();
  const plateH = .07;
  g.add(part(roundCyl(1.02, plateH, .03, 56), M(0xfbfaf4, { surface: 'enamel' })));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.97, .028, 8, 64), M(0x2f6fb5, { surface: 'enamel' })); rim.rotation.x = Math.PI / 2; rim.position.y = plateH; g.add(rim);
  const wob = new THREE.Group(); wob.position.y = plateH; g.add(wob);
  const H = .78, R0 = .8, R1 = .6, layers = [[0, .27, 0xe8445a], [.27, .52, 0xf6e2a8], [.52, 1, 0x58b968]];
  const rad = u => lerp(R0, R1, u) - Math.sin(u * Math.PI) * .02;
  for (const [u0, u1, col] of layers) {
    const pts = [new THREE.Vector2(0, u0 * H)];
    for (let i = 0; i <= 8; i++) { const u = lerp(u0, u1, i / 8); pts.push(new THREE.Vector2(rad(u), u * H)); }
    if (u1 === 1) { for (let i = 1; i <= 5; i++) { const a = i / 5 * Math.PI / 2; pts.push(new THREE.Vector2(R1 - .09 + Math.cos(a) * .09 - (i === 5 ? R1 - .09 : 0), H - .09 + Math.sin(a) * .09)); } pts.push(new THREE.Vector2(0, H)); }
    else pts.push(new THREE.Vector2(0, u1 * H));
    const geo = new THREE.LatheGeometry(pts, 64), ps = geo.attributes.position, v = V();
    for (let i = 0; i < ps.count; i++) { v.fromBufferAttribute(ps, i); const r = Math.hypot(v.x, v.z); if (r < .01) continue; const k = 1 + Math.cos(Math.atan2(v.x, v.z) * 10) * .055 * Math.min(1, r / .5); ps.setXYZ(i, v.x * k, v.y, v.z * k); }
    geo.computeVertexNormals();
    wob.add(part(geo, M(col, { surface: 'glossy' }), { w: .009 }));
  }
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, r = R1 - .12;
    const cream = part(new THREE.SphereGeometry(.085, 14, 10), M(0xfffdf6, { surface: 'enamel' }), { w: .007 }); cream.scale.y = .8; cream.position.set(Math.sin(a) * r, H + .03, Math.cos(a) * r); wob.add(cream);
    if (i % 2 === 0) { const ch = part(new THREE.SphereGeometry(.06, 14, 10), M(0xc81d3a, { surface: 'glossy' }), { w: .007 }); ch.position.set(Math.sin(a) * r, H + .12, Math.cos(a) * r); wob.add(ch); }
  }
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(.08, .42), flat(0xffffff, { transparent: true, opacity: .6 })); sh.position.set(-.32, H * .5, .62); sh.rotation.set(0, -.45, .15); wob.add(sh);
  compact(wob); compact(g, [wob]);
  const p = { g, h: plateH + H, hit: { r: R1 }, wob, bounce: true };
  p.top = () => plateH + H * wob.scale.y;
  p.start = () => { env.sfx('boing'); env.run((function* () { let t = 0; while (t < 2.2) { const dt = yield; t += dt; const s = .22 * Math.exp(-t * 2.6) * Math.cos(t * 13 - .3); wob.scale.set(1 + s * .55, 1 - s, 1 + s * .55); wob.rotation.z = Math.sin(t * 9) * .03 * Math.exp(-t * 2); } wob.scale.set(1, 1, 1); })()); };
  return p;
}

/* ---------- Floor cushion: soft, and it eases you into the middle ---------- */
function almohada(env) {
  const g = new THREE.Group();
  const w = 1.9, d = 1.55, h = .62, ex = w / 2, ez = d / 2;
  const tex = once('cojin', () => canvasTex(256, 256, (c, s) => { c.fillStyle = '#f3a0b4'; c.fillRect(0, 0, s, s); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const cx = (x + (y % 2) * .5) * 32 + 8, cy = y * 32 + 16; c.fillStyle = '#fff4f6'; for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; c.beginPath(); c.arc(cx + Math.cos(a) * 5, cy + Math.sin(a) * 5, 3.2, 0, 7); c.fill(); } c.fillStyle = '#f2c14e'; c.beginPath(); c.arc(cx, cy, 2.6, 0, 7); c.fill(); } }));
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 2);
  const pinch = (x, z) => [x * (1 - .09 * (1 - (z / ez) ** 2)), z * (1 - .09 * (1 - (x / ex) ** 2))];
  const puff = (x, z) => Math.sqrt(Math.max(0, 1 - (x / ex) ** 2)) * Math.sqrt(Math.max(0, 1 - (z / ez) ** 2));
  const geo = new THREE.BoxGeometry(w, h, d, 28, 6, 24), ps = geo.attributes.position, v = V();
  for (let i = 0; i < ps.count; i++) { v.fromBufferAttribute(ps, i); const f = puff(v.x, v.z), [px, pz] = pinch(v.x, v.z); ps.setXYZ(i, px, h / 2 + v.y * (.22 + .78 * f), pz); }
  geo.computeVertexNormals();
  g.add(part(geo, M(0xffffff, { map: tex, surface: 'fabric' })));
  const seam = [], N = 160;
  for (let i = 0; i < N; i++) { const t = i / N * 4, k = Math.floor(t), u = t - k, pt = [[-ex + u * w, ez], [ex, ez - u * d], [ex - u * w, -ez], [-ex, -ez + u * d]][k]; const [px, pz] = pinch(pt[0], pt[1]); seam.push(V(px, h / 2, pz)); }
  g.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seam, true), 200, .032, 6, true), M(0xfff8f0, { surface: 'fabric' }), { w: .006 }));
  const topY = (x, z) => h / 2 + h / 2 * (.22 + .78 * puff(x, z));
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, r = .36, x = Math.cos(a) * r, z = Math.sin(a) * r; const s = new THREE.Mesh(new THREE.BoxGeometry(.075, .012, .022), flat(0xffffff)); s.position.set(x, topY(x, z) + .004, z); s.rotation.y = -a + Math.PI / 2; g.add(s); }
  const btn = part(roundCyl(.09, .05, .02, 24), M(0xd8698f, { surface: 'glossy' }), { w: .006 }); btn.position.y = h - .03; g.add(btn);
  footprint(g, w * 1.02, d * 1.02, true);
  // Soft (sinks on landing) and a magnet: landing near the middle slides the cat into it and counts as Centro.
  compact(g);
  return { g, h, hit: { box: [ex, ez] }, top: () => h * g.scale.y, soft: .3, magnet: .55 };
}

/* ---------- Ice block (approved as it is) ---------- */
function hielo(env) {
  const g = new THREE.Group();
  const w = 1.4, d = 1.3, h = .78;
  g.add(part(roundBox(w, h, d, .13), M(0xb6e4f7, { surface: 'glossy', transparent: true, opacity: .93 })));
  const frost = once('hielo', () => canvasTex(256, 256, (c, s) => { const r = seeded(4); c.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) { c.globalAlpha = .35 + r() * .5; c.beginPath(); c.ellipse(r() * s, r() * s, 8 + r() * 26, 6 + r() * 14, r() * 3, 0, 7); c.fill(); } c.globalAlpha = 1; c.strokeStyle = '#ffffff'; c.lineWidth = 3; for (let i = 0; i < 6; i++) { const x0 = r() * s, y0 = r() * s; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + 30 * (r() - .5), y0 + 30 * (r() - .5)); c.stroke(); } }));
  const top = new THREE.Mesh(new THREE.PlaneGeometry(w - .2, d - .2), flat(0xffffff, { map: frost, transparent: true, opacity: .85, depthWrite: false })); top.rotation.x = -Math.PI / 2; top.position.y = h + .003; g.add(top);
  for (const [sx, sy, sh] of [[-.36, .44, .44], [-.24, .36, .24], [.4, .5, .18]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.05, sh), flat(0xffffff, { transparent: true, opacity: .8 })); m.position.set(sx, sy, d / 2 + .004); m.rotation.z = -.5; g.add(m); }
  for (let i = 0; i < 7; i++) { const r = seeded(30 + i); const b = new THREE.Mesh(new THREE.CircleGeometry(.018 + r() * .025, 12), flat(0xeefaff, { transparent: true, opacity: .9 })); b.position.set((r() - .5) * (w - .4), .15 + r() * (h - .35), d / 2 + .004); g.add(b); }
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(.5, 48).scale(w * 1.35, d * 1.3, 1), new THREE.MeshBasicMaterial({ color: 0x6fc3e6, transparent: true, opacity: .55, depthWrite: false })); puddle.rotation.x = -Math.PI / 2; puddle.position.y = .003; g.add(puddle);
  footprint(g, w * 1.02, d * 1.02, false, .3);
  compact(g);
  return { g, h, hit: { box: [w / 2, d / 2] }, top: () => h, slide: .5 };
}

/* ---------- Crate on balloons: rises, tops out, the balloons pop ---------- */
const UP = V(0, 1, 0);
function globo(env) {
  const g = new THREE.Group();
  const lift = new THREE.Group(); g.add(lift);
  const w = 1.25, h = .55, HMAX = 2.3, wood = M(0xd9a066), dark = M(0xa8743f);
  lift.add(part(roundBox(w, .06, w, .02), dark));
  for (let k = 0; k < 4; k++) {
    const side = new THREE.Group(); side.rotation.y = k * Math.PI / 2; lift.add(side);
    for (const y of [.12, .3, .48]) { const s = part(roundBox(w, .13, .05, .02), wood, { w: .006 }); s.position.set(0, y - .065, w / 2 - .025); side.add(s); }
  }
  for (const [px, pz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const post = part(roundBox(.09, h, .09, .02), dark, { w: .006 }); post.position.set(px * (w / 2 - .045), 0, pz * (w / 2 - .045)); lift.add(post); }
  const floorIn = new THREE.Mesh(roundBox(w - .1, .04, w - .1, .01), M(0xc28d55)); floorIn.position.y = h - .2; lift.add(floorIn);
  // Strings: thick, taut tubes from each corner post, leaning out so they never cross the cat.
  const strGeo = new THREE.CylinderGeometry(.014, .014, 1, 6); strGeo.translate(0, .5, 0);
  const strM = M(0xfdf6ea), balloons = [], cols = [0xe8445a, 0xf2c14e, 0x3d8fb5, 0x58b968];
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([px, pz], i) => {
    const base = V(px * (w / 2 - .045), h + .02, pz * (w / 2 - .045)), b = new THREE.Group(); lift.add(b);
    const tip = V(px * 1.05, h + 2.3 + (i % 2) * .25, pz * 1.05);
    const ball = part(new THREE.SphereGeometry(.4, 28, 20), M(cols[i], { surface: 'glossy' }), { w: .012 }); ball.scale.set(1, 1.18, 1); b.add(ball);
    const knot = part(new THREE.ConeGeometry(.06, .1, 10), M(cols[i], { surface: 'glossy' }), { w: .012 }); knot.position.y = -.5; knot.rotation.x = Math.PI; b.add(knot);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(.07, .22), flat(0xffffff, { transparent: true, opacity: .65 })); sh.position.set(-.16, .14, .32); sh.rotation.set(0, -.4, .4); b.add(sh);
    const str = new THREE.Mesh(strGeo, strM); lift.add(str);
    const tie = part(new THREE.SphereGeometry(.03, 8, 6), strM, { w: .004 }); tie.position.copy(base); lift.add(tie);
    balloons.push({ b, base, tip, str, ph: i * 1.7, col: cols[i], alive: true });
  });
  const fp = footprint(g, w * 1.04, w * 1.04);
  for (const o of balloons) compact(o.b);
  compact(lift, balloons.flatMap(o => [o.b, o.str]));
  const p = { g, h, hit: { box: [w / 2, w / 2] }, lift, t: 0, state: 'rest', HMAX, boost: () => 1 + lift.position.y * .12 };
  p.top = () => lift.position.y + h;
  const _e = V(), _d = V();
  p.tick = dt => {
    p.t += dt;
    const nerve = 1 + 4 * Math.max(0, lift.position.y / HMAX - .55); // jittery near the top
    for (const o of balloons) {
      if (!o.alive) continue;
      o.b.position.copy(o.tip).add(V(Math.sin(p.t * 1.3 * nerve + o.ph) * .06 * nerve, Math.sin(p.t * 1.7 + o.ph) * .05, Math.cos(p.t * 1.1 * nerve + o.ph) * .06 * nerve));
      o.b.rotation.z = Math.sin(p.t * 1.3 * nerve + o.ph) * .06 * nerve;
      _e.copy(o.b.position).add(V(0, -.55, 0)); _d.subVectors(_e, o.base);
      o.str.position.copy(o.base); o.str.quaternion.setFromUnitVectors(UP, _d.clone().normalize()); o.str.scale.set(1, _d.length(), 1);
    }
    fp.material.opacity = .34 * Math.max(0, 1 - lift.position.y * 1.2);
  };
  p.start = () => env.run((function* () {
    let t = 0, vy = 0;
    while (t < .3) { t += yield; }
    p.state = 'up';
    while (lift.position.y < HMAX) { const dt = yield; vy = Math.min(.9, vy + dt * .8); lift.position.y += vy * dt; lift.rotation.z = Math.sin(p.t * 1.4) * .04 * Math.min(1, lift.position.y); }
    // At the top every balloon pops, one after another, and the crate falls.
    p.state = 'pop';
    for (const o of balloons) {
      t = 0; while (t < .09) { const dt = yield; t += dt; o.b.scale.setScalar(1 + t * 3); }
      o.alive = false; o.b.visible = false; env.sfx('pop'); o.str.visible = false;
      lift.updateMatrixWorld(true); env.dust(lift.localToWorld(o.b.position.clone()), 8, o.col, 1, 1.1);
    }
    p.state = 'falling'; vy = 0;
    while (lift.position.y > 0) { const dt = yield; vy -= 14 * dt; lift.position.y += vy * dt; lift.rotation.z *= Math.exp(-dt * 4); }
    lift.position.y = 0; lift.rotation.z = 0; p.state = 'down'; env.sfx('thud'); env.dust(g.position.clone(), 12, 0xffffff, 1.3);
    t = 0; while (t < .3) { const dt = yield; t += dt; lift.position.y = Math.abs(Math.sin(t * 20)) * .1 * (1 - t / .3); } lift.position.y = 0;
  })());
  return p;
}

/* ---------- The house recipe book: flutters, tugs three times, slams shut ---------- */
const pageTex = (draw) => canvasTex(256, 384, (c, w, h) => {
  c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#b8323f'; c.fillRect(24, 24, 120, 14);
  draw(c);
  c.fillStyle = '#9a8f80'; const r = seeded(8);
  for (let y = 210; y < h - 30; y += 20) { c.globalAlpha = .55; c.fillRect(24, y, (.6 + r() * .3) * (w - 48), 6); }
  c.globalAlpha = 1;
});
const chilePage = pageTex(c => { c.fillStyle = '#d9483b'; c.strokeStyle = '#2a2150'; c.lineWidth = 5; c.beginPath(); c.moveTo(70, 90); c.bezierCurveTo(120, 80, 190, 120, 200, 180); c.bezierCurveTo(150, 170, 90, 140, 70, 110); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#3c8a4f'; c.beginPath(); c.ellipse(62, 96, 16, 12, -.4, 0, 7); c.fill(); c.stroke(); });
const pozolePage = pageTex(c => { c.fillStyle = '#c4643a'; c.strokeStyle = '#2a2150'; c.lineWidth = 5; c.beginPath(); c.moveTo(60, 100); c.lineTo(196, 100); c.quadraticCurveTo(196, 180, 128, 186); c.quadraticCurveTo(60, 180, 60, 100); c.fill(); c.stroke(); c.fillStyle = '#f6e2a8'; c.beginPath(); c.ellipse(128, 100, 68, 12, 0, 0, 7); c.fill(); c.stroke(); for (const x of [104, 128, 150]) { c.beginPath(); c.moveTo(x, 84); c.quadraticCurveTo(x - 8, 70, x, 58); c.stroke(); } });
function libro(env) {
  const g = new THREE.Group();
  const W = .98, D = 1.45, ct = .05, ph = .17, hh = ct + ph, coverM = M(0xb8323f, { surface: 'fabric' }), pageM = M(0xfbf3df, { surface: 'paper' });
  const sheets = [];
  const half = (tex, layerPh) => {
    const o = new THREE.Group();
    const cover = part(roundBox(W, ct, D, .02), coverM); cover.position.x = W / 2; o.add(cover);
    const band = new THREE.Mesh(roundBox(.12, ct + .006, D + .006, .01), M(0xd9b35a, { surface: 'glossy' })); band.position.set(.08, -.003, 0); o.add(band);
    const pages = part(roundBox(W - .07, ph, D - .09, .02), pageM, { w: .007 }); pages.position.set((W - .07) / 2 + .01, ct, 0); o.add(pages);
    // Two loose sheets on top that flutter from the outer edge.
    for (let layer = 0; layer < 2; layer++) {
      const geo = new THREE.PlaneGeometry(W - .12, D - .16, 14, 4); geo.rotateX(-Math.PI / 2); geo.translate((W - .12) / 2 + .03, hh + .004 + layer * .004, 0);
      const m = new THREE.Mesh(geo, layer ? M(0xffffff, { map: tex, side: THREE.DoubleSide, surface: 'paper' }) : M(0xf6ecd6, { side: THREE.DoubleSide, surface: 'paper' }));
      m.receiveShadow = true; o.add(m); sheets.push({ m, geo, base: Float32Array.from(geo.attributes.position.array), layer, ph: layerPh }); // same wave for both: they never cross
    }
    return o;
  };
  g.add(half(pozolePage, 0));
  const hinge = new THREE.Group(); hinge.position.y = hh; g.add(hinge);
  const left = half(chilePage, 2); left.rotation.x = Math.PI; left.position.y = hh; hinge.add(left);
  hinge.rotation.z = Math.PI;
  const spine = part(new THREE.CylinderGeometry(.06, .06, D, 16, 1, false, 0, Math.PI), coverM); spine.rotation.set(Math.PI / 2, 0, Math.PI / 2); spine.position.y = .03; g.add(spine);
  const rib = part(roundBox(.07, .008, .62, .003), M(0x58b968, { surface: 'fabric' }), { w: .004 }); rib.position.set(.05, hh + .012, D / 2 - .05); rib.rotation.x = .45; g.add(rib);
  const fp = footprint(g, W * 2.06, D * 1.04);
  const loose = sheets.map(o => o.m); compact(left, loose); compact(g, [hinge, rib, ...loose]);
  let flutter = 0, clock = 0;
  const p = { g, h: hh, hit: { box: [W, D / 2] }, top: () => hh, hinge, SNAP: 2.5 };
  p.tick = dt => {
    clock += dt;
    for (const s of sheets) {
      const a = s.geo.attributes.position, b = s.base, amp = flutter * (s.layer ? 1 : .6);
      for (let i = 0; i < a.count; i++) { const x = b[i * 3], z = b[i * 3 + 2], u = clamp01((x - .05) / W); a.array[i * 3 + 1] = b[i * 3 + 1] + amp * u * u * (1 + .4 * Math.sin(z * 5 + clock * 15 + s.ph)) + .015 * (.5 + .5 * Math.sin(clock * 2 + s.ph)) * u; } // only lifts, never sinks into the pages
      a.needsUpdate = true; s.geo.computeVertexNormals();
    }
    rib.rotation.x = .45 + Math.sin(clock * 12) * .25 * flutter * 3;
  };
  p.start = () => env.run((function* () {
    let t = 0;
    while (t < p.SNAP) {
      const dt = yield; t += dt;
      flutter = .02 + .2 * smooth((t - .4) / 1.9);
      let tug = 0; for (const c of [.9, 1.55, 2.05]) tug += Math.exp(-(((t - c) / .07) ** 2)); // three tugs of the cover
      for (const c of [.9, 1.55, 2.05]) if (t - dt < c && t >= c) env.sfx('tug');
      hinge.rotation.z = Math.PI - .16 * tug - .02 * Math.sin(t * 40) * smooth(t / 1.8);
    }
    // Slam: the cover swings over, the book jumps, rings, dust and little pages fly.
    t = 0; const a0 = hinge.rotation.z;
    while (t < .17) { const dt = yield; t += dt; hinge.rotation.z = lerp(a0, 0, easeIn(t / .17)); flutter *= .8; }
    hinge.rotation.z = 0; flutter = 0; p.closed = true; env.sfx('clap');
    const at = g.position.clone().add(V(W / 2, hh * 2, 0));
    env.ring(at, 1.4, 0xffffff); env.ring(at, 2, 0xffffff, .07, .6); env.dust(at, 16, 0xffffff, 1.6, 1.1);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(.16, .22), flat(0xfffaf0, { side: THREE.DoubleSide, transparent: true })); m.position.copy(at); env.add(m);
      const v = V((Math.random() - .2) * 2.2, 3 + Math.random() * 2, (Math.random() - .5) * 2.2), spin = V(Math.random() * 8, Math.random() * 8, Math.random() * 8);
      env.run((function* () { let s = 0; while (s < 1.6) { const dt = yield; s += dt; v.y = Math.max(-1.2, v.y - 9 * dt); v.x *= Math.exp(-dt * 1.5); m.position.addScaledVector(v, dt); m.position.x += Math.sin(s * 7 + i) * dt * .8; m.rotation.x += spin.x * dt; m.rotation.y += spin.y * dt; m.material.opacity = clamp01((1.6 - s) / .4); if (m.position.y < .02) { m.position.y = .02; v.set(0, 0, 0); } } env.remove(m); })());
    }
    t = 0; while (t < .4) { const dt = yield; t += dt; g.position.y = Math.abs(Math.sin(t * 16)) * .2 * (1 - t / .4); } g.position.y = 0;
  })());
  return p;
}

/* ---------- Office chair: spins when you land, the cat spins with it ---------- */
function silla(env) {
  const g = new THREE.Group();
  const metal = M(0x2f2d38, { surface: 'glossy' }), chrome = M(0xc9cfd2, { surface: 'glossy' }), fabric = M(0x3d8fb5, { surface: 'fabric' }), dark = M(0x1d1b22);
  for (let k = 0; k < 5; k++) {
    const arm = new THREE.Group(); arm.rotation.y = k * Math.PI * 2 / 5 + .3; g.add(arm);
    const bar = part(roundBox(.1, .07, .58, .03), metal, { w: .006 }); bar.position.set(0, .1, .3); arm.add(bar);
    const fork = part(roundBox(.07, .08, .07, .02), metal, { w: .005 }); fork.position.set(0, .07, .6); arm.add(fork);
    const wheel = part(new THREE.CylinderGeometry(.06, .06, .07, 14), dark, { w: .006 }); wheel.rotation.z = Math.PI / 2; wheel.position.set(0, .06, .62); arm.add(wheel);
  }
  const hub = part(roundCyl(.12, .1, .03, 24), metal); hub.position.y = .08; g.add(hub);
  const boot = part(new THREE.CylinderGeometry(.075, .075, .22, 16), dark); boot.position.y = .28; g.add(boot);
  const gas = part(new THREE.CylinderGeometry(.045, .045, .3, 16), chrome); gas.position.y = .5; g.add(gas);
  const seat = new THREE.Group(); seat.position.y = .64; g.add(seat);
  seat.add(part(roundBox(.42, .08, .42, .02), metal));
  // A thick, puffed-up cushion with four tufted buttons (it looked like a bare board).
  const cg = softBox(1.0, .2, .95, .08, 8), tufts = [[-.22, -.2], [.22, -.2], [-.22, .2], [.22, .2]];
  deform(cg, (x, y, z) => { const up = (y / .2) ** 3, u = Math.max(0, 1 - (2 * x) ** 2), v = Math.max(0, 1 - (2 * z / .95) ** 2); let dy = u * v * .06; for (const [a, b] of tufts) dy -= .035 * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / .003); return [0, dy * up, 0]; });
  { const P = cg.attributes.position, uv = cg.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) + .5, P.getZ(i) / .95 + .5); uv.needsUpdate = true; }
  cg.computeVertexNormals();
  // Quilted top: a soft shadow around each button and down the seams between them, piping stitched round the edge.
  const quilt = once('sillaQuilt', () => canvasTex(256, 256, (c, S) => {
    c.fillStyle = '#4b9ccc'; c.fillRect(0, 0, S, S);
    c.strokeStyle = 'rgba(29,40,90,.28)'; c.lineWidth = 6; c.beginPath(); c.moveTo(S / 2, 20); c.lineTo(S / 2, S - 20); c.moveTo(20, S / 2); c.lineTo(S - 20, S / 2); c.stroke();
    for (const [a, b] of tufts) { const x = (a + .5) * S, y = (b / .95 + .5) * S, r = c.createRadialGradient(x, y, 2, x, y, 34); r.addColorStop(0, 'rgba(29,40,90,.45)'); r.addColorStop(1, 'rgba(29,40,90,0)'); c.fillStyle = r; c.beginPath(); c.arc(x, y, 34, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; c.setLineDash([9, 7]); c.beginPath(); c.roundRect(16, 16, S - 32, S - 32, 30); c.stroke();
    c.setLineDash([]); c.strokeStyle = '#2a6f96'; c.lineWidth = 8; c.beginPath(); c.roundRect(3, 3, S - 6, S - 6, 36); c.stroke();
  }));
  const cushion = part(cg, M(0xffffff, { map: quilt, surface: 'fabric' }), { w: .01 }); cushion.position.y = .06; seat.add(cushion);
  for (const [a, b] of tufts) { const bt = part(new THREE.SphereGeometry(.035, 10, 8), M(0x2a6f96, { surface: 'glossy' }), { w: .004 }); bt.scale.y = .6; bt.position.set(a, .27 + .06 * Math.max(0, 1 - (2 * a) ** 2) * Math.max(0, 1 - (2 * b / .95) ** 2) - .03, b); seat.add(bt); }
  const piping = part(new THREE.TorusGeometry(.5, .022, 6, 4, Math.PI * 2), M(0x2a6f96), { line: false }); piping.rotation.set(Math.PI / 2, 0, Math.PI / 4); piping.scale.set(1.36, 1.3, 1); piping.position.y = .165; seat.add(piping);
  const post = part(roundBox(.12, .05, .4, .02), metal, { w: .006 }); post.position.set(0, .02, -.36); seat.add(post);
  const upright = part(roundBox(.12, .55, .06, .02), metal, { w: .006 }); upright.position.set(0, .05, -.55); seat.add(upright);
  const back = part(roundBox(.92, .6, .15, .07), fabric); back.position.set(0, .45, -.58); back.rotation.x = -.08; seat.add(back);
  footprint(g, 1.35, 1.35, true, .26);
  compact(seat); compact(g, [seat]);
  const TOP = .64 + .31;
  const p = { g, h: TOP, hit: { r: .5 }, top: () => TOP, seat, w: 0, aim: true };
  p.tick = dt => {
    if (env.holding(p)) return; // stops dead the moment you press
    if (!env.riding(p)) p.w *= Math.exp(-dt * 1.8);
    const dA = p.w * dt; seat.rotation.y += dA;
    if (env.riding(p)) env.turn(dA);
  };
  // Spins fast, then keeps turning slowly; while the cat charges the seat stops dead, so you aim by when you press.
  p.start = () => { p.w = 11; env.sfx('spin'); env.run((function* () { let t = 0; while (env.riding(p)) { const dt = yield; t += dt; p.w = env.holding(p) ? 0 : Math.max(1.6, 11 * Math.exp(-1.1 * t)); } })()); };
  return p;
}

/* ---------- Round table with a lazy susan that keeps turning ---------- */
function charola(env) {
  const g = new THREE.Group();
  const wood = M(0xb9773d), light = M(0xe0ad72), darkW = M(0x6b4a2c);
  const top = part(roundCyl(1.12, .08, .03, 56), wood); top.position.y = .74; g.add(top);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, leg = part(roundBox(.1, .76, .1, .03), wood, { w: .007 }); leg.position.set(Math.sin(a) * .72, 0, Math.cos(a) * .72); g.add(leg); }
  const mantel = once('mantel', () => canvasTex(512, 512, (c, s) => {
    c.fillStyle = '#fffaf2'; c.beginPath(); c.arc(s / 2, s / 2, s / 2, 0, 7); c.fill();
    const cols = ['#e8445a', '#f2c14e', '#3d8fb5', '#58b968', '#9a6cc4'];
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, r = s * .44, x = s / 2 + Math.cos(a) * r, y = s / 2 + Math.sin(a) * r; c.fillStyle = cols[i % 5]; for (let k = 0; k < 5; k++) { const b = k / 5 * Math.PI * 2; c.beginPath(); c.arc(x + Math.cos(b) * 7, y + Math.sin(b) * 7, 5, 0, 7); c.fill(); } c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill(); }
    c.strokeStyle = '#3d8fb5'; c.lineWidth = 5; c.setLineDash([10, 8]); c.beginPath(); c.arc(s / 2, s / 2, s * .49, 0, 7); c.stroke();
  }));
  const cloth = new THREE.Mesh(new THREE.CircleGeometry(1.08, 64), M(0xffffff, { map: mantel, surface: 'fabric' })); cloth.rotation.x = -Math.PI / 2; cloth.position.y = .822; cloth.receiveShadow = true; g.add(cloth);
  const spin = new THREE.Group(); spin.position.y = .822; g.add(spin);
  spin.add(part(roundCyl(.32, .045, .015, 32), darkW));
  const plate = part(roundCyl(.95, .06, .025, 64), light); plate.position.y = .04; spin.add(plate);
  const ringT = once('charola', () => canvasTex(256, 256, (c, s) => { c.strokeStyle = '#b9773d'; c.lineWidth = 4; for (const r of [.47, .3]) { c.beginPath(); c.arc(s / 2, s / 2, s * r, 0, 7); c.stroke(); } }));
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), flat(0xffffff, { map: ringT, transparent: true, opacity: .8 })); pl.rotation.x = -Math.PI / 2; pl.position.y = .101; spin.add(pl);
  const PT = .1, at = (a, r) => V(Math.sin(a) * r, PT, Math.cos(a) * r);
  // Molcajete with salsa and its pestle.
  const mol = new THREE.Group(); mol.position.copy(at(0, .7)); spin.add(mol);
  const stone = M(0x5c5862);
  mol.add(part(new THREE.LatheGeometry([[0, .05], [.12, .05], [.19, .1], [.21, .18], [.18, .19], [0, .19]].map(([a, b]) => new THREE.Vector2(a, b)), 28), stone));
  const salsa = new THREE.Mesh(new THREE.CircleGeometry(.17, 24), M(0xc8321f, { surface: 'glossy' })); salsa.rotation.x = -Math.PI / 2; salsa.position.y = .192; mol.add(salsa);
  for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3, f = part(new THREE.CylinderGeometry(.035, .02, .06, 8), stone, { w: .005 }); f.position.set(Math.sin(a) * .1, .03, Math.cos(a) * .1); mol.add(f); }
  const pestle = part(new THREE.CylinderGeometry(.035, .05, .22, 10), stone, { w: .005 }); pestle.position.set(.05, .27, 0); pestle.rotation.z = -.6; mol.add(pestle);
  // Woven tortilla warmer with its lid.
  const weave = once('tortillero', () => canvasTex(256, 64, (c, w, h) => { const cols = ['#e8445a', '#f2c14e', '#3d8fb5', '#fffaf2']; for (let i = 0; i < 16; i++) { c.fillStyle = cols[i % 4]; c.fillRect(i * w / 16, 0, w / 16, h); } c.fillStyle = '#0002'; for (let y = 0; y < h; y += 8) c.fillRect(0, y, w, 3); }));
  weave.wrapS = THREE.RepeatWrapping;
  const tor = new THREE.Group(); tor.position.copy(at(2.09, .7)); spin.add(tor);
  tor.add(part(roundCyl(.19, .13, .03, 28), M(0xffffff, { map: weave, surface: 'fabric' })));
  const lid = part(new THREE.SphereGeometry(.19, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0xffffff, { map: weave, surface: 'fabric' })); lid.scale.y = .5; lid.position.y = .13; tor.add(lid);
  const knob = part(new THREE.SphereGeometry(.035, 10, 8), M(0xe8445a)); knob.position.y = .23; tor.add(knob);
  // Clay jarrito with a handle.
  const jar = new THREE.Group(); jar.position.copy(at(4.19, .72)); spin.add(jar);
  const clay = M(0xc4643a, { surface: 'enamel' });
  jar.add(part(new THREE.LatheGeometry([[0, 0], [.07, 0], [.09, .05], [.1, .12], [.085, .18], [.095, .21], [.08, .21], [.07, .19], [0, .19]].map(([a, b]) => new THREE.Vector2(a, b)), 24), clay));
  const handle = part(new THREE.TorusGeometry(.045, .014, 8, 16, Math.PI), clay, { w: .004 }); handle.position.set(.1, .11, 0); handle.rotation.z = -Math.PI / 2; jar.add(handle);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.101, .101, .025, 24, 1, true), M(0xfffaf2)); band.position.y = .12; jar.add(band);
  footprint(g, 1.6, 1.6, true, .26);
  compact(spin); compact(g, [spin]);
  const TOP = .822 + PT;
  const W = 1.5;
  const p = { g, h: TOP, hit: { r: .95 }, top: () => TOP, spin, W, GAPS: [1.05, 3.14, 5.24], aim: true };
  // While the cat charges the tray stops dead, so the jump leaves from where you pressed.
  p.tick = dt => {
    if (env.holding(p)) return;
    const dA = W * dt; spin.rotation.y += dA;
    if (env.riding(p)) env.carry(p, dA);
  };
  return p;
}

export const LIVE = { fragil, gelatina, almohada, hielo, globo, libro, silla, charola };
export const LIVE_NAMES = { fragil: 'Caja frágil', gelatina: 'Gelatina', almohada: 'Cojín de piso', hielo: 'Bloque de hielo', globo: 'Caja con globos', libro: 'Recetario gigante', silla: 'Silla de oficina', charola: 'Mesa con charola giratoria' };
// Points from which each living piece shows up: the kind ones first, the tricky moving ones much later
// (Mau, 15 dic 2026: «deja más puntos entre los objetos, sobre todo los complicados movibles»).
// One new piece every 10 points (Mau: «a los 30 uno, a los 40 otro…»).
export const LIVE_TIERS = [
  { at: 30, add: ['almohada'] },
  { at: 40, add: ['gelatina'] },
  { at: 50, add: ['fragil'] },
  { at: 60, add: ['libro'] },
  { at: 70, add: ['hielo'] },
  { at: 80, add: ['charola'] },
  { at: 90, add: ['silla'] },
  { at: 100, add: ['globo'] },
];
export const liveAt = score => LIVE_TIERS.filter(t => score >= t.at).flatMap(t => t.add);

// The twenty new Casa pieces (js/nuevas.js; 16 dic 2026, Mau: all but the open box, «ya sube todos»). They join after
// the first ones: plain in PROPS and HOME_TIERS, living in LIVE and LIVE_TIERS, the kind ones first.
const NEW_PLAIN = { baul: 'Baúl de juguetes', sillon: 'Sillón de la abuela', papel: 'Papel de baño', galletas: 'Lata de galletas', buro: 'Buró con lámpara', cubeta: 'Cubeta volteada', pastel: 'Pastel de tres pisos', rascador: 'Rascador', pecera: 'Pecera con tabla', platos: 'Pila de platos' };
const NEW_LIVE = { ventilador: 'Ventilador de piso', tostador: 'Tostador', sorpresa: 'Caja sorpresa', hamaca: 'Hamaca', estambre: 'Bola de estambre', presion: 'Olla exprés', despertador: 'Despertador', tren: 'Vagón de tren', aspiradora: 'Aspiradora robot' };
for (const k in NEW_PLAIN) { PROPS[k] = () => NUEVAS[k](); NAMES[k] = NEW_PLAIN[k]; }
HOME_TIERS.push({ at: 150, add: Object.keys(NEW_PLAIN) });
// The pressure cooker is «presion» in the game: «olla» is already the clay pot.
for (const k in NEW_LIVE) { LIVE[k] = () => NUEVAS[k === 'presion' ? 'olla' : k](); LIVE_NAMES[k] = NEW_LIVE[k]; }
Object.keys(NEW_LIVE).forEach((k, i) => LIVE_TIERS.push({ at: 110 + i * 10, add: [k] }));
