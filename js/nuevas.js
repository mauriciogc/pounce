// Twenty new Casa pieces (16 dic 2026, Mau: «dame unas 20… a lo grande, tanto fijos como con vida»), shown in
// dev/nuevas.html. All approved except the open box (cajita, kept here for the page); js/vivas.js adds them to the game. Same contract as js/props.js and js/vivas.js: each maker returns
// { g, h, hit, top() } with g's origin on the floor; living ones add start() (the cat landed), tick(dt), and
// whatever state the page reads (fired, ring, lift…). Moving ones expose `deck`, the object the cat rides on.
import * as THREE from 'three';
import { M, flat, part, canvasTex } from './look.js';
import { roundBox, roundCyl, compact, popDoor } from './props.js';
import { latheUV, sharedTex } from './skin.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const add = (g, m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); g.add(m); return m; };
const box = (w, h, d, col, o = {}, b = .05) => part(roundBox(w, h, d, b), M(col, o), o.w ? { w: o.w } : {});
const cyl = (r, h, col, o = {}, b = .04, seg = 40, top = r) => part(roundCyl(r, h, b, seg, top), M(col, o), o.w ? { w: o.w } : {});
const ball = (r, col, o = {}, ws = 24, hs = 16) => part(new THREE.SphereGeometry(r, ws, hs), M(col, o), { w: o.w || .008 });
const CONTACT = new THREE.MeshBasicMaterial({ color: 0x2a2160, transparent: true, opacity: .34, depthWrite: false }); CONTACT.userData.shared = true; // every piece uses it: never freed
function contact(g, w, d, round = true) {
  const m = new THREE.Mesh(round ? new THREE.CircleGeometry(.5, 40) : new THREE.PlaneGeometry(1, 1), CONTACT);
  m.scale.set(w * 1.08, d * 1.08, 1); m.rotation.x = -Math.PI / 2; m.position.y = .004; m.renderOrder = -1; g.add(m); return m;
}
// Wood grain on white, tinted by the material's colour (18 dic 2026: the new pieces get their painted detail).
const grainTex = () => sharedTex('nuevasGrain', () => { const t = canvasTex(256, 256, (c, W) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, W);
  let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  c.strokeStyle = 'rgba(90,50,20,.22)'; c.lineWidth = 2; for (let y = 3; y < W; y += 7 + r() * 9) { c.beginPath(); for (let x = 0; x <= W; x += 12) c.lineTo(x, y + Math.sin(x * .025 + y * .3) * 4); c.stroke(); }
  c.fillStyle = 'rgba(90,50,20,.3)'; for (let i = 0; i < 3; i++) { const x = r() * W, y = r() * W; c.beginPath(); c.ellipse(x, y, 10, 5, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(90,50,20,.2)'; c.beginPath(); c.ellipse(x, y, 16, 8, 0, 0, 7); c.stroke(); }
  c.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 40; i++) c.fillRect(r() * W, r() * W, 14, 1); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t; });
// A flat picture laid on a face (stickers, printed panels). Its texture is shared, so it's never freed.
const sticker = (key, w, h, draw, pw = 128, ph = Math.round(pw * h / w)) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat(0xffffff, { map: sharedTex(key, () => canvasTex(pw, ph, draw)), transparent: true }));
const fixed = (g, h, hit, extra = {}) => ({ g, h, hit, top: () => h, ...extra });
// Sounds the pieces make on their own (a toast popping, a plate on the floor): the host plugs in its sfx.
let hear = () => {};
export const onSound = f => { hear = f; };
// Pieces that move you along a line (toy train, yarn ball, hammock): the game lays them along the way to the next
// piece and keeps that way for the next one. `align` names the local axis that points to the next piece.
export const ALIGN = { tren: 'x', estambre: 'x', hamaca: 'z' };
// A damped shake that starts at 0 and peaks near `amp` (k: how fast it dies, w: how fast it shakes).
const shake = (t, amp, k = 4, w = 14) => t < 0 || t > 4 ? 0 : amp * Math.exp(-k * t) * Math.sin(w * t) / (Math.exp(-k * Math.atan(w / k) / w) * Math.sin(Math.atan(w / k)));
// Little bits a piece throws, in its own space: heavy ones (cream, drops) fall, rest on the floor and shrink away;
// steam rises, grows and fades.
const BIT = new THREE.SphereGeometry(1, 12, 8);
function bits(g) {
  const list = [];
  return {
    add(at, v, col, size, { life = 1.6, steam = false, opacity = .8, stick = null } = {}) {
      const m = steam ? new THREE.Mesh(BIT, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false }))
        : part(BIT, M(col, { surface: 'enamel' }), { w: .008, cast: false });
      m.position.copy(at); m.scale.setScalar(.001); g.add(m);
      list.push({ m, v: v.clone(), t: 0, life, steam, size, opacity, stick, rest: false });
    },
    tick(dt) {
      for (let i = list.length - 1; i >= 0; i--) {
        const b = list[i]; b.t += dt; const u = b.t / b.life;
        if (b.steam) {
          b.m.position.addScaledVector(b.v, dt); b.v.multiplyScalar(Math.exp(-dt * 1.5)); b.v.y += dt * .6;
          b.m.scale.setScalar(b.size * (.4 + u * 1.4)); b.m.material.opacity = b.opacity * Math.min(1, u * 6) * (1 - u);
        } else {
          if (!b.rest) {
            b.v.y -= 11 * dt; b.m.position.addScaledVector(b.v, dt);
            const floor = b.stick ? b.stick(b.m.position) : 0;
            if (b.m.position.y < floor + b.size * .4) { b.m.position.y = floor + b.size * .35; b.rest = true; }
          }
          const grow = Math.min(1, b.t / .08), end = u > .75 ? 1 - (u - .75) / .25 : 1;
          b.m.scale.set(b.size * grow * end * (b.rest ? 1.35 : 1), b.size * grow * end * (b.rest ? .55 : 1.1), b.size * grow * end * (b.rest ? 1.35 : 1));
        }
        if (u >= 1) { g.remove(b.m); b.m.material.dispose(); list.splice(i, 1); }
      }
    },
  };
}

/* ---------------- Fixed ones ---------------- */

// Grandma's armchair: flowered cushion, wooden legs; you land on the seat, the back stands behind.
// Only the seat cushion gives a little when the cat lands (Mau: «solo el asiento, un pequeño aplastamiento»).
function sillon() {
  const g = new THREE.Group();
  const tex = canvasTex(256, 256, c => {
    c.fillStyle = '#e9a38f'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 18; i++) { const x = (i * 71) % 256, y = (i * 113) % 256; c.fillStyle = ['#fff3d6', '#c9566a', '#7fb27a'][i % 3];
      for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; c.beginPath(); c.arc(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 7, 0, TAU); c.fill(); } c.fillStyle = '#f2c94c'; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1.5, 1.5);
  const cloth = M(0xffffff, { map: tex });
  for (const [x, z] of [[-.62, .5], [.62, .5], [-.62, -.62], [.62, -.62]]) add(g, cyl(.06, .28, 0x7a4a2a, {}, .02, 12, .045), x, 0, z);
  add(g, part(roundBox(1.5, .4, 1.35, .14), cloth), 0, .26, -.06);
  const cushion = add(g, part(roundBox(1.2, .2, 1.05, .1), cloth), 0, .62, .06);       // the cushion: the landing spot
  add(g, part(roundBox(1.5, .9, .32, .14), cloth), 0, .62, -.6);        // back
  for (const x of [-.66, .66]) add(g, part(roundBox(.26, .5, 1.3, .12), cloth), x, .62, -.04); // arms
  const lace = add(g, box(.7, .02, .3, 0xfffbf0, {}, .01), 0, 1.5, -.58); lace.rotation.x = -.3;
  // The TV remote, lost between the cushion and the arm, as always.
  const keys = canvasTex(32, 96, c => { c.fillStyle = '#2f2a30'; c.fillRect(0, 0, 32, 96); c.fillStyle = '#d9483b'; c.beginPath(); c.arc(16, 12, 6, 0, 7); c.fill(); c.fillStyle = '#9aa0a8'; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) c.fillRect(5 + i * 9, 30 + j * 14, 6, 8); });
  const rem = add(g, part(roundBox(.09, .035, .3, .015), M(0x3a3540, { surface: 'glossy' }), { w: .005 }), .42, .83, .3); rem.rotation.set(-.1, .3, .35);
  const rk = add(rem, new THREE.Mesh(new THREE.PlaneGeometry(.07, .26), flat(0xffffff, { map: keys })), 0, .037, 0); rk.rotation.x = -Math.PI / 2;
  contact(g, 1.5, 1.35, false); compact(g, [cushion]);
  let t = 9;
  return fixed(g, .82, { box: [.5, .45] }, {
    mat: 'suave', top: () => .62 + .2 * cushion.scale.y,
    land() { t = 0; },
    tick(dt) { t += dt; const s = shake(t, .4, 5, 11); cushion.scale.set(1 + s * .08, 1 - s, 1 + s * .08); },
  });
}

