// Home platforms, soft-edged, each with its own size. Every maker takes r(), a seeded random in [0, 1),
// so the same seed always builds the same piece. Returns { g, h, hit } with g's origin on the floor.
// hit: { box: [halfX, halfZ] } or { r }.
import * as THREE from 'three';
import { look, M, flat, part, canvasTex } from './look.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const pick = (r, a) => a[Math.floor(r() * a.length)];
const span = (r, a, b) => a + r() * (b - a);

export function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Box with rounded edges: an extruded rounded rectangle, standing up.
export function roundBox(w, h, d, b = .07) {
  if (look.style === 'toy' && look.round) b = Math.min(b * look.round, w * .45, h * .45, d * .45);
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
const stamp = (text, col, w = 256, h = 128) => canvasTex(w, h, (c) => {
  c.strokeStyle = col; c.lineWidth = 7; c.beginPath(); c.roundRect(14, 22, w - 28, h - 44, 12); c.stroke();
  c.fillStyle = col; c.font = `800 ${h * .36}px "Baloo 2", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 3);
});
const arrows = col => canvasTex(128, 128, (c) => {
  c.fillStyle = col; for (const x of [34, 94]) { c.beginPath(); c.moveTo(x, 20); c.lineTo(x + 22, 54); c.lineTo(x + 8, 54); c.lineTo(x + 8, 100); c.lineTo(x - 8, 100); c.lineTo(x - 8, 54); c.lineTo(x - 22, 54); c.closePath(); c.fill(); }
});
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

const CARD = 0xd9a066, TAPE = 0xf3dfae;

export const PROPS = {
  // Moving box: any size from a shoebox to a big cube; flaps, tape, stamps.
  caja(r, text) {
    const g = new THREE.Group(), w = span(r, 1.05, 1.7), d = span(r, 1.05, 1.6), h = span(r, .65, 1.15);
    text = text || pick(r, [['FRÁGIL', '#d9483b'], ['COCINA', '#2f6f9f'], ['LIBROS', '#3c8a4f'], ['ROPA', '#8a4fb0']]);
    g.add(part(roundBox(w, h, d, .05), M(CARD, { surface: 'cardboard' })));
    // Flap seam and tape across the top, down the front.
    const seam = new THREE.Mesh(roundBox(.012, .01, d - .06, .004), M(0x9c6a3a)); seam.position.y = h; g.add(seam);
    const tape = new THREE.Mesh(roundBox(.3, .016, d + .01, .006), M(TAPE, { surface: 'enamel', transparent: true, opacity: .85 })); tape.position.y = h - .008; g.add(tape);
    const tapeF = new THREE.Mesh(roundBox(.3, .26, .016, .006), M(TAPE, { surface: 'enamel', transparent: true, opacity: .85 })); tapeF.position.set(0, h - .26, d / 2 - .002); g.add(tapeF);
    const t = stamp(text[0], text[1]), s = Math.min(.85, w * .55);
    g.add(decal(t, s, s / 2, V(w / 2 + .004, h * .45, 0), Math.PI / 2));
    g.add(decal(arrows(text[1]), .26, .26, V(-.25 * w + .1, h * .55, d / 2 + .004)));
    contact(g, w, d);
    return { g, h, hit: { box: [w / 2, d / 2] } };
  },
  // Two boxes, the small one on top and a little turned: the top box is the landing spot.
  torre(r) {
    const g = new THREE.Group();
    const a = PROPS.caja(r), b = PROPS.caja(() => r() * .45);
    g.add(a.g); b.g.position.y = a.h; b.g.rotation.y = span(r, -.25, .25); b.g.children.at(-1).visible = false; g.add(b.g);
    const [bx, bz] = b.hit.box, hb = Math.min(bx, bz) * .92;
    return { g, h: a.h + b.h, hit: { box: [hb, hb] }, foot: a.hit.box };
  },
  lavadora(r) {
    const g = new THREE.Group(), w = span(r, 1.25, 1.4), h = span(r, 1.2, 1.35);
    const body = new THREE.Group(); body.position.y = .06; g.add(body);
    body.add(part(roundBox(w, h - .06, w, .1), M(0xf4f3ee, { surface: 'enamel' })));
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const f = part(new THREE.CylinderGeometry(.05, .06, .07, 12), M(0x3d3a40)); f.position.set(x * (w / 2 - .14), .035, z * (w / 2 - .14)); g.add(f); }
    const fz = w / 2;
    const panel = new THREE.Mesh(roundBox(w - .14, .22, .04, .015), M(0xd7dde0, { surface: 'enamel' })); panel.position.set(0, h - .34, fz - .005); body.add(panel);
    const drawer = new THREE.Mesh(roundBox(.36, .14, .05, .015), M(0xe9ecee, { surface: 'enamel' })); drawer.position.set(-w / 2 + .3, h - .3, fz + .01); body.add(drawer);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(.065, .065, .05, 24), M(0x8fb9cf, { surface: 'glossy' })); knob.rotation.x = Math.PI / 2; knob.position.set(w / 2 - .25, h - .29, fz + .03); body.add(knob);
    const led = new THREE.Mesh(new THREE.CircleGeometry(.018, 12), new THREE.MeshBasicMaterial({ color: 0x6ff0a0 })); led.position.set(.02, h - .29, fz + .02); body.add(led);
    const ring = part(new THREE.TorusGeometry(.33, .06, 16, 44), M(0xc9cfd2, { surface: 'glossy', metalness: .4 }), { w: .012 }); ring.position.set(0, .5, fz + .01); body.add(ring);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(.3, 40), M(0x5aa7cf, { surface: 'glossy', transparent: true, opacity: .9 })); glass.position.set(0, .5, fz + .012); body.add(glass);
    const clothes = new THREE.Mesh(new THREE.CircleGeometry(.2, 20, 3.4, 2.2), M(0xf28fb1, { surface: 'fabric' })); clothes.position.set(0, .48, fz + .008); body.add(clothes);
    const shine = new THREE.Mesh(new THREE.CircleGeometry(.07, 20), flat(0xffffff, { transparent: true, opacity: .55 })); shine.position.set(-.11, .62, fz + .016); body.add(shine);
    const hinge = new THREE.Mesh(roundBox(.06, .18, .05, .015), M(0xc9cfd2, { surface: 'glossy' })); hinge.position.set(-.36, .41, fz + .015); body.add(hinge);
    contact(g, w, w);
    return { g, h, hit: { box: [w / 2, w / 2] } };
  },
  maleta(r) {
    const g = new THREE.Group(), w = span(r, 1.4, 1.95), h = span(r, .6, .85), d = span(r, 1.0, 1.25);
    const col = pick(r, [0xef7558, 0x4f9bd6, 0xf2c14e, 0x6bbf8a]);
    const body = new THREE.Group(); body.position.y = .07; g.add(body);
    const hb = h - .07;
    body.add(part(roundBox(w, hb, d, .13), M(col, { surface: 'leather' })));
    // Zipper line around the middle, straps, wheels, side handle, a travel sticker.
    const zip = new THREE.Mesh(roundBox(w + .012, .03, d + .012, .02), M(0x3d2a22, { surface: 'glossy' })); zip.position.y = hb * .55; body.add(zip);
    for (const x of [-.32, .32].map(v => v * w)) { const s = new THREE.Mesh(roundBox(.12, hb + .02, d + .02, .03), M(0x6d3b2a, { surface: 'leather' })); s.position.set(x, -.01, 0); body.add(s); const buckle = new THREE.Mesh(roundBox(.13, .08, .03, .01), M(0xd9b35a, { surface: 'glossy', metalness: .7 })); buckle.position.set(x, hb * .35, d / 2 + .02); body.add(buckle); }
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const wl = part(new THREE.CylinderGeometry(.06, .06, .05, 16), M(0x2f2a30)); wl.rotation.z = Math.PI / 2; wl.position.set(x * (w / 2 - .16), .06, z * (d / 2 - .16)); g.add(wl); }
    const handle = part(new THREE.TorusGeometry(.15, .04, 10, 24, Math.PI), M(0x3d2a22, { surface: 'leather' }), { w: .01 }); handle.position.set(w / 2 + .005, hb * .5, 0); handle.rotation.set(0, Math.PI / 2, -Math.PI / 2); body.add(handle);
    const st = canvasTex(128, 128, (c, s) => { c.fillStyle = '#fff6e0'; c.beginPath(); c.arc(64, 64, 58, 0, 7); c.fill(); c.strokeStyle = '#d9483b'; c.lineWidth = 6; c.stroke(); c.fillStyle = '#d9483b'; c.font = '800 30px "Baloo 2"'; c.textAlign = 'center'; c.fillText('MX', 64, 76); });
    body.add(decal(st, .26, .26, V(w * .1, hb * .72, d / 2 + .005), 0));
    contact(g, w, d);
    return { g, h, hit: { box: [w / 2, d / 2] } };
  },
  libros(r) {
    const g = new THREE.Group(); let y = 0;
    const cols = [0x3d8fb5, 0xf2c14e, 0x9a6cc4, 0x4fae6a, 0xe76f51, 0x2f4858];
    const n = 3 + Math.floor(r() * 4);
    let top = [1, 1];
    for (let i = 0; i < n; i++) {
      const w = span(r, 1.2, 1.6), t = span(r, .16, .3), d = span(r, .85, 1.1), col = pick(r, cols);
      const bk = new THREE.Group(); bk.position.y = y; bk.rotation.y = span(r, -.14, .14); g.add(bk);
      bk.add(part(roundBox(w, t, d, .035), M(col, { surface: 'fabric' })));
      const pages = new THREE.Mesh(roundBox(w - .1, t - .07, d + .012, .02), M(0xfbf3df, { surface: 'paper' })); pages.position.set(.06, .035, 0); bk.add(pages);
      // Spine bands (gold foil) on the side the camera sees.
      for (const f of [.25, .75]) { const band = new THREE.Mesh(roundBox(.03, t * .7, d * .6, .01), M(0xd9b35a, { surface: 'glossy', metalness: .6 })); band.position.set(-w / 2 - .004, t * .15, (f - .5) * d * .5); bk.add(band); }
      y += t; top = [w, d];
    }
    const rib = new THREE.Mesh(roundBox(.05, .25, .012, .004), M(0xd9483b, { surface: 'fabric' })); rib.position.set(.2, y - .25, .5); g.add(rib);
    contact(g, 1.5, 1.1);
    return { g, h: y, hit: { box: [top[0] / 2, top[1] / 2] } };
  },
  puff(r) {
    const g = new THREE.Group(), rr = span(r, .62, .92), h = span(r, .5, .8);
    const col = pick(r, [[0xf28fb1, 0xd8698f], [0x8ecae6, 0x5fa3c4], [0xf4d35e, 0xd9b030]]);
    g.add(part(roundCyl(rr, h, Math.min(.22, h * .35)), M(col[0], { surface: 'knit' })));
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const s = new THREE.Mesh(new THREE.CapsuleGeometry(.014, h - .32, 4, 6), M(col[1], { surface: 'knit' })); s.position.set(Math.cos(a) * (rr - .004), h / 2, Math.sin(a) * (rr - .004)); g.add(s); }
    const pipe = new THREE.Mesh(new THREE.TorusGeometry(rr - .1, .035, 10, 48), M(col[1], { surface: 'fabric' })); pipe.rotation.x = Math.PI / 2; pipe.position.y = h - .02; g.add(pipe);
    const btn = part(new THREE.SphereGeometry(.07, 16, 12), M(col[1], { surface: 'fabric' }), { w: .008 }); btn.scale.y = .5; btn.position.y = h; g.add(btn);
    contact(g, rr * 2, rr * 2, true);
    return { g, h, hit: { r: rr - .02 } };
  },
  // Tall stool with a small round seat: the hard one.
  banco(r) {
    const g = new THREE.Group(), rr = span(r, .42, .55), h = span(r, 1.15, 1.45);
    const wood = M(0xc98a4b, { surface: 'leather' });
    const seat = part(roundCyl(rr, .14, .06), M(0xe9b872, { surface: 'leather' })); seat.position.y = h - .14; g.add(seat);
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2 + .5, leg = part(new THREE.CylinderGeometry(.045, .055, h - .12, 10), wood);
      leg.position.set(Math.cos(a) * rr * .62, (h - .12) / 2, Math.sin(a) * rr * .62); leg.rotation.set(Math.sin(a) * -.08, 0, Math.cos(a) * .08); g.add(leg);
      contact(g, .17, .17, true).position.set(Math.cos(a) * rr * .66, .004, Math.sin(a) * rr * .66);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr * .6, .025, 8, 32), wood); ring.rotation.x = Math.PI / 2; ring.position.y = h * .35; g.add(ring);
    return { g, h, hit: { r: rr } };
  },
  // Laundry basket with folded towels on top.
  canasta(r) {
    const g = new THREE.Group(), rr = span(r, .7, .85), h = span(r, .65, .85);
    g.add(part(roundCyl(rr, h - .12, .1, 40, rr * 1.06), M(0xd9b98c, { surface: 'knit' })));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(rr * 1.04, .05, 10, 44), M(0xc9a370, { surface: 'leather' })); rim.rotation.x = Math.PI / 2; rim.position.y = h - .13; g.add(rim);
    let y = h - .16; const cols = [0xffffff, 0x8ecae6, 0xf28fb1];
    for (let i = 0; i < 3; i++) { const tw = part(roundBox(rr * 1.25 - i * .06, .1, rr * .95 - i * .04, .045), M(pick(r, cols), { surface: 'fabric' })); tw.position.y = y; tw.rotation.y = span(r, -.2, .2); g.add(tw); y += .09; }
    contact(g, rr * 2, rr * 2, true);
    // The whole top counts: towels in the middle, the rim around them (lower).
    const ty = y + .01, rimY = h - .08;
    return { g, h: ty, hit: { r: rr * 1.06 }, top: (x, z) => (Math.abs(x) < rr * .62 && Math.abs(z) < rr * .48 ? ty : rimY) };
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
    return { g, h: ry * 1.88, hit: { ell: [rx * .78, rz * .78] }, foot: [rx, rz], top: (x, z) => ry * .94 * (1 + Math.sqrt(Math.max(0, 1 - (x / rx) ** 2 - (z / rz) ** 2))) };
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
    return { g, h: fy(0, 0), hit: { box: [w / 2, d / 2] }, top: (x, z) => (Math.abs(x) < w / 2 - .1 && Math.abs(z) < d / 2 - .1 ? fy(x, z) : h + .02) };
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
    return { g, h: h + .07, hit: { r: top + .08 }, top: (x, z) => { const u = Math.hypot(x, z) / (top - .02); return Math.max(u < 1 ? h - .05 + .12 * Math.sqrt(1 - u * u) : 0, u > .8 ? h + .04 : 0); } };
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
    return { g, h: h + .2, hit: { r: rr + .05 }, top: (x, z) => { const dd = Math.hypot(x, z); return dd > rr - .08 ? h + .05 : h + .03 + (1 - (dd / rr) ** 2) * .17; } };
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
    return { g, h: h, hit: { r: rr * 1.06 }, top: (x, z) => h - .1 + .1 * Math.max(0, 1 - (Math.hypot(x, z) / (rr * 1.07)) ** 2) + .01 };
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
    return { g, h: h + .03, hit: { box: [w / 2, d / 2] }, top: (x, z) => (Math.abs(x) < w / 2 - .1 && Math.abs(z) < d / 2 - .1 ? h + .03 : h) };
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
    return { g, h: (n - 1) * hc + .45, hit: { box: [w / 2, d / 2] }, top: (x, z) => (n - 1) * hc + (Math.abs(x) < w / 2 - .07 && Math.abs(z) < d / 2 - .07 ? .45 : hc) };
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
    return { g, h: capTop, hit: { r: R }, foot: [R * 1.1, R * 1.1], top: (x, z) => { const d = Math.hypot(x, z); if (d < rn + .035) return capTop; if (d >= R) return base + hb; return base + hb + sh * Math.acos(Math.max(-1, Math.min(1, 2 * (d - rn) / (R - rn) - 1))) / Math.PI; } };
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
    });
    g.add(part(new THREE.LatheGeometry(pts, 48), M(0xffffff, { map: tex })));
    for (const sgn of [-1, 1]) { const hd = part(new THREE.TorusGeometry(.1, .032, 8, 16, Math.PI), M(0x9a4422), { w: .01 }); hd.position.set(sgn * rad(.72) * .96, h * .72, 0); hd.rotation.z = -sgn * Math.PI / 2; g.add(hd); }
    const rl = rim * 1.04, lh = span(r, .12, .16), lp = [P2(rl * .9, -.02), P2(rl, 0)];
    for (let i = 1; i <= 10; i++) { const a = i / 10 * Math.PI / 2; lp.push(P2(rl * Math.cos(a), lh * Math.sin(a))); }
    const lid = part(new THREE.LatheGeometry(lp, 44), M(0xbf6234)); lid.position.y = h + .04; g.add(lid);
    const knob = part(new THREE.SphereGeometry(.075, 16, 12), M(0x9a4422), { w: .008 }); knob.scale.y = .7; knob.position.y = h + .04 + lh + .03; g.add(knob);
    contact(g, R * 1.35, R * 1.35, true);
    const ly = h + .04;
    return { g, h: ly + lh, hit: { r: R * .98 }, top: (x, z) => { const d = Math.hypot(x, z); return d < rl ? ly + lh * Math.sqrt(Math.max(0, 1 - (d / rl) ** 2)) : h * .9; } };
  },
  // Microwave: door with a dark window, a green clock and a keypad.
  microondas(r) {
    const g = new THREE.Group(), w = span(r, 1.2, 1.45), h = span(r, .68, .8), d = span(r, .85, .95);
    const col = pick(r, [0xf2f0ea, 0xd5d8dc, 0x45485a]);
    const body = new THREE.Group(); body.position.y = .05; g.add(body); const hb = h - .05, fz = d / 2, pw = w * .27, dw = w - pw - .12, dx = -w / 2 + .06 + dw / 2;
    body.add(part(roundBox(w, hb, d, .06), M(col, { surface: 'enamel' })));
    feet(g, w, d, 0x2f2a30, .12);
    const doorM = part(new THREE.BoxGeometry(dw, hb - .12, .03), M(darker(col, .93), { surface: 'enamel' }), { w: .006 }); doorM.position.set(dx, hb / 2, fz + .012); body.add(doorM);
    const win = new THREE.Mesh(new THREE.BoxGeometry(dw - .26, hb - .3, .02), M(0x2c3350, { surface: 'glossy' })); win.position.set(dx - .05, hb / 2, fz + .03); body.add(win);
    body.add(shine(.06, hb * .45, V(dx - .2, hb / 2 + .02, fz + .042), .35));
    const handle = part(new THREE.BoxGeometry(.05, hb - .32, .06), M(0x9aa0a8, { surface: 'glossy' }), { w: .006 }); handle.position.set(dx + dw / 2 - .07, hb / 2, fz + .05); body.add(handle);
    const px = w / 2 - pw / 2 - .02;
    const clock = canvasTex(192, 64, (c, W, H) => { c.fillStyle = '#1d2230'; c.beginPath(); c.roundRect(0, 0, W, H, 10); c.fill(); c.fillStyle = '#7ef0a6'; c.font = '700 44px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('12:00', W / 2, H / 2 + 2); });
    body.add(decal(clock, pw * .78, pw * .26, V(px, hb - .15, fz + .004)));
    const keys = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) keys.push([roundBox(pw * .2, .05, .025, .01), mat4(px + (j - 1) * pw * .26, hb - .3 - i * .08, fz)]);
    body.add(new THREE.Mesh(merge(keys), M(darker(col, .78))));
    const dial = part(new THREE.CylinderGeometry(.08, .08, .05, 24), M(darker(col, .7), { surface: 'glossy' }), { w: .006 }); dial.rotation.x = Math.PI / 2; dial.position.set(px, .16, fz + .02); body.add(dial);
    contact(g, w, d);
    return { g, h, hit: { box: [w / 2, d / 2] } };
  },
  // Small fridge: tall and narrow, freezer line, chrome handle, magnets and a shopping note.
  frigobar(r) {
    const g = new THREE.Group(), w = span(r, .85, 1.0), d = span(r, .85, .95), h = span(r, 1.3, 1.55);
    const col = pick(r, [0xe25b4f, 0xf3e6c8, 0x8ecae6, 0xf2c14e]);
    const body = new THREE.Group(); body.position.y = .06; g.add(body); const hb = h - .06, fz = d / 2;
    body.add(part(roundBox(w, hb, d, .1), M(col, { surface: 'enamel' })));
    feet(g, w, d, 0x2f2a30, .12);
    const seam = new THREE.Mesh(new THREE.BoxGeometry(w - .12, .018, .01), M(darker(col, .6))); seam.position.set(0, hb * .7, fz + .002); body.add(seam);
    const chrome = M(0xc9cfd2, { surface: 'glossy' });
    for (const [y, l] of [[hb * .8, .2], [hb * .45, .42]]) { const hd = part(roundBox(.06, l, .06, .02), chrome, { w: .006 }); hd.position.set(-w / 2 + .14, y - l / 2, fz + .03); body.add(hd); }
    const badge = new THREE.Mesh(roundBox(.22, .045, .012, .008), chrome); badge.position.set(0, hb * .93, fz + .002); body.add(badge);
    const note = canvasTex(128, 160, (c, W, H) => { c.fillStyle = '#fffbe8'; c.fillRect(0, 0, W, H); c.strokeStyle = '#9fc3e6'; c.lineWidth = 2; for (let y = 46; y < H; y += 26) { c.beginPath(); c.moveTo(8, y); c.lineTo(W - 8, y); c.stroke(); } c.fillStyle = '#2f4858'; c.font = '700 20px "Baloo 2", sans-serif'; ['leche', 'huevos', 'tortillas', 'pan'].forEach((t, i) => c.fillText(t, 14, 40 + i * 26)); });
    body.add(decal(note, .26, .32, V(w * .12, hb * .45, fz + .006), 0, 0));
    const mags = [[0xd9483b, w * .12, hb * .45 + .15], [0x4fae6a, w * .26, hb * .6], [0xf2c14e, -w * .1, hb * .22], [0x3d8fb5, w * .2, hb * .85]];
    for (const [c, x, y] of mags) { const m = part(new THREE.CylinderGeometry(.045, .045, .03, 16), M(c, { surface: 'glossy' }), { w: .005 }); m.rotation.x = Math.PI / 2; m.position.set(x, y, fz + .02); body.add(m); }
    contact(g, w, d);
    return { g, h, hit: { box: [w / 2, d / 2] } };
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
    const glass = new THREE.Mesh(glassGeo, M(0x4d6680, { surface: 'glossy' })); glass.scale.set(sw / 2, sh / 2, .07); glass.position.set(sx, sy, fz + .02);
    // A superellipse would be truer, but a soft bulge inside a square bezel reads as a tube screen.
    body.add(glass);
    body.add(shine(.07, sh * .5, V(sx - sw * .22, sy + sh * .1, fz + .09), .4));
    const px = (sx + sw / 2 + .05 + w / 2 - .06) / 2;
    for (const y of [hb * .72, hb * .52]) { const k = part(new THREE.CylinderGeometry(.075, .085, .06, 20), M(0x2f2a30, { surface: 'glossy' }), { w: .006 }); k.rotation.x = Math.PI / 2; k.position.set(px, y, fz + .03); body.add(k); }
    body.add(new THREE.Mesh(merge([0, 1, 2, 3].map(i => [new THREE.BoxGeometry(.16, .018, .02), mat4(px, hb * .3 - i * .045, fz)])), M(darker(col, .55))));
    // Antenna at the back so the top stays free.
    const ant = merge([[new THREE.SphereGeometry(.09, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat4(0, 0, 0)],
      [new THREE.CylinderGeometry(.012, .012, .62, 6), mat4(-.17, .27, -.08, -.3, 0, .62)], [new THREE.CylinderGeometry(.012, .012, .62, 6), mat4(.17, .27, -.08, -.3, 0, -.62)],
      [new THREE.SphereGeometry(.028, 10, 8), mat4(-.36, .52, -.17)], [new THREE.SphereGeometry(.028, 10, 8), mat4(.36, .52, -.17)]]);
    const a = part(ant, M(0x9aa0a8, { surface: 'glossy' }), { w: .006 }); a.position.set(w * .12, h, -d / 2 + .16); g.add(a);
    contact(g, w, d);
    return { g, h, hit: { box: [w / 2, d / 2 - .05] } };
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
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) contact(g, .16, .16, true).position.set(x * (w / 2 - .04), .004, z * (d / 2 - .04) + .05);
    return { g, h: (n - 1) * step + seatH, hit: { box: [w / 2 - .02, d / 2 - .08] }, foot: [w / 2, d / 2] };
  },
  // Folded blankets, striped like a sarape, some with fringe: wide and soft, the easy one.
  cobijas(r) {
    const g = new THREE.Group(), n = 3 + Math.floor(r() * 3), pal = ['#e24b4b', '#f2a516', '#3d8fb5', '#4fae6a', '#9a6cc4', '#f28fb1', '#2f4858', '#fff4e0'];
    let y = 0, top = [1.4, 1];
    for (let i = 0; i < n; i++) {
      const w = span(r, 1.35, 1.6), d = span(r, .95, 1.1), t = span(r, .13, .18), b = t * .42, base = pick(r, pal);
      const seq = []; for (let k = 0; k < 14; k++) seq.push([pick(r, pal), 3 + r() * 12, r() < .5]);
      const tex = canvasTex(256, 16, (c, W, H) => { c.fillStyle = base; c.fillRect(0, 0, W, H); let x = 6; for (const [col, sw, on] of seq) { if (on) { c.fillStyle = col; c.fillRect(x, 0, sw, H); } x += sw + 6; if (x > W) break; } });
      const bk = new THREE.Group(); bk.position.y = y; bk.rotation.y = span(r, -.09, .09); g.add(bk);
      bk.add(part(roundBox(w, t, d, b), M(hex(base), { surface: 'fabric' })));
      bk.add(skin(tex, w - 2 * b + .02, d - 2 * b + .02, V(0, t + .002, 0), 0, -Math.PI / 2));
      bk.add(skin(tex, w - 2 * b + .02, t - 2 * b + .04, V(0, t / 2, d / 2 + .002)));
      if (r() < .5) bk.add(new THREE.Mesh(merge(Array.from({ length: Math.floor((d - .2) / .055) }, (_, k) => [new THREE.CylinderGeometry(.011, .007, .1, 4), mat4(w / 2 + .012, t * .45 - .05, -d / 2 + .1 + k * .055, 0, 0, .12)])), M(hex(base))));
      y += t - .006; top = [w, d];
    }
    contact(g, 1.5, 1.05);
    return { g, h: y, hit: { box: [top[0] / 2, top[1] / 2] } };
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
    });
    const end = canvasTex(256, 256, (c, W) => { c.fillStyle = a; c.fillRect(0, 0, W, W); c.strokeStyle = darkerHex(a); c.lineWidth = 6; c.beginPath(); for (let t = 0; t < 30; t += .05) { const rr = t * 4.1; c.lineTo(128 + Math.cos(t) * rr, 128 + Math.sin(t) * rr); } c.stroke(); c.fillStyle = darkerHex(a); c.beginPath(); c.arc(128, 128, 10, 0, 7); c.fill(); });
    const body = new THREE.Group(); body.position.y = ry; body.scale.set(1, ry / R, rz / R); g.add(body);
    const roll = part(new THREE.CylinderGeometry(R, R, L, 48), [M(0xffffff, { map: tex }), M(0xffffff, { map: end }), M(0xffffff, { map: end })], { w: .012 });
    roll.userData.ink.material.uniforms.c.value.set(darkerHex(a)).multiplyScalar(.45);
    roll.rotation.z = Math.PI / 2; body.add(roll);
    // Fringe out of both ends, around the outer turn.
    const fr = []; for (const sx of [-1, 1]) for (let i = 0; i < 20; i++) { const t = i / 20 * Math.PI * 2; fr.push([new THREE.CylinderGeometry(.02, .013, .075, 5), mat4(sx * (L / 2 + .032), Math.cos(t) * R * .93, Math.sin(t) * R * .93, 0, 0, Math.PI / 2 + sx * .1)]); }
    body.add(new THREE.Mesh(merge(fr), M(0xf6ecd2)));
    const rope = M(0xd9b98c);
    for (const f of [-.3, .3]) {
      const t = part(new THREE.TorusGeometry(R + .014, .028, 8, 44), rope, { w: .006 }); t.rotation.y = Math.PI / 2; t.position.x = f * L; body.add(t);
      const knot = merge([[new THREE.SphereGeometry(.05, 12, 8), mat4(f * L, R + .02, 0)], [new THREE.CylinderGeometry(.016, .012, .16, 6), mat4(f * L + .03, R - .02, .09, .9, 0, -.3)], [new THREE.CylinderGeometry(.016, .012, .13, 6), mat4(f * L - .03, R - .03, .08, 1.1, 0, .4)]]);
      const k = part(knot, rope, { w: .006 }); body.add(k);
    }
    contact(g, L + .1, rz * 1.3);
    return { g, h: 2 * ry, hit: { box: [L / 2, rz * .9] }, top: (x, z) => ry + ry * Math.sqrt(Math.max(0, 1 - (z / rz) ** 2)) };
  },
  // Plaid market bag, full and closed, handles hanging on the sides (Mau: no groceries on top).
  bolsa(r) {
    const g = new THREE.Group(), w = span(r, 1.0, 1.2), h = span(r, .7, .82), d = span(r, .7, .8);
    const [a, b, c2] = pick(r, [['#e24b4b', '#2f6f9f', '#fff4e0'], ['#3d8fb5', '#e24b4b', '#ffffff'], ['#4fae6a', '#f2a516', '#ffffff']]);
    const tex = canvasTex(128, 128, (c, W) => { c.fillStyle = c2; c.fillRect(0, 0, W, W); c.globalAlpha = .75; c.fillStyle = a; c.fillRect(0, 0, W, W * .42); c.fillRect(0, 0, W * .42, W); c.globalAlpha = 1; c.fillStyle = b; c.fillRect(0, W * .66, W, 7); c.fillRect(W * .66, 0, 7, W); });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3.2, 3.2);
    g.add(part(roundBox(w, h, d, .08), M(0xffffff, { map: tex })));
    const hem = part(roundBox(w + .012, .06, d + .012, .03), M(hex(a)), { w: .006 }); hem.position.y = h - .11; g.add(hem);
    for (const z of [-1, 1]) { const hd = part(new THREE.TorusGeometry(.2, .03, 8, 20, Math.PI), M(hex(a)), { w: .006 }); hd.rotation.z = Math.PI; hd.position.set(0, h - .06, z * (d / 2 + .035)); g.add(hd); }
    contact(g, w, d);
    return { g, h, hit: { box: [w / 2, d / 2] } };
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
    body.add(part(merge(gr), M(0x2a2a32, { surface: 'glossy' }), { w: .006 }));
    if (r() < .6) { const [x, z] = pick(r, spots); const comal = part(new THREE.CylinderGeometry(.23, .21, .025, 32), M(0x34343e, { surface: 'glossy' }), { w: .006 }); comal.position.set(x, hb + .07, z); body.add(comal); }
    const strip = new THREE.Mesh(new THREE.BoxGeometry(w - .1, .13, .02), M(darker(col, .9), { surface: 'enamel' })); strip.position.set(0, hb - .11, fz + .004); body.add(strip);
    for (let i = 0; i < 4; i++) { const k = part(new THREE.CylinderGeometry(.055, .06, .06, 18), M(0x2f2a30, { surface: 'glossy' }), { w: .006 }); k.rotation.x = Math.PI / 2; k.position.set((i - 1.5) * (w - .3) / 3, hb - .11, fz + .03); body.add(k); }
    const dh = hb * .58, door = part(new THREE.BoxGeometry(w - .16, dh, .03), M(darker(col, .96), { surface: 'enamel' }), { w: .006 }); door.position.set(0, .06 + dh / 2, fz + .012); body.add(door);
    const win = new THREE.Mesh(new THREE.BoxGeometry(w * .5, dh * .42, .02), M(0x2c3350, { surface: 'glossy' })); win.position.set(0, .06 + dh * .45, fz + .03); body.add(win);
    body.add(shine(.05, dh * .3, V(-w * .14, .06 + dh * .46, fz + .042), .35));
    const bar = part(new THREE.CylinderGeometry(.025, .025, w * .62, 12), M(0xc9cfd2, { surface: 'glossy' }), { w: .006 }); bar.rotation.z = Math.PI / 2; bar.position.set(0, .06 + dh - .08, fz + .08); body.add(bar);
    contact(g, w, d);
    const ht = h + .06;
    return { g, h: ht, hit: { box: [w / 2, d / 2] } };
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
      if (c.isMesh && !c.children.some(k => k !== c.userData.ink)) {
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
