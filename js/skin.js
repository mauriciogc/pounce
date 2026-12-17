// Painted skins (17 dic 2026, Mau: «soy de detalles… y que no afecte el rendimiento»): the detail of a piece goes
// into ONE picture laid over its body instead of extra meshes. A piece gets a Sheet (one canvas), each face of a
// soft box gets its own rectangle on it, and the drawing helpers below paint marker writing, scuffs, stains,
// stitches and tape in the piece's own space (metres). One mesh, one material, one texture: fewer draw calls than
// the decals it replaces, and the cel light and the ink outline still work on it.
// The soft box is subdivided so it can bulge and dent (a packed box, a dented corner) without looking faceted.
import * as THREE from 'three';
import { M, part } from './look.js';

/* ---------- geometry ---------- */
// Grid positions along one axis: bevel arc samples at both ends, evenly spread inside.
function axisCuts(half, b, bevelSeg, inner) {
  const out = [];
  for (let i = 0; i <= bevelSeg; i++) out.push(-half + b * (1 - Math.cos(i / bevelSeg * Math.PI / 2)));
  for (let i = 1; i < inner; i++) out.push(-half + b + (2 * (half - b)) * i / inner);
  for (let i = bevelSeg; i >= 0; i--) out.push(half - b * (1 - Math.cos(i / bevelSeg * Math.PI / 2)));
  return out;
}
// A rounded box, origin at the bottom centre like roundBox(), subdivided inside its faces (inner cuts per side) so
// deform() can shape it. Smooth normals all round. userData.face[i] says which face vertex i belongs to
// (0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z) and userData.rest keeps where it sat before any deform, for the UVs.
export function softBox(w, h, d, b = .06, inner = 4, bevelSeg = 3) {
  b = Math.min(b, w / 2 - .001, h / 2 - .001, d / 2 - .001);
  const hx = w / 2, hy = h / 2, hz = d / 2;
  const cx = axisCuts(hx, b, bevelSeg, inner), cy = axisCuts(hy, b, bevelSeg, inner), cz = axisCuts(hz, b, bevelSeg, inner);
  const pos = [], nor = [], face = [], idx = [];
  const ix = hx - b, iy = hy - b, iz = hz - b, p = new THREE.Vector3(), c = new THREE.Vector3();
  const F = [[0, 1, 2, 1], [0, -1, 2, 1], [1, 1, 0, 2], [1, -1, 0, 2], [2, 1, 0, 1], [2, -1, 0, 1]]; // axis, sign, the two axes across it
  const cuts = [cx, cy, cz], halfs = [hx, hy, hz];
  F.forEach(([ax, s, ua, va], fi) => {
    const U = cuts[ua], Vv = cuts[va], start = pos.length / 3;
    for (let j = 0; j < Vv.length; j++) for (let i = 0; i < U.length; i++) {
      const q = [0, 0, 0]; q[ax] = s * halfs[ax]; q[ua] = U[i]; q[va] = Vv[j];
      p.set(q[0], q[1], q[2]); c.set(THREE.MathUtils.clamp(p.x, -ix, ix), THREE.MathUtils.clamp(p.y, -iy, iy), THREE.MathUtils.clamp(p.z, -iz, iz));
      const n = p.clone().sub(c); if (n.lengthSq() < 1e-12) n.set(0, 0, 0).setComponent(ax, s); n.normalize();
      const out = c.clone().addScaledVector(n, b);
      pos.push(out.x, out.y + hy, out.z); nor.push(n.x, n.y, n.z); face.push(fi);
    }
    const nu = U.length;
    for (let j = 0; j < Vv.length - 1; j++) for (let i = 0; i < nu - 1; i++) {
      const a = start + j * nu + i, b1 = a + 1, c1 = a + nu, d1 = c1 + 1;
      idx.push(a, b1, d1, a, d1, c1); // fixWinding() turns each one outward
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  g.setIndex(idx);
  g.userData = { face, rest: Float32Array.from(pos), size: [w, h, d] };
  fixWinding(g);
  return g;
}
// Make every triangle face the way its vertex normals point (cheap and robust against the winding table above).
function fixWinding(g) {
  const P = g.attributes.position, N = g.attributes.normal, I = g.index.array;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let t = 0; t < I.length; t += 3) {
    a.fromBufferAttribute(P, I[t]); b.fromBufferAttribute(P, I[t + 1]); c.fromBufferAttribute(P, I[t + 2]);
    const cr = b.sub(a).cross(c.sub(a)); n.fromBufferAttribute(N, I[t]).add(c.fromBufferAttribute(N, I[t + 1])).add(a.fromBufferAttribute(N, I[t + 2]));
    if (cr.dot(n) < 0) { const k = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = k; }
  }
}
// Move every vertex by f(x, y, z, face) -> [dx, dy, dz] (in the piece's space, y from the floor), then relight it with
// smooth normals that agree across the face seams.
export function deform(g, f) {
  const P = g.attributes.position, F = g.userData.face;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), d = f(x, y, z, F?.[i]); if (d) P.setXYZ(i, x + d[0], y + d[1], z + d[2]); }
  P.needsUpdate = true; smoothSeams(g); return g;
}
export function smoothSeams(g) {
  g.computeVertexNormals();
  const P = g.attributes.position, N = g.attributes.normal, sum = new Map(), key = i => `${Math.round(P.getX(i) * 1e4)},${Math.round(P.getY(i) * 1e4)},${Math.round(P.getZ(i) * 1e4)}`;
  for (let i = 0; i < P.count; i++) { const k = key(i), s = sum.get(k) || [0, 0, 0]; s[0] += N.getX(i); s[1] += N.getY(i); s[2] += N.getZ(i); sum.set(k, s); }
  for (let i = 0; i < P.count; i++) { const s = sum.get(key(i)), l = Math.hypot(s[0], s[1], s[2]) || 1; N.setXYZ(i, s[0] / l, s[1] / l, s[2] / l); }
  N.needsUpdate = true; return g;
}
// Soft bumps: a smooth falloff around a point (radius r), for dents and bulges.
export const bump = (x, y, z, cx, cy, cz, r) => { const q = ((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) / (r * r); return q >= 1 ? 0 : (1 - q) ** 2; };

/* ---------- the sheet ---------- */
// One canvas per piece. rect(w, h, ppm) books a rectangle for a face w by h metres (ppm: pixels per metre); paint
// with sheet.on(rect, ctx => …) where the context is already in metres, origin at the face's top left.
export class Sheet {
  constructor(ppm = 190) { this.ppm = ppm; this.rects = []; this.ops = []; }
  rect(w, h, ppm = this.ppm, fill = '#000') {
    const r = { w, h, ppm, pw: Math.max(4, Math.ceil(w * ppm)), ph: Math.max(4, Math.ceil(h * ppm)), fill };
    this.rects.push(r); return r;
  }
  on(r, draw) { this.ops.push([r, draw]); return this; }
  // Shelf packing, 4 px of the face's own paint around each rectangle so mipmaps don't bleed.
  build() {
    const pad = 4, rs = [...this.rects].sort((a, b) => b.ph - a.ph);
    const area = rs.reduce((s, r) => s + (r.pw + 2 * pad) * (r.ph + 2 * pad), 0);
    let W = Math.max(...rs.map(r => r.pw + 2 * pad), Math.ceil(Math.sqrt(area) * 1.15));
    let x = 0, y = 0, row = 0;
    for (const r of rs) {
      if (x + r.pw + 2 * pad > W) { x = 0; y += row; row = 0; }
      r.x = x + pad; r.y = y + pad; x += r.pw + 2 * pad; row = Math.max(row, r.ph + 2 * pad);
    }
    const H = y + row, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    for (const r of rs) { c.fillStyle = r.fill; c.fillRect(r.x - pad, r.y - pad, r.pw + 2 * pad, r.ph + 2 * pad); }
    for (const [r, draw] of this.ops) {
      c.save(); c.beginPath(); c.rect(r.x - pad, r.y - pad, r.pw + 2 * pad, r.ph + 2 * pad); c.clip();
      c.translate(r.x, r.y); c.scale(r.pw / r.w, r.ph / r.h); draw(c, r.w, r.h); c.restore();
    }
    for (const r of rs) r.uv = [r.x / W, r.y / H, r.pw / W, r.ph / H];
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    this.W = W; this.H = H; this.tex = t; return t;
  }
}
// Lay the box's faces on the sheet: faces = [+x, -x, +y, -y, +z, -z] rectangles (null: the bottom's rect).
// Each face's picture is the face seen from outside; on the sides the top of the picture is the top of the box,
// on the top the far side (-z) is up.
export function boxUV(g, faces) {
  const { face, rest, size: [w, h, d] } = g.userData, UV = g.attributes.uv;
  for (let i = 0; i < face.length; i++) {
    const f = face[i], x = rest[i * 3], y = rest[i * 3 + 1], z = rest[i * 3 + 2], r = faces[f] || faces[3];
    if (!r) continue;
    let u, v; // u right, v down in the face's picture, 0..1
    if (f === 0) { u = (d / 2 - z) / d; v = (h - y) / h; }
    else if (f === 1) { u = (z + d / 2) / d; v = (h - y) / h; }
    else if (f === 2) { u = (x + w / 2) / w; v = (z + d / 2) / d; }
    else if (f === 3) { u = (x + w / 2) / w; v = (d / 2 - z) / d; }
    else if (f === 4) { u = (x + w / 2) / w; v = (h - y) / h; }
    else { u = (w / 2 - x) / w; v = (h - y) / h; }
    u = THREE.MathUtils.clamp(u, 0, 1); v = THREE.MathUtils.clamp(v, 0, 1);
    UV.setXY(i, r.uv[0] + u * r.uv[2], 1 - (r.uv[1] + v * r.uv[3]));
  }
  UV.needsUpdate = true; return g;
}
// The skinned mesh: white cel material carrying the sheet, ink in the tone of the base colour.
export function skinned(geo, tex, base, { w, surface = 'soft' } = {}) {
  const m = part(geo, M(0xffffff, { map: tex, surface }), w ? { w } : {});
  m.userData.ink.material.uniforms.c.value.set(base).multiplyScalar(.3).lerp(new THREE.Color(0x1d1238), .4);
  return m;
}

/* ---------- drawing (context in metres) ---------- */
const rnd = r => (a, b) => a + r() * (b - a);
// Marker writing: Baloo, a little uneven letter by letter, drawn twice a hair apart so it looks like felt tip.
export function marker(c, r, text, x, y, size, { col = '#2b2430', tilt = 0, weight = 700, align = 'center', alpha = .92 } = {}) {
  const R = rnd(r), t = c.getTransform(), k = Math.hypot(t.a, t.b); // text in real pixels: tiny fonts scaled up blur on Safari
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(1 / k, 1 / k); c.globalAlpha = alpha; c.fillStyle = col;
  const S = size * k; c.font = `${weight} ${S}px "Baloo 2", sans-serif`; c.textBaseline = 'middle';
  const ws = [...text].map(ch => c.measureText(ch).width * .92), total = ws.reduce((s, v) => s + v, 0);
  let px = align === 'center' ? -total / 2 : align === 'right' ? -total : 0;
  [...text].forEach((ch, i) => {
    c.save(); c.translate(px + ws[i] / 2, R(-.04, .04) * S); c.rotate(R(-.07, .07)); c.textAlign = 'center';
    c.fillText(ch, 0, 0); c.globalAlpha = alpha * .45; c.fillText(ch, S * .025, S * .02); c.restore();
    px += ws[i];
  });
  c.restore(); return total / k;
}
// Printed text (stamps, labels): even, no wobble, real pixels too.
export function print(c, text, x, y, size, { col = '#2b2430', weight = 800, align = 'center', tilt = 0 } = {}) {
  const t = c.getTransform(), k = Math.hypot(t.a, t.b);
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(1 / k, 1 / k); c.fillStyle = col; c.font = `${weight} ${size * k}px "Baloo 2", sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillText(text, 0, 0); const w = c.measureText(text).width / k; c.restore(); return w;
}
// A hand-drawn line (slightly wobbly), for crossing out, underlines and arrows.
export function scrawl(c, r, pts, width, col = '#2b2430', alpha = .9) {
  const R = rnd(r); c.save(); c.globalAlpha = alpha; c.strokeStyle = col; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; c.quadraticCurveTo((x0 + x1) / 2 + R(-1, 1) * width, (y0 + y1) / 2 + R(-1, 1) * width, x1, y1); }
  c.stroke(); c.restore();
}
// Scuffs: short light scratches and a few darker rubs, more toward the bottom edge.
export function scuffs(c, r, w, h, n = 6, { light = 'rgba(255,245,225,.45)', dark = 'rgba(60,35,20,.16)', low = true } = {}) {
  const R = rnd(r); c.save(); c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = R(.05, .95) * w, y = (low ? 1 - R(0, .45) ** 1.6 : R(.05, .95)) * h, L = R(.03, .12), a = R(-.5, .5);
    c.strokeStyle = i % 3 ? light : dark; c.lineWidth = R(.004, .009);
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); c.stroke();
  }
  c.restore();
}
// A soft smudge (dirt, rub), drawn as a few overlapping faint blobs.
export function smudge(c, r, x, y, s, col = 'rgba(70,40,20,.1)') {
  const R = rnd(r); c.save(); c.fillStyle = col;
  for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(x + R(-.5, .5) * s, y + R(-.3, .3) * s, s * R(.4, .8), s * R(.2, .45), R(0, 3), 0, 7); c.fill(); }
  c.restore();
}
// A mug ring: an uneven brown circle, darker at the rim, open on one side.
export function ring(c, r, x, y, rad, col = 'rgba(120,70,30,') {
  const R = rnd(r); c.save(); c.lineCap = 'round';
  const gap = R(0, 6.28);
  for (let k = 0; k < 2; k++) { c.strokeStyle = col + (k ? '.16)' : '.32)'); c.lineWidth = rad * (k ? .16 : .07); c.beginPath(); c.arc(x, y, rad * (k ? .93 : 1), gap + .5, gap + 6.28 - .3); c.stroke(); }
  c.fillStyle = col + '.07)'; c.beginPath(); c.arc(x, y, rad * .9, 0, 7); c.fill(); c.restore();
}
// Stitches along a path: short dashes.
export function stitches(c, pts, len, gap, width, col) {
  c.save(); c.strokeStyle = col; c.lineWidth = width; c.lineCap = 'round'; c.setLineDash([len, gap]);
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) c.lineTo(p[0], p[1]); c.stroke(); c.restore();
}
// Packing tape strip: base, a lighter streak, torn ends, edges a touch darker.
export function tape(c, r, x0, y0, x1, y1, width, { col = '#f3dfae', end1 = true, end0 = true } = {}) {
  const R = rnd(r), a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0), hw = width / 2;
  c.save(); c.translate(x0, y0); c.rotate(a);
  const zig = (x, dir) => { const n = 7; for (let i = 0; i <= n; i++) c.lineTo(x + (i % 2 ? .012 : 0) * dir + R(-.004, .004), -hw * dir + (2 * hw * dir) * i / n); };
  c.beginPath(); c.moveTo(0, -hw); c.lineTo(L, -hw); if (end1) zig(L, 1); else c.lineTo(L, hw); c.lineTo(0, hw); if (end0) zig(0, -1); c.closePath();
  c.fillStyle = col; c.globalAlpha = .9; c.fill();
  c.globalAlpha = 1; c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(0, -hw * .55, L, hw * .35);
  c.strokeStyle = 'rgba(120,80,30,.22)'; c.lineWidth = .006; c.beginPath(); c.moveTo(0, -hw); c.lineTo(L, -hw); c.moveTo(0, hw); c.lineTo(L, hw); c.stroke();
  c.restore();
}

// A lathe's v runs by profile point, so a round box's wall (one step of 16) gets almost none of the picture. Spread
// v by length along the profile instead: 0 at the bottom centre, 1 at the top centre, the wall in between.
export function latheUV(g) {
  const P = g.attributes.position, UV = g.attributes.uv, segs = Math.round(P.count / g.parameters.points.length) - 1, np = g.parameters.points.length;
  const pts = g.parameters.points, cum = [0];
  for (let j = 1; j < np; j++) cum.push(cum[j - 1] + pts[j].distanceTo(pts[j - 1]));
  const T = cum[np - 1] || 1;
  for (let i = 0; i <= segs; i++) for (let j = 0; j < np; j++) UV.setY(i * np + j, cum[j] / T);
  UV.needsUpdate = true; return g;
}
// Textures many pieces share (by look): made once, never freed.
const _shared = new Map();
export function sharedTex(key, make) {
  if (!_shared.has(key)) { const t = make(); t.userData.shared = true; _shared.set(key, t); }
  return _shared.get(key);
}