// Bedside table with a drawer and a little lamp in the corner; the lamp shakes when the cat lands.
function buro() {
  const g = new THREE.Group(), W = .95, H = .9, D = .85;
  for (const [x, z] of [[-.38, .33], [.38, .33], [-.38, -.33], [.38, -.33]]) add(g, cyl(.05, .14, 0x6d4122, {}, .02, 10), x, 0, z);
  add(g, box(W, H - .14, D, 0xd6a26e, { map: grainTex() }, .06), 0, .14, 0);
  // On top, besides the lamp: a crocheted doily and the reading glasses (18 dic 2026).
  const doily = add(g, new THREE.Mesh(new THREE.CircleGeometry(.22, 20), M(0xfffaf0, { surface: 'fabric' })), .14, H + .004, .08); doily.rotation.x = -Math.PI / 2;
  const specs = new THREE.Group(); add(g, specs, .16, H + .03, .1); specs.rotation.y = .5;
  for (const x of [-.06, .06]) { const l = add(specs, part(new THREE.TorusGeometry(.045, .009, 6, 18), M(0x2f2a30, { surface: 'glossy' }), { w: .003 }), x, 0, 0); l.rotation.x = -Math.PI / 2 + .25; }
  add(specs, new THREE.Mesh(new THREE.BoxGeometry(.03, .008, .008), M(0x2f2a30)), 0, .01, 0);
  // The drawer slides out when the cat lands: reading glasses, letters, keys and a pencil inside.
  const drawer = add(g, box(W - .16, .3, .04, 0xe0ae78, { map: grainTex() }, .02), 0, .5, D / 2);
  add(drawer, ball(.045, 0xe8c66a, { surface: 'glossy' }), 0, .15, .05);
  const tray = add(drawer, box(W - .24, .2, .5, 0x9a6a3e, {}, .02), 0, .06, -.27);
  const stuff = canvasTex(192, 128, c => {
    c.fillStyle = '#7a5030'; c.fillRect(0, 0, 192, 128);
    c.save(); c.translate(56, 54); c.rotate(-.2); c.fillStyle = '#fffaf0'; c.fillRect(-36, -24, 72, 48); c.strokeStyle = '#c9b89a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-36, -24); c.lineTo(0, 4); c.lineTo(36, -24); c.stroke(); c.fillStyle = '#d9483b'; c.fillRect(22, -20, 10, 12); c.restore();
    c.strokeStyle = '#2f2a30'; c.lineWidth = 4; c.beginPath(); c.arc(120, 40, 14, 0, 7); c.stroke(); c.beginPath(); c.arc(156, 40, 14, 0, 7); c.stroke(); c.beginPath(); c.moveTo(134, 40); c.lineTo(142, 40); c.stroke();
    c.fillStyle = '#e8c66a'; c.beginPath(); c.arc(132, 96, 10, 0, 7); c.fill(); c.fillRect(140, 92, 30, 8); c.fillRect(160, 100, 5, 8);
    c.fillStyle = '#f2c14e'; c.save(); c.translate(60, 104); c.rotate(.1); c.fillRect(-40, -4, 72, 8); c.fillStyle = '#f7b7c8'; c.fillRect(32, -4, 8, 8); c.restore();
  });
  const inTop = add(drawer, new THREE.Mesh(new THREE.PlaneGeometry(W - .28, .46), M(0xffffff, { map: stuff })), 0, .161, -.27); inTop.rotation.x = -Math.PI / 2;
  const lamp = new THREE.Group(); add(g, lamp, -.24, H, -.2);
  add(lamp, cyl(.12, .05, 0x3e6e8e, { surface: 'glossy' }, .02, 20));
  const neck = new THREE.Group(); add(lamp, neck, 0, .04, 0);
  add(neck, cyl(.025, .32, 0xe8c66a, { surface: 'glossy' }, .01, 8));
  const shadeG = new THREE.Group(); add(neck, shadeG, 0, .26, 0);
  add(shadeG, cyl(.2, .2, 0xfff1c9, {}, .02, 24, .11), 0, .04, 0);
  contact(g, W, D, false); compact(g, [lamp, drawer]);
  let t = 9; const slide = popDoor(drawer, 'z', .3, .8, 'position');
  return fixed(g, H, { box: [.4, .36] }, {
    mat: 'madera', land() { t = 0; slide.go(); },
    tick(dt) {
      t += dt;
      lamp.rotation.z = shake(t, .09, 3.5, 13); lamp.rotation.x = shake(t - .05, .05, 3.5, 11);   // the base rattles
      neck.rotation.z = shake(t - .04, .1, 3, 10); shadeG.rotation.z = shake(t - .08, .16, 2.6, 9);   // the shade swings after it
      lamp.position.y = H + Math.max(0, shake(t, .03, 6, 26));
      slide.tick(dt);
    },
  });
}

// A stack of plates, a little crooked, blue rims every other one: small and tricky. When the cat lands, one plate
// from the middle shoots out, spins like a coin on the floor and settles; the ones above drop into its place
// (Mau: «cuando caiga que se salga un plato»).
function platos() {
  const g = new THREE.Group(), plates = [], T = .052; let y = 0;
  // The good china (18 dic 2026): a ring of little blue flowers near the rim, the well a shade warmer, a fine gold line.
  const china = (base, flower) => sharedTex('china' + base, () => { const t = canvasTex(512, 128, (c, W, H) => { c.fillStyle = base; c.fillRect(0, 0, W, H);
    const v = y => H * (1 - y); c.fillStyle = 'rgba(240,225,190,.45)'; c.fillRect(0, 0, W, v(.86)); // the well (v up to the centre)
    c.fillStyle = '#d9b44a'; c.fillRect(0, v(.585), W, 2); c.fillRect(0, v(.8), W, 2);
    for (let x = 8; x < W; x += 32) { c.fillStyle = flower; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; c.beginPath(); c.ellipse(x + Math.cos(a) * 5, v(.69) + Math.sin(a) * 5, 4, 3, a, 0, 7); c.fill(); } c.fillStyle = '#f2c14e'; c.beginPath(); c.arc(x, v(.69), 2.5, 0, 7); c.fill();
      c.fillStyle = '#58a86a'; c.beginPath(); c.ellipse(x + 15, v(.69) + 3, 5, 2, .5, 0, 7); c.fill(); } }); return t; });
  const plateA = M(0xffffff, { map: china('#fbfaf4', '#2f6fb5'), surface: 'enamel' }), plateB = M(0xffffff, { map: china('#eef3fb', '#e8574a'), surface: 'enamel' });
  for (let i = 0; i < 11; i++) {
    const p = add(g, part(latheUV(roundCyl(.56, .055, .025, 32, .6)), i % 2 ? plateA : plateB), Math.sin(i * 1.7) * .025, y, Math.cos(i * 2.3) * .025);
    if (i % 2 === 0) { const rim = new THREE.Mesh(new THREE.TorusGeometry(.57, .014, 6, 48), M(0x2f6fb5, { surface: 'enamel' })); rim.rotation.x = Math.PI / 2; rim.position.y = .05; p.add(rim); }
    p.userData.y = y; plates.push(p); y += T;
  }
  contact(g, 1.1, 1.1);
  const H = y; let out = null, drop = 0, dropT = 9;
  return fixed(g, H, { r: .44 }, {
    mat: 'loza', top: () => H - drop,
    land() {
      if (out) return;
      // One plate from the middle is squeezed out sideways: it slides out flat, dips its front edge as it drops,
      // lands on its rim and wobbles down like a coin, then lies still.
      const k = 4 + Math.floor(Math.random() * 3), a = Math.random() * TAU, d = V(Math.cos(a), 0, Math.sin(a));
      out = { p: plates[k], d, ax: V(d.z, 0, -d.x), v: V(d.x * 1.7, .5, d.z * 1.7), t: 0, floor: false, k, tilt: 0 };
      dropT = 0; hear('pop');
    },
    tick(dt) {
      dropT += dt; if (!out) return;
      const o = out, p = o.p, PR = .6; o.t += dt;
      if (!o.floor) {
        o.v.y -= 12 * dt; p.position.addScaledVector(o.v, dt);
        // Once it clears the stack the front edge dips a little (no tumbling).
        const out2 = Math.hypot(p.position.x, p.position.z); o.tilt = Math.min(.35, Math.max(0, out2 - .5) * .8);
        p.quaternion.setFromAxisAngle(o.ax, o.tilt);
        if (p.position.y <= PR * Math.sin(o.tilt) && o.v.y < 0) { o.floor = true; o.ft = 0; o.ph = 0; hear('landOn', 'loza'); }
      } else {
        // Euler's disk: the tilt dies down while the wobble speeds up; the low edge stays on the floor.
        o.ft += dt; const A = Math.max(o.tilt, .2) * Math.exp(-o.ft * 2.4), w = 7 + o.ft * 14; o.ph += w * dt;
        const ax = V(Math.cos(o.ph), 0, Math.sin(o.ph)); p.quaternion.setFromAxisAngle(ax, A);
        o.v.multiplyScalar(Math.exp(-dt * 6)); p.position.x += o.v.x * dt; p.position.z += o.v.z * dt; p.position.y = PR * Math.sin(A);
        if (o.ft > .9 && o.ft - dt <= .9) hear('landOn', 'loza');
      }
      // The plates above sink into the gap with a little settle.
      drop = dropT < .25 ? T * (1 - (1 - dropT / .25) ** 2) : T + Math.sin((dropT - .25) * 20) * .006 * Math.exp(-(dropT - .25) * 6);
      for (let i = o.k + 1; i < plates.length; i++) plates[i].position.y = plates[i].userData.y - drop;
    },
  });
}

// Three-tier birthday cake with icing drips and candles round the top. Landing squashes it, thick (slower and
// stiffer than the jelly), and flicks bits of cream off (Mau: «que suelte pedazos de chantilly… se aplaste un poco»).
function pastel() {
  const g = new THREE.Group();
  add(g, cyl(1.05, .06, 0xf4f1ea, { surface: 'enamel' }, .02, 56));
  const wob = new THREE.Group(); add(g, wob, 0, .06, 0);
  let y = 0; const tiers = [];
  for (const [r, h, col] of [[.95, .36, 0xf7b7c8], [.72, .32, 0xfff4e2], [.5, .3, 0xf7b7c8]]) {
    add(wob, cyl(r, h, col, { surface: 'enamel' }, .05, 56), 0, y, 0);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, d = ball(.06, 0xfffdf7, { surface: 'enamel', w: .006 }, 10, 8); d.scale.set(1, 1.6 + (i % 3) * .4, 1); add(wob, d, Math.sin(a) * r, y + h - .05, Math.cos(a) * r); }
    tiers.push([y, r]); y += h;
  }
  const candles = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + .3, c = add(wob, cyl(.03, .2, [0x58b968, 0x3d8fb5, 0xf2a516][i % 3], { w: .005 }, .01, 8), Math.sin(a) * .4, y, Math.cos(a) * .4);
    const f = ball(.035, 0xffd76a, { w: .004 }, 8, 6); f.scale.y = 1.6; add(c, f, 0, .26, 0); candles.push(c);
  }
  contact(g, 2.1, 2.1); compact(wob, candles);
  const H = y, cream = bits(g);
  // Cream lands on whichever tier is below it, or on the plate, or on the floor.
  const below = p => { const r = Math.hypot(p.x, p.z); for (let i = tiers.length - 1; i >= 0; i--) if (r < tiers[i][1]) return .06 + (tiers[i][0] + (tiers[i + 1]?.[0] ?? H) - tiers[i][0]) * wob.scale.y; return r < 1.05 ? .06 : 0; };
  let t = 9;
  return fixed(g, H + .06, { r: .38 }, {
    mat: 'pastel', top: () => .06 + H * wob.scale.y,
    land() {
      t = 0;
      for (let i = 0; i < 11; i++) {
        const a = i / 11 * TAU + Math.random() * .4, tr = tiers[i % 3], r = tr[1] + .02, sp = .55 + Math.random() * .8;
        cream.add(V(Math.sin(a) * r, .06 + tr[0] + (i % 3 === 2 ? .3 : .3), Math.cos(a) * r), V(Math.sin(a) * sp, 1.6 + Math.random() * 1.6, Math.cos(a) * sp), 0xfffdf7, .045 + Math.random() * .04, { life: 2.2 + Math.random() * .6, stick: below });
      }
    },
    tick(dt) {
      t += dt; cream.tick(dt);
      const s = shake(t, .13, 3.2, 8);
      wob.scale.set(1 + s * .5, 1 - s, 1 + s * .5); wob.rotation.z = shake(t - .1, .025, 3, 7);
      candles.forEach((c, i) => { c.rotation.z = shake(t - .05 - i * .02, .25, 3, 12) * (i % 2 ? 1 : -1); });
    },
  });
}

// A twelve-pack of toilet paper in its plastic, soft: it sinks deep and slow when the cat lands, the rolls
// bulge out and it comes back up lazily (Mau: «que sea más soft»).
function papel() {
  const g = new THREE.Group(), R = .23, H = .5;
  const pack = new THREE.Group(); g.add(pack);
  const roll = M(0xfdfcf8), core = M(0xc9a27a);
  for (let L = 0; L < 2; L++) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    const x = (i - 1) * R * 2, z = (j - .5) * R * 2, y = L * H;
    add(pack, part(roundCyl(R, H, .06, 20), roll, { w: .007 }), x, y, z);
    if (L === 1) add(pack, new THREE.Mesh(new THREE.CircleGeometry(.07, 16), core), x, y + H + .002, z).rotation.x = -Math.PI / 2;
  }
  const wrap = add(pack, new THREE.Mesh(roundBox(R * 6 + .04, H * 2 + .03, R * 4 + .04, .1), M(0xd9ecff, { transparent: true, opacity: .28, surface: 'glossy' })), 0, -.005, 0);
  wrap.renderOrder = 2;
  const band = canvasTex(256, 64, c => { c.fillStyle = '#e8457a'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#fff'; c.font = '800 34px "Baloo 2", sans-serif'; c.textAlign = 'center'; c.fillText('SUAVECITO', 128, 45); });
  add(pack, new THREE.Mesh(new THREE.PlaneGeometry(1.1, .26), flat(0xffffff, { map: band })), 0, .62, R * 2 + .03);
  contact(g, R * 6, R * 4, false); compact(pack);
  let t = 9;
  // Sinks fast, then rises slowly with one soft wave (no springy bounce).
  const sink = t => t < 0 || t > 3 ? 0 : t < .16 ? .24 * Math.sin(t / .16 * Math.PI / 2) : .24 * Math.exp(-(t - .16) * 2.3) * Math.cos((t - .16) * 4.2);
  return fixed(g, H * 2 + .02, { box: [.6, .38] }, {
    mat: 'suave', top: () => (H * 2 + .02) * pack.scale.y,
    land() { t = 0; },
    tick(dt) { t += dt; const s = sink(t); pack.scale.set(1 + s * .45, 1 - s, 1 + s * .45); },
  });
}

// An upturned bucket with its handle (the mop is gone: Mau, it went through the bucket).
function cubeta() {
  const g = new THREE.Group(), R = .62;
  // deck slides on the floor; tip leans the bucket on its rim, toward the way it slid (it looks like it will go over).
  const deck = new THREE.Group(); g.add(deck);
  const tip = new THREE.Group(); deck.add(tip);
  const body = new THREE.Group(); tip.add(body);
  const pts = [new THREE.Vector2(0, 0)]; for (let i = 0; i <= 4; i++) pts.push(new THREE.Vector2(.62 - i * .002, i * .03));
  pts.push(new THREE.Vector2(.5, .72), new THREE.Vector2(.47, .76), new THREE.Vector2(0, .76));
  // Moulded plastic (18 dic 2026): fine rings, «20 L» and a recycling mark stamped in, scuffs near the rim.
  const bt = sharedTex('cubeta', () => canvasTex(256, 128, (c, W, H) => { c.fillStyle = '#d9483b'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(120,20,15,.18)'; for (let y = 6; y < H * .55; y += 9) c.fillRect(0, y, W, 2);
    c.fillStyle = 'rgba(130,25,20,.55)'; c.font = '800 20px "Baloo 2", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(W * .3, H * .35); c.scale(1, -1); c.fillText('20 L', 0, 0); c.restore();
    c.strokeStyle = 'rgba(255,235,225,.35)'; c.lineWidth = 2; for (let i = 0; i < 10; i++) { const x = Math.random() * W, y = Math.random() * H * .3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14, y + 2); c.stroke(); } }));
  add(body, part(latheUV(new THREE.LatheGeometry(pts, 40)), M(0xffffff, { map: bt, surface: 'glossy' })));
  for (const y of [.18, .5]) { const r = new THREE.Mesh(new THREE.TorusGeometry(lerp(.6, .5, y / .72) + .01, .018, 6, 40), M(0xb8352b)); r.rotation.x = Math.PI / 2; add(body, r, 0, y, 0); }
  // Upside down, the handle rests on the floor in front, clear of the bucket, its ends in two lugs by the rim.
  for (const s of [-1, 1]) add(body, box(.08, .12, .1, 0xb8352b, {}, .03), s * .64, .02, 0);
  const h = add(body, part(new THREE.TorusGeometry(.7, .035, 8, 40, Math.PI), M(0x9aa3ad, { surface: 'glossy' }), { w: .006 }), 0, .1, 0);
  h.rotation.x = Math.PI / 2 - .12;
  // The mop: its stick leaning on the bucket, the wet strings in a heap on the floor; it rattles when the cat lands.
  // Lying on the floor beside the bucket, its end resting on the handle: the top stays clear for the cat.
  const mop = new THREE.Group(); add(deck, mop, -.62, 0, .72); mop.rotation.y = -.75;
  const stick = new THREE.Group(); mop.add(stick); stick.rotation.z = -1.42;
  add(stick, part(new THREE.CylinderGeometry(.025, .025, 1.05, 8).translate(0, .525, 0), M(0xe8c66a, { map: grainTex() }), { w: .005 }), 0, .1, 0);
  add(stick, ball(.04, 0x3d8fb5), 0, 1.15, 0);
  const strings = []; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU * 2.3, rr = .04 + (i % 4) * .035, L = .16 + (i % 3) * .05; strings.push([new THREE.CylinderGeometry(.026, .03, L, 6), new THREE.Matrix4().compose(V(Math.cos(a) * rr, .035 + (i % 2) * .03, Math.sin(a) * rr), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - .3 + (i % 3) * .2, 0, -a + Math.PI / 2)), V(1, 1, 1))]); } // a damp heap of strings
  const { merge } = { merge: (list) => { const geos = list.map(([gg, m]) => gg.applyMatrix4(m)); const out = new THREE.BufferGeometry(); let pos = [], nor = [], idx = [], off = 0; for (const gg of geos) { const P = gg.attributes.position, N = gg.attributes.normal; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); } for (let i = 0; i < gg.index.count; i++) idx.push(gg.index.getX(i) + off); off += P.count; gg.dispose(); } out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setIndex(idx); return out; } };
  add(mop, part(merge(strings), M(0xf3efe5, { surface: 'fabric' }), { w: .004 }), 0, .02, 0);
  add(mop, ball(.06, 0x9aa3ad, { surface: 'glossy' }), 0, .09, 0);
  contact(deck, 1.25, 1.25); compact(body);
  // Landing drags it a little in jerks (stick and slip) and tips it up on one rim; it hangs there teetering, then
  // drops back flat with a thump.
  const dir = V(), axis = V();
  let lt = 9, dragged = 0, slip = 0, lean = 0;
  const p = { g, h: .76, hit: { r: .42 }, deck, move: true, mat: 'plastico', top: () => .76 + R * Math.sin(lean) };
  p.land = () => {
    mt = 0;
    const a = Math.random() * TAU; dir.set(Math.cos(a), 0, Math.sin(a)); axis.set(dir.z, 0, -dir.x);
    lt = 0; dragged = 0; slip = 0;
    tip.position.copy(dir).multiplyScalar(R); body.position.copy(dir).multiplyScalar(-R);   // pivot on the rim it leans toward
  };
  let mt = 9;
  p.tick = dt => {
    if (mt < 3) { mt += dt; stick.rotation.z = -1.42 + shake(mt, .05, 3, 11); stick.rotation.x = shake(mt - .05, .06, 3, 9); }
    if (lt > 3) return; lt += dt;
    // Three jerks of drag in the first .6 s, each one shorter.
    const jerk = Math.floor(lt / .2);
    if (jerk < 3 && jerk >= slip) { slip = jerk + 1; hear('scrape'); }
    const goal = .09 + .06 + .04, step = [.09, .06, .04], done = step.slice(0, Math.min(3, jerk)).reduce((x, y) => x + y, 0), cur = jerk < 3 ? step[jerk] * Math.min(1, (lt % .2) / .07) : 0;
    const d = Math.min(goal, done + cur), dd = d - dragged; dragged = d; deck.position.addScaledVector(dir, dd);
    // Lean: rises with the drag, teeters on the rim, then falls back flat with a small bounce.
    lean = lt < .55 ? .26 * Math.sin(lt / .55 * Math.PI / 2) : lt < 1.5 ? .26 + Math.sin((lt - .55) * 13) * .035 * (1.5 - lt) : lt < 1.75 ? .26 * (1 - ((lt - 1.5) / .25) ** 2) : .05 * Math.exp(-(lt - 1.75) * 7) * Math.abs(Math.sin((lt - 1.75) * 18));
    if (lt >= 1.75 && lt - dt < 1.75) hear('landOn', 'plastico');
    tip.quaternion.setFromAxisAngle(axis, -lean);
  };
  return p;
}

// Toy chest: rounded lid, painted stars, a teddy ear and a ball peeking out.
function baul() {
  const g = new THREE.Group(), W = 1.45, H = .72, D = .9;
  const paint = canvasTex(256, 128, c => { c.fillStyle = '#3d8fb5'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#ffd76a';
    for (const [x, y, s] of [[40, 40, 16], [120, 80, 12], [200, 46, 18], [170, 100, 9]]) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r = i % 2 ? s * .45 : s; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); } });
  // Painted planks under the stars, chips where the paint wore off, a child's crayon drawing taped on (18 dic 2026).
  { const c = paint.image.getContext('2d'); c.fillStyle = 'rgba(20,50,90,.25)'; for (let y = 25; y < 128; y += 26) c.fillRect(0, y, 256, 2);
    c.fillStyle = 'rgba(230,200,150,.7)'; for (let i = 0; i < 14; i++) { c.beginPath(); c.ellipse(Math.random() * 256, Math.random() * 128, 3 + Math.random() * 4, 2, Math.random() * 3, 0, 7); c.fill(); }
    c.save(); c.translate(90, 50); c.rotate(-.08); c.fillStyle = '#fffaf0'; c.fillRect(-20, -16, 40, 32); c.strokeStyle = '#e8574a'; c.lineWidth = 2; c.beginPath(); c.arc(-4, 2, 8, 0, 7); c.stroke(); c.beginPath(); c.moveTo(-10, -5); c.lineTo(-7, -11); c.lineTo(-3, -6); c.moveTo(1, -6); c.lineTo(4, -11); c.lineTo(6, -4); c.stroke(); c.strokeStyle = '#58a86a'; c.beginPath(); c.moveTo(-18, 13); c.lineTo(18, 13); c.stroke();
    c.fillStyle = 'rgba(240,230,190,.85)'; c.fillRect(-8, -19, 16, 5); c.restore(); paint.needsUpdate = true; }
  add(g, part(roundBox(W, H, D, .06), M(0xffffff, { map: paint })));
  for (const x of [-.45, .45]) for (const y of [.15, .4]) add(g, ball(.022, 0xc9a24a, { surface: 'glossy' }), x, y, D / 2 + .045);
  add(g, box(W + .06, .16, D + .06, 0x2f6f9f, {}, .07), 0, H - .02, 0);
  for (const x of [-.45, .45]) add(g, box(.08, H + .16, D + .08, 0xe8c66a, { surface: 'glossy' }, .02), x, 0, 0);
  add(g, box(.16, .2, .04, 0xe8c66a, { surface: 'glossy' }, .02), 0, H - .22, D / 2 + .01);
  add(g, ball(.16, 0xd9483b, { surface: 'glossy' }), .52, .16, .62);
  const ear = add(g, ball(.09, 0x9a6a44), -.62, H + .02, D / 2 + .02); ear.scale.set(1, 1, .5);
  contact(g, W, D, false); compact(g);
  return fixed(g, H + .14, { box: [.62, .38] }, { mat: 'madera' });
}

// The blue cookie tin everyone keeps sewing things in. Metal: it clangs and the lid rattles when the cat lands.
function galletas() {
  const g = new THREE.Group(), R = .72, H = .42;
  add(g, cyl(R, H, 0x23427a, { surface: 'glossy' }, .03, 56));
  const lidTex = canvasTex(256, 256, c => { c.fillStyle = '#23427a'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#e8c66a'; c.lineWidth = 6; c.beginPath(); c.arc(128, 128, 110, 0, TAU); c.stroke();
    c.fillStyle = '#f4e4c1'; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; c.beginPath(); c.arc(128 + Math.cos(a) * 58, 128 + Math.sin(a) * 58, 24, 0, TAU); c.fill(); } c.beginPath(); c.arc(128, 128, 28, 0, TAU); c.fill(); });
  const lid = new THREE.Group(); add(g, lid, 0, H - .02, 0);
  add(lid, part(roundCyl(R + .03, .09, .035, 56), M(0x23427a, { surface: 'glossy' })));
  add(lid, new THREE.Mesh(new THREE.CircleGeometry(R - .02, 56), M(0xffffff, { map: lidTex, surface: 'glossy' })), 0, .092, 0).rotation.x = -Math.PI / 2;
  const band = new THREE.Mesh(new THREE.TorusGeometry(R + .005, .012, 6, 64), M(0xe8c66a, { surface: 'glossy' })); band.rotation.x = Math.PI / 2; add(g, band, 0, .12, 0);
  // No cookies inside: it's the sewing kit. A measuring tape hangs out from under the lid, a thread end too.
  const tapeT = canvasTex(16, 256, c => { c.fillStyle = '#f2c14e'; c.fillRect(0, 0, 16, 256); c.fillStyle = '#2f2a30'; for (let y = 0; y < 256; y += 8) c.fillRect(0, y, y % 32 ? 5 : 10, 1.5); });
  const ta = .9, tp = add(g, part(new THREE.BoxGeometry(.05, .34, .006), M(0xffffff, { map: tapeT }), { w: .004 }), Math.sin(ta) * (R + .012), H - .17, Math.cos(ta) * (R + .012)); tp.rotation.y = ta;
  const thr = add(g, new THREE.Mesh(new THREE.TorusGeometry(.06, .005, 4, 16, 3.6), M(0xd9483b)), Math.sin(ta + .5) * (R + .006), H - .1, Math.cos(ta + .5) * (R + .006)); thr.rotation.set(0, ta + .5, 1.6);
  contact(g, R * 2, R * 2); compact(g, [lid]);
  let t = 9;
  return fixed(g, H + .07, { r: .56 }, {
    mat: 'metal', land() { t = 0; },
    tick(dt) { t += dt; lid.position.y = H - .02 - Math.abs(shake(t, .025, 6, 30)); lid.rotation.x = shake(t, .02, 5, 34); lid.rotation.z = shake(t - .03, .02, 5, 29); },
  });
}

// Fish bowl with a wooden board on top (the cat lands on the board and stares down); the fish swims.
// Landing makes the bowl rock a little; landing on the edge and falling off takes the board with you
// and leaves the bowl open (Mau: «que se tambalee un poco… y si cae en la orilla y se cae el gato, que se destape»).
function pecera() {
  const g = new THREE.Group(), R = .62, TOP = R * 1.62;
  const bowl = new THREE.Group(); g.add(bowl);
  const glass = add(bowl, new THREE.Mesh(new THREE.SphereGeometry(R, 40, 24, 0, TAU, .55, Math.PI - .9), M(0xd9f3ff, { transparent: true, opacity: .3, surface: 'glossy' })), 0, R * .82, 0); glass.renderOrder = 2;
  const water = add(bowl, new THREE.Mesh(new THREE.SphereGeometry(R * .96, 40, 24, 0, TAU, 1.0, Math.PI - 1.45), M(0x6fc3e0, { transparent: true, opacity: .55 })), 0, R * .82, 0); water.renderOrder = 1;
  add(bowl, cyl(.32, .08, 0xe2d2a8, {}, .02, 28), 0, .03, 0);
  const weed = add(bowl, cyl(.03, .42, 0x4f9a52, { w: .004 }, .012, 6), -.18, .08, -.1); weed.rotation.z = .2;
  const fish = new THREE.Group(); add(bowl, fish, 0, .55, 0);
  const body = add(fish, ball(.1, 0xf28a2e, { surface: 'glossy', w: .005 }), .26, 0, 0); body.scale.set(1.4, 1, .7);
  const tail = add(fish, new THREE.Mesh(new THREE.ConeGeometry(.07, .12, 3), M(0xf28a2e)), .26, 0, -.18); tail.rotation.x = -Math.PI / 2;
  // Seen through water and glass the fish went grey: it is drawn once more over them, faintly (like the ice's fish).
  glass.material.depthWrite = water.material.depthWrite = false;
  const ghostM = M(0xf28a2e, { surface: 'glossy', transparent: true, opacity: .55 });
  for (const m of [body, tail]) { const gh = new THREE.Mesh(m.geometry, ghostM); gh.renderOrder = 4; m.add(gh); }
  // A few bubbles rise from the weed and start again at the bottom.
  const bubM = flat(0xffffff, { transparent: true, opacity: .7 }), bubs = [0, 1, 2].map(i => { const b = add(bowl, new THREE.Mesh(new THREE.SphereGeometry(.022 - i * .005, 8, 6), bubM), -.16 + i * .02, .2, -.08); b.renderOrder = 3; return b; });
  const board = new THREE.Group(); add(bowl, board, 0, TOP, 0);
  add(board, box(1.15, .07, 1.15, 0xdda36a, { map: grainTex() }, .03));
  // The fish food sits on the board, in a corner (18 dic 2026).
  const food = add(board, cyl(.06, .14, 0xf2c14e, { surface: 'glossy', w: .004 }, .015, 14), .44, .07, -.42); add(food, cyl(.062, .035, 0xe8574a, { w: .004 }, .01, 14), 0, .13, 0);
  contact(g, 1.1, 1.1); compact(bowl, [fish, board, ...bubs]);
  const drops = bits(g);
  let t = 0, lt = 9, tip = 0, off = null; const dir = V(1, 0, 0);
  const p = fixed(g, TOP + .07, { box: [.48, .48] }, {
    mat: 'madera', open: false,
    // Where the cat stands: the board tilts with the bowl and when the cat is on its edge.
    top: () => TOP + .07 - (tip > 0 ? .5 * Math.min(.14, tip * .2) : 0),
    land() { lt = 0; },
    // The cat is on the edge, toward (dx, dz): the bowl starts to tip that way.
    teeter(dx, dz = 0) { dir.set(dx, 0, dz).normalize(); tip = .001; },
    // The cat falls: the board slides off with it and drops to the floor; the water splashes.
    fallOff() {
      if (off) return;
      off = { v: dir.clone().multiplyScalar(2.2).setY(1.2) };
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; drops.add(V(Math.sin(a) * .3, TOP - .1, Math.cos(a) * .3), V(Math.sin(a) * .8 + dir.x * .6, 2.4 + Math.random(), Math.cos(a) * .8 + dir.z * .6), 0x6fc3e0, .05, { life: 1.4 }); }
      p.open = true; hear('splat');
    },
    tick(dt) {
      t += dt; lt += dt; drops.tick(dt);
      bubs.forEach((b, i) => { const u = (t * .35 + i / 3) % 1; b.position.set(-.16 + Math.sin(u * 9 + i) * .03, .15 + u * .72, -.08); });
      fish.rotation.y = t * (p.open ? 2.4 : .9); fish.position.y = .55 + Math.sin(t * 1.7) * .05; tail.rotation.y = Math.sin(t * 12) * .4;
      // A small rock on every landing, around the bowl's foot.
      const k = tip > 0 && !off ? Math.min(.14, (tip += dt) * .2) : 0;
      bowl.rotation.z = shake(lt, .05, 2.6, 7.5) - dir.x * k;
      bowl.rotation.x = shake(lt - .15, .03, 2.6, 6.5) + dir.z * k;
      if (off && !off.down) {
        off.v.y -= 11 * dt; board.position.addScaledVector(off.v, dt); board.rotation.z -= dir.x * 4 * dt; board.rotation.x += dir.z * 4 * dt;
        if (board.position.y < .05 && off.v.y < 0) { off.down = true; board.position.y = .05; board.rotation.z = Math.round(board.rotation.z / Math.PI) * Math.PI; board.rotation.x = Math.round(board.rotation.x / Math.PI) * Math.PI; hear('landOn', 'madera'); }
      }
    },
  });
  return p;
}

// Cat tree: rope post, a plush round bed on top and a pompom on a string that swings. It rocks when the cat
// lands; leave the cat there a while and it lies down in the bed and plays with the pompom
// (Mau: «esta quiero que sea especial»). The page drives the play: bat() kicks the pompom.
function rascador() {
  const g = new THREE.Group(), TOP = 1.39;
  // Carpet on the base and the platform: a fuzzy speckle and a few tufts of shed fur (18 dic 2026).
  const carpet = sharedTex('carpet', () => { const t = canvasTex(128, 128, (c, W) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, W); for (let i = 0; i < 900; i++) { c.fillStyle = Math.random() < .5 ? 'rgba(120,90,170,.18)' : 'rgba(255,255,255,.6)'; c.fillRect(Math.random() * W, Math.random() * W, 2, 2); }
    c.strokeStyle = 'rgba(160,160,200,.6)'; c.lineWidth = 1; for (let k = 0; k < 4; k++) { const x = Math.random() * W, y = Math.random() * W; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + (Math.random() - .5) * 14, y + (Math.random() - .5) * 14); c.stroke(); } } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t; });
  add(g, box(1.05, .1, 1.05, 0xd8cbf0, { map: carpet }, .04));
  const tree = new THREE.Group(); g.add(tree);
  // The rope, frayed where the cat scratches (a pale patch of loose threads at paw height).
  const rope = canvasTex(64, 256, c => { c.fillStyle = '#d8c08e'; c.fillRect(0, 0, 64, 256); c.strokeStyle = '#a88a55'; c.lineWidth = 3; for (let y = 0; y < 256; y += 7) { c.beginPath(); c.moveTo(0, y); c.lineTo(64, y + 3); c.stroke(); }
    c.fillStyle = 'rgba(245,232,200,.7)'; c.fillRect(8, 120, 30, 60); c.strokeStyle = '#f3e6c8'; c.lineWidth = 1.5; for (let i = 0; i < 26; i++) { const x = 6 + (i * 13) % 34, y = 118 + (i * 29) % 64; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 4, y + 6, x + 2, y + 12); c.stroke(); } });
  rope.wrapT = THREE.RepeatWrapping; rope.repeat.set(1, 3);
  add(tree, part(new THREE.CylinderGeometry(.15, .15, 1.15, 20), M(0xffffff, { map: rope })), 0, .67, 0);
  add(tree, cyl(.6, .12, 0xd8cbf0, { map: carpet }, .05, 40), 0, 1.22, 0);
  const bed = new THREE.Mesh(new THREE.TorusGeometry(.48, .1, 12, 40), M(0xb4a2dd)); add(tree, part(bed.geometry, bed.material), 0, 1.38, 0).rotation.x = Math.PI / 2;
  add(tree, cyl(.46, .06, 0xe8def8, {}, .03, 36), 0, 1.33, 0);
  const PX = .42, PZ = .4, swing = new THREE.Group(); add(tree, swing, PX, 1.24, PZ);
  add(swing, cyl(.006, .14, 0x5a4a7a, { w: .002 }, .003, 4), 0, -.14, 0);
  const pom = add(swing, ball(.08, 0xf2a516, { w: .006 }), 0, -.19, 0);
  contact(g, 1.05, 1.05, false); compact(tree, [swing]);
  // The pompom is a pendulum: two angles with a velocity each, so a bat sends it flying and it settles back.
  let t = 0, lt = 9; const sw = { z: 0, x: 0, vz: 0, vx: 0 };
  return fixed(g, TOP, { r: .4 }, {
    mat: 'suave', pom, top: () => TOP,
    land() { lt = 0; sw.vz += 1.2; },
    // Where the pompom hangs (the cat turns toward it), and a bat that sends it away from the bed's middle.
    pomAt: [PX, PZ],
    bat(k = 1) { const n = Math.hypot(PX, PZ), f = 5.5 * k; sw.vz += f * PX / n; sw.vx -= f * PZ / n; hear('tug'); },
    tick(dt) {
      t += dt; lt += dt;
      tree.rotation.z = shake(lt, .045, 3.2, 9); tree.rotation.x = shake(lt - .1, .025, 3.2, 8);
      // A gentle push keeps it swinging a little when nobody touches it.
      for (const [a, v, f] of [['z', 'vz', 2.2], ['x', 'vx', 1.4]]) { sw[v] += (-14 * Math.sin(sw[a]) - .9 * sw[v]) * dt + Math.cos(t * f) * .25 * dt * 4; sw[a] += sw[v] * dt; }
      swing.rotation.z = sw.z; swing.rotation.x = sw.x;
    },
  });
}

/* ---------------- Living ones ---------------- */

// Toaster: the lever goes down when you land; a beat later the toast pops and you are launched far.
// Shorter wait than before (Mau: «que dure menos»): .6 s instead of 1.1 s.
function tostador() {
  const g = new THREE.Group(), W = 1.15, H = .72, D = .72, WAIT = .6;
  add(g, box(W, H, D, 0xdfe6ee, { surface: 'glossy' }, .14));
  add(g, box(W * .9, .08, D * .9, 0x3a3f4a, {}, .03), 0, -.02, 0);
  for (const x of [-.22, .22]) add(g, box(.12, .02, .5, 0x2a2533, {}, .01), x, H - .005, 0);
  const lever = add(g, box(.16, .07, .1, 0x2a2533, {}, .02), W / 2 + .04, H - .2, 0);
  const dial = add(g, cyl(.06, .05, 0xd9483b, { surface: 'glossy' }, .015, 16), W / 2 + .02, .22, .2); dial.rotation.z = Math.PI / 2;
  const glow = [-.22, .22].map(x => add(g, box(.11, .01, .46, 0xff7a2a, {}, .005), x, H - .004, 0));
  // Chrome streaks, the browning gauge printed by the dial, and the cord curled on the floor (18 dic 2026).
  const front = add(g, sticker('toastFront', W * .86, H * .78, (c, Wp, Hp) => { c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(Wp * .12, 0, 10, Hp); c.fillRect(Wp * .2, 0, 4, Hp); c.fillStyle = 'rgba(90,100,120,.18)'; c.fillRect(Wp * .7, 0, 16, Hp);
    for (let i = 0; i < 6; i++) { c.fillStyle = ['#f3e2b8', '#e9c98a', '#dcae66', '#c98f48', '#a8692e', '#6e4120'][i]; c.beginPath(); c.arc(Wp * .3 + i * 13, Hp * .82, 4.5, 0, 7); c.fill(); } }, 192), 0, H * .45, D / 2 + .002);
  const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push(V(-W / 2 - .02 - u * .5 + Math.sin(u * 7) * .08, .03 + (u < .08 ? .25 * (1 - u / .08) : 0), -.15 + Math.cos(u * 6) * .18 + u * .2)); }
  add(g, part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .018, 6), M(0x2a2533), { w: .004 }));
  add(g, box(.08, .05, .1, 0xf3efe5, {}, .015), pts[24].x - .03, 0, pts[24].z);
  const toasts = [-.22, .22].map(x => { const t = add(g, box(.1, .5, .42, 0xe0a05a, {}, .04), x, H - .48, 0); t.visible = false; return t; });
  contact(g, W, D, false); compact(g, [lever, ...toasts, ...glow]);
  const crumbs = bits(g);
  const p = { g, h: H, hit: { box: [.48, .3] }, top: () => H, fired: false, armed: false, mat: 'metal', wait: WAIT };
  let t = 0;
  p.start = () => { p.armed = true; p.fired = false; t = 0; lever.position.y = .2; toasts.forEach(x => { x.visible = false; x.position.y = H - .48; }); hear('toast'); };
  p.tick = dt => {
    crumbs.tick(dt);
    glow.forEach(m => { m.material.color.setHex(p.armed && !p.fired ? (Math.sin(t * 20) > 0 ? 0xff7a2a : 0xffb02a) : 0x2a2533); });
    if (!p.armed) return; t += dt;
    if (t > WAIT && !p.fired) {
      p.fired = true; toasts.forEach(x => { x.visible = true; }); lever.position.y = H - .2; hear('boing');
      for (let i = 0; i < 10; i++) { const a = Math.random() * TAU; crumbs.add(V((i % 2 ? .22 : -.22), H + .05, (Math.random() - .5) * .3), V(Math.cos(a) * 1.2, 2.4 + Math.random() * 1.5, Math.sin(a) * 1.2), 0xc9803a, .025 + Math.random() * .02, { life: 1.4 }); }
    }
    if (p.fired) { const u = t - WAIT; toasts.forEach((x, i) => { x.position.y = H - .3 + Math.max(0, 2.6 * u - 4 * u * u) * (1 + i * .3); x.rotation.z = u * (i ? 4 : -3); }); if (u > .9) { p.armed = false; toasts.forEach(x => { x.visible = false; }); } }
    g.position.y = p.armed && !p.fired ? Math.sin(t * 40) * .004 : 0;
  };
  return p;
}

// Alarm clock lying face up: the hands turn under the cat; then it rings, shakes, hops and, on its last big
// hop, tips to one side and flings you off that way (Mau: «la caída está muy chafa, debe aventar hacia un lado»).
function despertador() {
  const g = new THREE.Group(), R = .78, H = .42;
  const body = new THREE.Group(); g.add(body);
  add(body, cyl(R, H, 0xd9483b, { surface: 'glossy' }, .08, 56));
  const face = canvasTex(256, 256, c => { c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(128, 128, 124, 0, TAU); c.fill(); c.fillStyle = '#2a2150'; c.font = '800 34px "Baloo 2", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) { const a = i / 12 * TAU - Math.PI / 2; c.fillText(i, 128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96); } });
  add(body, new THREE.Mesh(new THREE.CircleGeometry(R - .08, 56), M(0xffffff, { map: face, surface: 'enamel' })), 0, H + .005, 0).rotation.x = -Math.PI / 2;
  const hands = new THREE.Group(); add(body, hands, 0, H + .012, 0);
  const hh = add(hands, box(.05, .02, .34, 0x2a2150, {}, .008), 0, 0, .14); add(hands, box(.04, .02, .5, 0x2a2150, {}, .008), 0, .006, .22);
  [-.55, .55].forEach(x => { const b = new THREE.Mesh(new THREE.SphereGeometry(.28, 24, 12, 0, TAU, 0, Math.PI / 2), M(0xe8c66a, { surface: 'glossy' })); const m = part(b.geometry, b.material); m.rotation.z = Math.PI / 2 * Math.sign(x) * -1; add(body, m, x * 1.35, H * .5, -.35); });
  const hammer = add(body, box(.06, .06, .35, 0x9aa3ad, { surface: 'glossy' }, .02), 0, H * .5, -.75);
  for (const x of [-.45, .45]) add(g, ball(.1, 0x2a2150), x, .02, .45);
  contact(g, R * 2, R * 2); compact(body, [hands, hammer]); compact(g, [body]);
  // side: which way the last hop tips (+1 right, -1 left). kick: true on the frame it flings the cat.
  const p = { g, h: H, hit: { r: .6 }, top: () => H + g.position.y + Math.sin(-body.rotation.z) * .4 * p.side, ring: false, kick: false, side: 1, mat: 'metal' };
  let t = 0, on = false;
  p.start = () => { on = true; t = 0; p.ring = false; p.kick = false; };
  p.tick = dt => {
    hands.children[1].rotation.y -= dt * (on ? 4 : .4); hh.rotation.y -= dt * (on ? .4 : .04); t += dt; p.kick = false;
    if (on && t > 2.2 && !p.ring) { p.ring = true; hear('ring'); }
    if (p.ring && t > 3.2 && t - dt <= 3.2) hear('ring');
    const k = p.ring ? 1 : on && t > 1.4 ? (t - 1.4) / .8 * .3 : 0;
    // Ringing: small hops getting bigger; at 3 s one big hop that tips it over to `side`, then it rocks back.
    const r = t - 2.2, big = p.ring && r > .8 ? r - .8 : -1;
    body.rotation.x = Math.cos(t * 47) * .03 * k;
    if (big >= 0 && big < 1.4) {
      g.position.y = Math.max(0, Math.sin(Math.min(1, big / .45) * Math.PI)) * .32;
      body.rotation.z = -p.side * (big < .25 ? big / .25 * .5 : .5 * Math.exp(-(big - .25) * 3) * Math.cos((big - .25) * 9));
      if (big - dt < .18 && big >= .18) p.kick = true;
    } else {
      g.position.y = p.ring ? Math.abs(Math.sin(t * 22)) * .06 * Math.min(1, r * 2) : 0;
      body.rotation.z = Math.sin(t * 55) * .03 * k;
    }
    hammer.position.x = p.ring ? Math.sin(t * 60) * .55 : 0;
    if (p.ring && t > 4.6) { on = false; p.ring = false; body.rotation.z = 0; g.position.y = 0; }
  };
  return p;
}

// Toy train wagon going back and forth on its track: you ride it.
function tren() {
  const g = new THREE.Group(), L = 3.2;
  for (const z of [-.3, .3]) add(g, box(L, .05, .06, 0x8a8f99, { surface: 'glossy' }, .02), 0, .02, z);
  for (let i = 0; i < 9; i++) add(g, box(.12, .04, .82, 0x8a5a33, {}, .015), (i / 8 - .5) * (L - .2), 0, 0);
  for (const s of [-1, 1]) add(g, box(.08, .16, .74, 0xd9483b, {}, .03), s * L / 2, 0, 0);   // bumpers at the ends
  compact(g);
  const deck = new THREE.Group(); add(g, deck, 0, .07, 0);
  const car = add(deck, new THREE.Group());
  add(car, box(1.05, .5, .78, 0xd9483b, { surface: 'glossy' }, .06), 0, .12, 0);
  add(car, box(1.12, .06, .84, 0xffd76a, { surface: 'glossy' }, .03), 0, .6, 0);
  add(car, ball(.06, 0xffd76a, { surface: 'glossy' }), .58, .3, 0);
  // Painted planks, rivets in the corners and a big «7» on each side; couplers at both ends (18 dic 2026).
  const side = (z, ry) => { const m = add(car, sticker('wagonSide', .98, .42, (c, Wp, Hp) => { c.strokeStyle = 'rgba(90,20,15,.35)'; c.lineWidth = 2; for (let y = Hp / 4; y < Hp; y += Hp / 4) { c.beginPath(); c.moveTo(4, y); c.lineTo(Wp - 4, y); c.stroke(); }
    c.fillStyle = '#ffd76a'; for (const [x, y] of [[8, 8], [Wp - 8, 8], [8, Hp - 8], [Wp - 8, Hp - 8]]) { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); }
    c.font = '800 46px "Baloo 2", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 6; c.strokeStyle = '#2a2150'; c.strokeText('7', Wp / 2, Hp / 2 + 3); c.fillText('7', Wp / 2, Hp / 2 + 3); }, 192), 0, .37, z); m.rotation.y = ry; };
  side(.395, 0); side(-.395, Math.PI);
  for (const s2 of [-1, 1]) add(car, box(.1, .08, .14, 0x2a2533, {}, .02), s2 * .56, .2, 0);
  const wheels = [];
  for (const x of [-.32, .32]) for (const z of [-.42, .42]) { const w = add(deck, new THREE.Group(), x, .15, z + (z > 0 ? -.04 : .04)); add(w, cyl(.15, .08, 0x2a2150, { surface: 'glossy' }, .02, 20), 0, -.04, 0); add(w, box(.04, .09, .2, 0xffd76a, {}, .01), 0, -.005, 0); w.rotation.x = Math.PI / 2; wheels.push(w); }
  compact(car);
  // Spacing counts the whole track; landing and walls only the wagon.
  const p = { g, h: .73, hit: { box: [.5, .38] }, space: [L / 2, .45], deck, top: () => .73 + car.position.y, move: true, mat: 'madera' };
  let t = 0, prev = 0, bump = 9;
  p.tick = dt => {
    t += dt; bump += dt;
    const x = Math.sin(t * .9) * (L / 2 - .7), v = x - prev; prev = x; deck.position.x = x;
    if (Math.abs(x) > L / 2 - .72 && bump > 1) { bump = 0; hear('tug'); }   // a little knock at each end
    car.position.y = Math.abs(Math.sin(t * 9)) * .012 + Math.max(0, shake(bump, .04, 6, 18));
    car.rotation.z = -v * 1.5 + shake(bump, .04, 5, 14) * Math.sign(x);
    wheels.forEach(w => { w.rotation.y -= v / .15; });
  };
  return p;
}

// Robot vacuum: stays on its spot and turns on its own axis with you on top; like the office chair, it stops dead
// when you press and the jump goes where the cat is facing (Mau: «que solo gire en su propio eje… como la silla»).
let GLOW;
const glowTex = () => GLOW || (GLOW = canvasTex(64, 64, (c, w) => { const r = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, '#fff'); r.addColorStop(.35, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, w, w); }), GLOW.userData.shared = true, GLOW);
function aspiradora() {
  const g = new THREE.Group();
  const deck = new THREE.Group(); g.add(deck);
  add(deck, cyl(.62, .2, 0x3a3f4a, { surface: 'glossy' }, .06, 48));
  add(deck, cyl(.5, .03, 0x23272f, { surface: 'glossy' }, .01, 40), 0, .2, 0);
  const led = add(deck, cyl(.09, .04, 0x5fd3a8, { surface: 'glossy' }, .015, 20), 0, .21, .3);
  // On top: a fine ring, two printed buttons, a little bump for its eye at the front and a paw sticker (18 dic 2026).
  const topP = add(deck, sticker('vacTop', 1, 1, (c, Wp) => { const C = Wp / 2; c.strokeStyle = 'rgba(160,170,190,.55)'; c.lineWidth = 3; c.beginPath(); c.arc(C, C, Wp * .46, 0, 7); c.stroke();
    c.strokeStyle = 'rgba(200,210,225,.8)'; c.lineWidth = 3; c.beginPath(); c.arc(C - 26, C - 40, 9, 0, 7); c.stroke(); c.beginPath(); c.moveTo(C + 18, C - 48); c.lineTo(C + 30, C - 40); c.lineTo(C + 18, C - 32); c.closePath(); c.stroke();
    c.fillStyle = '#f7a7b8'; c.beginPath(); c.ellipse(C - 70, C + 40, 14, 11, 0, 0, 7); c.fill(); for (const [x, y] of [[-14, -16], [-5, -22], [5, -22], [14, -16]]) { c.beginPath(); c.ellipse(C - 70 + x, C + 40 + y, 5, 6, 0, 0, 7); c.fill(); } }, 256), 0, .213, 0);
  topP.rotation.x = -Math.PI / 2; topP.position.y = .233; topP.scale.setScalar(.98);
  const eye = add(deck, ball(.07, 0x15171c, { surface: 'glossy' }), 0, .17, .5); eye.scale.set(1.6, .6, 1);
  const bump = new THREE.Mesh(new THREE.TorusGeometry(.62, .035, 8, 40, Math.PI), M(0x9aa3ad)); bump.rotation.x = Math.PI / 2; add(deck, bump, 0, .1, 0);
  const brushes = [-1, 1].map(s => { const b = add(deck, new THREE.Group(), s * .42, .02, .42); for (let i = 0; i < 3; i++) { const k = add(b, box(.03, .01, .22, 0x2a2150, {}, .004)); k.rotation.y = i / 3 * TAU; } return b; });
  // A soft amber glow around the light while the cat rides it (additive, no shadow, drawn after the deck).
  const glow = add(deck, new THREE.Mesh(new THREE.CircleGeometry(.24, 24), new THREE.MeshBasicMaterial({ color: 0xff9a2a, map: glowTex(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })), 0, .255, .3);
  glow.rotation.x = -Math.PI / 2; glow.renderOrder = 2;
  contact(g, 1.24, 1.24); compact(deck, [led, glow, topP, ...brushes]);
  const p = { g, h: .23, hit: { r: .5 }, deck, top: () => .23, aim: true, hold: false, ridden: false, mat: 'plastico' };
  let t = 0, v = .9;
  p.tick = dt => {
    t += dt; v = lerp(v, p.hold ? 0 : 1.5, 1 - Math.exp(-dt * (p.hold ? 30 : 2)));
    deck.rotation.y += v * dt; brushes.forEach((b, i) => { b.rotation.y += dt * 20 * (i ? 1 : -1) * (v / 1.5); });
    // Green while it cleans alone; with the cat on top it blinks amber (a busy robot), solid amber while you aim.
    const blink = p.ridden && !p.hold ? (Math.sin(t * 11) > -.2 ? 1 : 0) : 1, amber = p.hold || p.ridden;
    led.material.color.setHex(!amber ? 0x5fd3a8 : blink ? 0xff9418 : 0x7a4a10);
    glow.material.opacity = lerp(glow.material.opacity, amber ? .8 * blink : 0, 1 - Math.exp(-dt * 25));
    glow.visible = glow.material.opacity > .01;
  };
  return p;
}

// Hammock between two posts. Landing sinks the cloth deep and it springs back soft; the cat's weight sets it
// swinging, the fringe trails behind the swing and the posts give a little. The jump leaves from wherever the swing
// is: it brings you closer or takes you away (Mau, 16 dic 2026: «pule bien… como la hamaca»).
function hamaca() {
  const g = new THREE.Group(), L = 2.4, Y = 1.3, SAG = .52, E = .1, W = .8, Lc = 1.76, N = 24;
  const posts = [-L / 2, L / 2].map(x => { const p = add(g, new THREE.Group(), x, 0, 0); add(p, cyl(.07, Y + .15, 0x8a5a33, {}, .03, 12)); add(p, ball(.09, 0x8a5a33), 0, Y + .16, 0); add(p, part(new THREE.TorusGeometry(.085, .022, 6, 16), M(0xf3efe5)), 0, Y, 0).rotation.x = Math.PI / 2; return p; });
  for (const x of [-L / 2, L / 2]) add(g, box(.5, .06, .3, 0x8a5a33, {}, .02), x, 0, 0);
  const swing = new THREE.Group(); add(g, swing, 0, Y, 0);
  // Woven cloth: wide bands with a thin white pinstripe between them, a fine weave and a darker hem on every edge,
  // so the cloth reads as cloth with its own outline instead of a cut sheet of paper.
  const stripes = canvasTex(512, 128, (c, w, h) => {
    const cols = ['#e8457a', '#ffd76a', '#3d8fb5', '#58b968', '#f2a516', '#8a4fb0'], bw = w / cols.length;
    cols.forEach((s, i) => { c.fillStyle = s; c.fillRect(i * bw, 0, bw + 1, h); });
    c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 1; i < cols.length; i++) c.fillRect(i * bw - 2, 0, 4, h);
    c.fillStyle = 'rgba(42,33,80,.10)'; for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1.5);
    c.fillStyle = 'rgba(255,255,255,.08)'; for (let x = 0; x < w; x += 6) c.fillRect(x, 0, 2, h);
    c.fillStyle = 'rgba(42,33,80,.55)'; c.fillRect(0, 0, w, 7); c.fillRect(0, h - 7, w, 7); c.fillRect(0, 0, 8, h); c.fillRect(w - 8, 0, 8, h);
  });
  // Where a point of the cloth is: u along it (-1..1), v across (-1..1). A parabola that sinks deeper with the cat,
  // the ends gathered narrow toward the strings and the long edges lifted a little (it wraps you).
  const at = (u, v, depth) => { const bow = 1 - u * u, k = depth / SAG; return [u * Lc / 2, -E - bow * depth + Math.abs(v) * bow * .07 * k, v * W / 2 * (.45 + .55 * Math.sqrt(bow)) * (1 - bow * .1 * (k - 1))]; };
  const geo = new THREE.PlaneGeometry(1, 1, N, 4), ps = geo.attributes.position, uv0 = Float32Array.from(geo.attributes.uv.array);
  const cloth = add(swing, part(geo, M(0xffffff, { map: stripes, side: THREE.DoubleSide }), { line: false }));
  // Fringe: a strip that hangs from each long edge, strands painted on a cut-out texture, so it always hangs from the hem.
  const ftex = canvasTex(256, 32, (c, w, h) => {
    const cols = ['#e8457a', '#ffd76a', '#3d8fb5'];
    for (let i = 0; i < 24; i++) { c.fillStyle = cols[i % 3]; const x = i * w / 24 + 3; c.fillRect(x, 4, 4, h - 8); c.beginPath(); c.arc(x + 2, h - 5, 3.2, 0, TAU); c.fill(); }
    c.fillStyle = '#f3efe5'; c.fillRect(0, 0, w, 5);
  });
  ftex.wrapS = THREE.RepeatWrapping; ftex.repeat.x = 3;
  const fringe = [-1, 1].map(sz => { const fg = new THREE.PlaneGeometry(1, 1, N, 1); return { sz, fg, m: add(swing, part(fg, M(0xffffff, { map: ftex, side: THREE.DoubleSide, alphaTest: .5 }), { line: false })) }; });
  const shape = (depth, trail) => {
    for (let i = 0; i < ps.count; i++) { const [x, y, z] = at(uv0[i * 2] * 2 - 1, uv0[i * 2 + 1] * 2 - 1, depth); ps.setXYZ(i, x, y, z); }
    ps.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
    for (const { sz, fg } of fringe) {
      const fp = fg.attributes.position, fu = fg.attributes.uv.array;
      for (let i = 0; i < fp.count; i++) {
        const u = (fu[i * 2] * 2 - 1) * .86, top = fu[i * 2 + 1] > .5, [x, y, z] = at(u, sz, depth);
        fp.setXYZ(i, x, top ? y + .01 : y - .15, top ? z : z + sz * .015 + trail * .15);
      }
      fp.needsUpdate = true; fg.computeBoundingSphere();
    }
  };
  shape(SAG, 0);
  // Strings: a fan from each ring on the post to the gathered end of the cloth (they do not move with the sag).
  const up = V(0, 1, 0);
  for (const s of [-1, 1]) for (let j = 0; j < 5; j++) {
    const a = V(s * (L / 2 - .1), 0, 0), [x, y, z] = at(s, j / 2 - 1, SAG), b = V(x, y, z), d = b.clone().sub(a), len = d.length();
    const r = add(swing, cyl(.009, len, 0xf3efe5, {}, .004, 5)); r.position.copy(a); r.quaternion.setFromUnitVectors(up, d.normalize());
  }
  for (const s of [-1, 1]) add(swing, ball(.035, 0xf3efe5, {}, 10, 8), s * (L / 2 - .1), 0, 0);
  const deck = new THREE.Group(); add(swing, deck, 0, -E - SAG, 0);
  contact(g, L, .9, false); compact(swing, [cloth, deck, ...fringe.map(f => f.m)]);
  const p = { g, h: Y - E - SAG, hit: { box: [.5, .3] }, deck, top: () => Y - E - SAG - sag, move: true, swing, mat: 'suave', ridden: false };
  let t = 0, amp = .06, sag = 0, sv = 0, lt = 9, lag = 0;
  // The cat's weight: the landing drops the cloth deep and it bounces; while the cat stays, the hammock stays down.
  p.land = () => { lt = 0; amp = .34; sv += 2.6; };
  p.start = () => {};
  p.tick = dt => {
    t += dt; lt += dt;
    amp = lerp(amp, .06, 1 - Math.exp(-dt * .35));
    const k = Math.min(dt, .05), goal = p.ridden ? .24 : 0; sv += ((goal - sag) * 70 - sv * 5) * k; sag = Math.max(-.05, sag + sv * k);
    const a = Math.sin(t * 2.1) * amp; swing.rotation.x = a;
    lag += (a - lag) * (1 - Math.exp(-dt * 5));                        // the fringe follows a beat late
    shape(SAG + sag, (lag - a) * 1.6 + Math.sin(t * 7) * .04); deck.position.y = -E - SAG - sag;
    posts.forEach((q, i) => { q.rotation.x = a * .05; q.rotation.z = shake(lt, .025, 4, 11) * (i ? -1 : 1) + sag * .12 * (i ? 1 : -1); }); // the weight pulls the posts in
  };
  return p;
}

// Jack-in-the-box: land, the crank turns by itself, the lid pops and the spring throws you high and far.
// Jump before it pops and it is an ordinary jump; the lid opens behind you, empty-handed.
function sorpresa() {
  const g = new THREE.Group(), S = .95;
  const tex = canvasTex(128, 128, c => { c.fillStyle = '#ffd76a'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#e8457a'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) c.fillRect(i * 32, j * 32, 32, 32); });
  add(g, part(roundBox(S, S, S, .06), M(0xffffff, { map: tex })));
  // A burst with a big «?» on two sides (18 dic 2026): what's inside is the surprise.
  const burst = (c, W) => { const C = W / 2; c.fillStyle = '#ffffff'; c.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r = i % 2 ? W * .36 : W * .48; c.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r); } c.closePath(); c.fill();
    c.strokeStyle = '#2a2150'; c.lineWidth = 5; c.stroke(); c.font = `800 ${W * .5}px "Baloo 2", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#3d8fb5'; c.lineWidth = 8; c.strokeText('?', C, C + W * .04); c.fillText('?', C, C + W * .04); };
  add(g, sticker('boxQ', .56, .56, burst, 160), 0, S * .5, S / 2 + .003).rotation.z = .1;
  add(g, sticker('boxQ', .56, .56, burst, 160), -S / 2 - .003, S * .5, 0).rotation.y = -Math.PI / 2;
  const lid = new THREE.Group(); add(g, lid, 0, S, -S / 2);
  add(lid, box(S + .04, .07, S + .04, 0x3d8fb5, { surface: 'glossy' }, .03), 0, 0, S / 2);
  const crank = new THREE.Group(); add(g, crank, S / 2 + .02, S * .55, 0);
  add(crank, cyl(.03, .14, 0x9aa3ad, { surface: 'glossy' }, .01, 8)).rotation.z = -Math.PI / 2;
  const arm = add(crank, box(.04, .22, .04, 0x9aa3ad, { surface: 'glossy' }, .015), .14, 0, 0);
  add(arm, ball(.05, 0xd9483b, { surface: 'glossy' }), 0, .14, 0);
  const spring = new THREE.Group(); add(g, spring, 0, S * .4, 0); spring.visible = false;
  add(spring, part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 60 }, (_, i) => V(Math.cos(i * .7) * .16, i * .012, Math.sin(i * .7) * .16))), 120, .02, 6), M(0x9aa3ad, { surface: 'glossy' }), { w: .004 }));
  const head = add(spring, ball(.2, 0xfff1e6), 0, .82, 0);
  add(head, ball(.06, 0xd9483b), 0, 0, .2);
  add(head, part(new THREE.ConeGeometry(.15, .3, 16), M(0x8a4fb0)), 0, .25, 0);
  contact(g, S, S, false); compact(g, [lid, crank, spring]);
  const p = { g, h: S + .04, hit: { box: [.4, .4] }, top: () => S + .04, fired: false, armed: false, mat: 'carton' };
  let t = 0;
  p.start = () => { p.armed = true; t = 0; p.fired = false; spring.visible = false; lid.rotation.x = 0; hear('crank'); };
  p.tick = dt => {
    if (p.armed) { t += dt; crank.rotation.x += dt * 9; }
    if (p.armed && t > 1.5 && !p.fired) { p.fired = true; hear('boing'); }
    if (p.fired) { const u = t - 1.5; lid.rotation.x = -Math.min(2, u * 14); spring.visible = true; spring.scale.y = Math.min(1.2, u * 7) * (1 + Math.sin(u * 18) * .12 * Math.exp(-u * 3)); spring.rotation.y = Math.sin(u * 6) * .3; if (u > 2.4) { p.armed = false; p.fired = false; spring.visible = false; lid.rotation.x = 0; } }
  };
  return p;
}

// Box fan lying face up: wind lifts the cat a little; charge while floating and the jump goes higher and farther.
function ventilador() {
  const g = new THREE.Group(), S = 1.2, H = .38;
  add(g, box(S, H, S, 0xf0ece2, {}, .08));
  add(g, cyl(S * .4, .02, 0x2a2533, {}, .01, 40), 0, H - .02, 0);
  const blades = new THREE.Group(); add(g, blades, 0, H - .06, 0);
  for (let i = 0; i < 5; i++) { const b = add(blades, box(.2, .02, .42, 0x8fc8e8, { surface: 'glossy' }, .01), 0, 0, 0); b.rotation.y = i / 5 * TAU; b.position.set(Math.sin(i / 5 * TAU) * .22, 0, Math.cos(i / 5 * TAU) * .22); }
  for (let i = -4; i <= 4; i++) { add(g, box(.02, .02, S * .86, 0x9aa3ad, { surface: 'glossy' }, .008), i * .12, H + .01, 0); }
  const knob = add(g, cyl(.06, .05, 0x3d8fb5, { surface: 'glossy' }, .015, 16), S / 2 + .02, H * .5, .3); knob.rotation.z = Math.PI / 2;
  // The speeds printed on the front (0 1 2 3, the 3 lit), and a grey line of dust on the edge (18 dic 2026).
  add(g, sticker('fanFront', .7, .16, (c, Wp, Hp) => { c.font = '800 34px "Baloo 2", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    ['0', '1', '2', '3'].forEach((n, i) => { const x = Wp * (.14 + i * .24); c.fillStyle = i === 3 ? '#3d8fb5' : '#d7d2c6'; c.beginPath(); c.roundRect(x - 26, 8, 52, Hp - 16, 12); c.fill(); c.fillStyle = i === 3 ? '#ffffff' : '#7a7468'; c.fillText(n, x, Hp / 2 + 2); }); }, 320), 0, H * .5, S / 2 + .003);
  const ribbons = [-.35, 0, .35].map(x => { const r = add(g, new THREE.Mesh(new THREE.PlaneGeometry(.06, .5), flat([0xe8457a, 0xffd76a, 0x58b968][Math.round(x / .35) + 1], { side: THREE.DoubleSide })), x, H + .25, -.5); return r; });
  contact(g, S, S, false); compact(g, [blades, ...ribbons]); compact(blades);
  const wind = bits(g);
  // lifts: the game says each frame whether the cat is on it (riding); charged while floating, the jump goes further.
  const p = { g, h: H + .02, hit: { box: [.52, .52] }, top: () => H + .02 + p.lift, lift: 0, riding: false, lifts: true, mat: 'plastico', boost: () => p.lift > .15 ? 1.2 : 1 };
  let t = 0, gust = 0;
  p.start = () => { p.riding = true; t = 0; };
  p.tick = dt => {
    t += dt; blades.rotation.y += dt * 24; wind.tick(dt);
    const want = p.riding ? .28 + Math.sin(t * 3) * .05 : 0; p.lift = lerp(p.lift, want, 1 - Math.exp(-dt * 4));
    // Little white gusts rise off the grille, more of them and faster under the cat.
    gust += dt * (p.riding ? 14 : 5);
    while (gust > 1) { gust--; const x = (Math.random() - .5) * S * .7, z = (Math.random() - .5) * S * .7; wind.add(V(x, H + .05, z), V(x * .3, (p.riding ? 3.2 : 2) + Math.random(), z * .3), 0xffffff, .03 + Math.random() * .02, { steam: true, life: .45, opacity: .7 }); }
    const k = p.riding ? 1.8 : 1;
    ribbons.forEach((r, i) => { r.rotation.x = Math.sin(t * 16 * k + i) * .25 * k; r.rotation.y = Math.sin(t * 9 * k + i * 2) * .3 * k; });
  };
  return p;
}

// Pressure cooker: once you land it heats up, steam leaks from the sides more and more and the valve spins faster;
// each puff lifts the cat; the third big one throws you off to one side
// (Mau: «pulir la caída y le falta vapor a los lados para que se entienda que se está calentando»).
function olla() {
  const g = new THREE.Group(), R = .62, H = .62;
  // b holds the pot so it can squash and stretch with each puff; the contact shadow stays on the floor.
  const b = new THREE.Group(); g.add(b);
  add(b, cyl(R, H, 0xc9d1da, { surface: 'glossy' }, .06, 48));
  const lid = add(b, new THREE.Group(), 0, H - .02, 0);
  add(lid, cyl(R + .04, .1, 0x9aa3ad, { surface: 'glossy' }, .04, 48, R - .05));
  const handles = [-1, 1].map(s => add(b, box(.42, .08, .14, 0x2a2533, {}, .03), s * (R + .2), H - .02, 0));
  // Weighted valve that rocks and spins, and a red pressure pin that rises as it heats up.
  const valve = add(lid, new THREE.Group(), .32, .09, .1);
  add(valve, cyl(.07, .12, 0x2a2533, { surface: 'glossy' }, .02, 12));
  add(valve, ball(.035, 0x2a2533, { surface: 'glossy' }, 10, 8), 0, .14, 0);
  const pin = add(lid, cyl(.035, .1, 0xd9483b, { surface: 'glossy' }, .012, 12), -.28, .02, -.12);
  const label = add(b, cyl(R + .004, .12, 0xf2c14e, {}, .01, 48), 0, .2, 0);
  contact(g, R * 2, R * 2); compact(b, [lid, valve, pin, ...handles]); compact(lid, [valve, pin]);
  const steam = bits(g);
  let hop = 9, hopH = .3, leak = 0, sq = 9, heat = 0;
  const p = { g, h: H + .08, hit: { r: .48 }, top: () => (H + .08) * b.scale.y + (hop < .45 ? Math.sin(hop / .45 * Math.PI) * hopH : 0), puff: 0, blow: false, on: false, side: -1, mat: 'metal' };
  let t = 0, next = 1.1, spin = 0;
  p.start = () => { p.on = true; t = 0; next = 1.1; p.puff = 0; };
  p.tick = dt => {
    hop += dt; sq += dt; steam.tick(dt);
    heat = p.on ? Math.min(1, t / 3.3) : Math.max(0, heat - dt * .6);
    // The valve spins faster with heat and rocks on its seat; the pin rises; the lid and handles rattle.
    spin += dt * (2 + heat * 26 + (p.puff ? 6 : 0)); valve.rotation.set(Math.sin(t * 37) * .12 * heat, spin, Math.cos(t * 41) * .12 * heat);
    pin.position.y = .02 + heat * .08;
    lid.position.y = H - .02 + Math.max(0, Math.sin(t * 46)) * .012 * heat;
    handles.forEach((hd, i) => { hd.rotation.x = Math.sin(t * 53 + i * 2) * .05 * heat; });
    // Squash and stretch on each puff: up tall, then a squat, then settles.
    const k = sq < 1 ? Math.exp(-sq * 5) * Math.cos(sq * 16) : 0; b.scale.set(1 - k * .05, 1 + k * .09, 1 - k * .05);
    b.position.y = Math.max(0, Math.sin(t * 30)) * .01 * (1 + heat * 2);
    p.blow = false; if (!p.on) return; t += dt;
    // Heat: a thin wisp from the rim at first, more and thicker as the puffs come.
    leak += dt * (3 + heat * 14);
    while (leak > 1) {
      leak--; const a = Math.random() * TAU;
      steam.add(V(Math.sin(a) * (R + .05), H + .02, Math.cos(a) * (R + .05)), V(Math.sin(a) * .5, .6 + Math.random() * .4, Math.cos(a) * .5), 0xffffff, .07 + heat * .07, { steam: true, life: .9 + heat * .5, opacity: .55 + heat * .3 });
    }
    // Just before a puff the pot shudders harder.
    if (next - t < .25) b.rotation.z = Math.sin(t * 70) * .02 * (1 + p.puff); else b.rotation.z *= .8;
    if (t > next) {
      p.puff++; p.blow = true; hop = 0; sq = 0; hear('hiss', p.puff); hopH = p.puff >= 3 ? .9 : .3; next += 1.1;
      // A jet from the valve: small puffs on the first two, a big cloud on the third.
      const big = p.puff >= 3;
      for (let i = 0; i < (big ? 16 : 7); i++) steam.add(V(.32, H + .16, .1), V((Math.random() - .5) * (big ? 1.6 : .6), 2.6 + Math.random() * (big ? 2 : 1), (Math.random() - .5) * (big ? 1.6 : .6)), 0xffffff, big ? .2 : .11, { steam: true, life: big ? 1.3 : .9, opacity: .9 });
      if (big) p.on = false;
    }
  };
  return p;
}

// Giant yarn ball: rolls slowly forward with you on top, walking on it like a log.
function estambre() {
  const g = new THREE.Group(), R = .62;
  const deck = new THREE.Group(); add(g, deck, 0, 0, 0);
  const roll = new THREE.Group(); add(deck, roll, 0, R, 0);
  // Variegated yarn: wound strands in three tones with a light ply line, so it reads as yarn and not as a pink ball.
  const PAL = [['#e8457a', '#f2a516', '#ffd76a'], ['#3d8fb5', '#58b968', '#a6e3d8'], ['#8a4fb0', '#e8457a', '#f7b7c8']][Math.floor(Math.random() * 3)];
  const tex = canvasTex(512, 256, (c, W, H) => {
    c.fillStyle = PAL[0]; c.fillRect(0, 0, W, H); c.lineCap = 'round';
    for (let i = 0; i < 140; i++) {
      const y0 = Math.random() * H, a = (Math.random() - .5) * 1.6, col = PAL[i % 3], len = 60 + Math.random() * 160, x0 = Math.random() * W;
      c.strokeStyle = col; c.lineWidth = 7; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + len / 2, y0 + Math.sin(a) * 40, x0 + len, y0 + Math.sin(a) * len * .4); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.stroke();
      c.strokeStyle = 'rgba(42,33,80,.18)'; c.lineWidth = 1; c.setLineDash([3, 4]); c.stroke(); c.setLineDash([]);
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  add(roll, ball(R, 0xffffff, { w: .012, map: tex }, 32, 20));
  // Raised strands wound over it in the three tones.
  const cols = PAL.map(h => new THREE.Color(h).getHex());
  for (let i = 0; i < 6; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(R + .004, .015, 6, 56), M(cols[i % 3])); t.rotation.set(i * .61, i * 1.37, i * .29); roll.add(t); }
  // Two knitting needles stuck through it, with round knobs.
  for (const [rx, ry] of [[.35, .5], [-.3, -.4]]) {
    const n = add(roll, new THREE.Group()); n.rotation.set(Math.PI / 2 + rx * .5, 0, ry * .6); // along the roll axis: they turn in place, never under the cat
    add(n, cyl(.022, 1.9, 0xd9b98c, { surface: 'glossy' }, .01, 8), 0, -.95, 0);
    add(n, ball(.06, cols[1], { surface: 'glossy' }, 12, 8), 0, -.95, 0);
  }
  compact(roll);
  // The loose end trailing on the floor, in the first tone.
  const tail = add(g, part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, .02, 0), V(-.5, .02, .3), V(-.9, .02, -.1), V(-1.3, .02, .2)]), 30, .022, 6), M(cols[0]), { w: .004 }), -.4, 0, 0);
  const p = { g, h: R * 2, hit: { r: .34 }, deck, top: () => R * 2, move: true, riding: false, mat: 'suave' };
  let t = 0, x = 0;
  p.start = () => { p.riding = true; t = 0; };
  p.tick = dt => { if (!p.riding) return; t += dt; const v = Math.min(.3, t * .4); x += v * dt; deck.position.x = x; roll.rotation.z -= v * dt / R; tail.scale.x = 1 + x * .8; if (t > 3) p.riding = false; };
  p.reset = () => { x = 0; deck.position.x = 0; roll.rotation.z = 0; tail.scale.x = 1; };
  return p;
}

// An open box: the cat drops in and peeks out (only the head shows); jumping out starts from low down.
function cajita() {
  const g = new THREE.Group(), W = 1.2, H = .7, D = 1.05, T = .05, CARD = 0xd9a066;
  const card = M(CARD, { surface: 'cardboard' });
  add(g, part(roundBox(W, .06, D, .02), card));
  for (const [x, z, w, d] of [[0, D / 2, W, T], [0, -D / 2, W, T], [W / 2, 0, T, D], [-W / 2, 0, T, D]]) add(g, part(roundBox(w, H, d, .02), card), x, 0, z);
  const flaps = [[0, D / 2, W, .5, 0], [0, -D / 2, W, .5, Math.PI], [W / 2, 0, D, .45, -Math.PI / 2], [-W / 2, 0, D, .45, Math.PI / 2]].map(([x, z, w, l, ry]) => {
    const pv = new THREE.Group(); add(g, pv, x, H, z); pv.rotation.y = ry;
    const f = add(pv, part(roundBox(w, .03, l, .012), card), 0, 0, l / 2); pv.rotation.x = .0; pv.userData.f = f; pv.rotation.order = 'YXZ'; pv.rotation.x = .55; return pv;
  });
  const stampT = canvasTex(256, 96, c => { c.strokeStyle = '#8a4fb0'; c.lineWidth = 6; c.strokeRect(8, 8, 240, 80); c.fillStyle = '#8a4fb0'; c.font = '800 40px "Baloo 2", sans-serif'; c.textAlign = 'center'; c.fillText('PARA EL GATO', 128, 62); });
  add(g, new THREE.Mesh(new THREE.PlaneGeometry(.8, .3), flat(0xffffff, { map: stampT, transparent: true })), 0, H * .5, D / 2 + .03);
  contact(g, W, D, false);
  let y = H;
  const p = { g, h: H, hit: { box: [.5, .42] }, inside: false, top: () => y, mat: 'carton' };
  let t = 0;
  p.start = () => { p.inside = true; t = 0; };
  p.tick = dt => { t += dt; if (p.inside) y = lerp(y, .06, 1 - Math.exp(-dt * 9)); flaps.forEach((f, i) => { f.rotation.x = .55 + (p.inside ? Math.sin(t * 9 + i) * .06 * Math.exp(-t * 2) : 0); }); };
  return p;
}

export const NUEVAS = { sillon, buro, platos, pastel, papel, cubeta, baul, galletas, pecera, rascador,
  tostador, despertador, tren, aspiradora, hamaca, sorpresa, ventilador, olla, estambre, cajita };
