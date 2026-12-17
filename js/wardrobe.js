// What the cat can wear (Mau, 15 dic 2026, all approved in dev/look-gato.html). How each one is won (`by`: record,
// centres or a piece in the album) is mixed since 16 dic 2026, see js/unlock.js.
// One per place (Mau, 16 dic 2026, voted in dev/ropero.html): head, eyes, muzzle, chest and back, all at once;
// the scarf always stays. The bow was taken out (Mau); 12 new ones joined the 4 that stayed.
import * as THREE from 'three';
import { part, M, flat } from './look.js';

export const COLORS = [
  { id: 'lila', name: 'Lila', by: { best: 0 }, sw: '#9f9fe0' },
  { id: 'atigrado', name: 'Naranja atigrado', by: { best: 300 }, sw: '#f6a13c' },
  { id: 'gris', name: 'Gris perla', by: { centres: 100 }, sw: '#babdc4' },
  { id: 'menta', name: 'Menta', by: { piece: 'frigobar' }, sw: '#96d8bf' },
  { id: 'rosa', name: 'Rosa algodón', by: { best: 1500 }, sw: '#f7a7b8' },
  { id: 'cafe', name: 'Atigrado café', by: { centres: 300 }, sw: '#a67a55' },
  { id: 'esmoquin', name: 'Esmoquin', by: { best: 4000 }, sw: '#2c2f48' },
  { id: 'noche', name: 'Noche', by: { piece: 'cobijas' }, sw: '#3d4c94' },
  // Harder, with more than one colour (Mau, 16 dic 2026: «sorpréndeme»).
  { id: 'tigre', name: 'Tigre', by: { best: 5000 }, sw: '#f28c2c' },
  { id: 'vaquita', name: 'Vaquita', by: { centres: 500 }, sw: '#f7f6f2' },
  { id: 'calico', name: 'Calicó', by: { piece: 'sillon' }, sw: '#ef9435' },
  { id: 'puntas', name: 'Puntas chocolate', by: { best: 7500 }, sw: '#f2e4cc' },
  { id: 'carey', name: 'Carey', by: { piece: 'rascador' }, sw: '#2e2426' },
  { id: 'nevado', name: 'Nevado', by: { centres: 1000 }, sw: '#e4e6ee' },
  { id: 'atardecer', name: 'Atardecer', by: { piece: 'hamaca' }, sw: '#e86a9a' },
  { id: 'galaxia', name: 'Galaxia', by: { best: 10000 }, sw: '#262c6a' },
  { id: 'arcoiris', name: 'Arcoíris', by: { centres: 1500 }, sw: '#b08aff' },
  { id: 'dorado', name: 'Dorado', by: { best: 15000 }, sw: '#f2c24a' },
  // Only with the Experto record (17 dic 2026).
  { id: 'brasa', name: 'Brasa', by: { xbest: 200 }, sw: '#2a2226' },
  { id: 'eclipse', name: 'Eclipse', by: { xbest: 600 }, sw: '#15172e' },
];

const V = (x, y, z) => new THREE.Vector3(x, y, z);
function beanie() {
  const g = new THREE.Group(), knit = M(0x4fa3d9, { surface: 'fabric' }), cuff = M(0xf2f2f6, { surface: 'fabric' });
  const cap = part(new THREE.SphereGeometry(.15, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), knit); cap.scale.y = .9; g.add(cap);
  const band = part(new THREE.TorusGeometry(.148, .03, 10, 32), cuff); band.rotation.x = Math.PI / 2; band.position.y = .012; g.add(band);
  for (let i = 0; i < 8; i++) { const r = part(new THREE.BoxGeometry(.008, .1, .02), M(0x3f8ec4, { surface: 'fabric' }), { line: false }); const a = i / 8 * Math.PI * 2; r.position.set(Math.sin(a) * .12, .07, Math.cos(a) * .12); r.rotation.set(Math.cos(a) * -.6, 0, Math.sin(a) * .6); g.add(r); }
  const pom = part(new THREE.IcosahedronGeometry(.055, 2), cuff); pom.position.y = .15; g.add(pom);
  g.position.set(0, .2, -.01); g.rotation.x = -.15; return { at: 'head', g };
}
function glasses(cat) {
  const g = new THREE.Group(), frame = M(0x2a2150, { surface: 'glossy' });
  for (const s of [-1, 1]) {
    const { p, n } = cat.surf(s * .135, -.005);
    const ring = part(new THREE.TorusGeometry(.082, .012, 10, 36), frame, { line: false });
    ring.position.copy(p).addScaledVector(n, .035); ring.quaternion.setFromUnitVectors(V(0, 0, 1), n); g.add(ring);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(.075, 32), new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: .25 }));
    lens.position.copy(ring.position); lens.quaternion.copy(ring.quaternion); g.add(lens);
    const arm = part(new THREE.CylinderGeometry(.008, .008, .2, 8), frame, { line: false });
    arm.position.set(s * .25, p.y + .01, p.z - .07); arm.rotation.x = Math.PI / 2; arm.rotation.z = s * .35; g.add(arm);
  }
  const bridge = part(new THREE.TorusGeometry(.03, .009, 8, 16, Math.PI), frame, { line: false });
  const c = cat.surf(0, -.005); bridge.position.copy(c.p).addScaledVector(c.n, .04).setY(c.p.y + .005); g.add(bridge);
  return { at: 'head', g };
}
function backpack() {
  const g = new THREE.Group(), cloth = M(0xe0a43a, { surface: 'fabric' }), flap = M(0xc9862a, { surface: 'fabric' }), strap = M(0x7a4a2a, { surface: 'leather' });
  g.add(part(new THREE.BoxGeometry(.26, .28, .13, 2, 2, 2), cloth));
  const top = part(new THREE.BoxGeometry(.27, .09, .14), flap); top.position.y = .11; g.add(top);
  const pocket = part(new THREE.BoxGeometry(.17, .1, .04), flap); pocket.position.set(0, -.05, -.08); g.add(pocket);
  const buckle = part(new THREE.BoxGeometry(.03, .03, .01), M(0xffe08a, { surface: 'glossy' }), { line: false }); buckle.position.set(0, .07, -.075); g.add(buckle);
  for (const s of [-1, 1]) { const st = part(new THREE.TorusGeometry(.1, .012, 8, 20, Math.PI * 1.1), strap, { line: false }); st.rotation.y = Math.PI / 2; st.position.set(s * .08, .06, .1); g.add(st); }
  g.position.set(0, .16, -.22); return { at: 'chest', g };
}
function crown() {
  const shape = new THREE.CylinderGeometry(.12, .12, .1, 24, 1, true), pos = shape.attributes.position;
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0) { const a = Math.atan2(pos.getX(i), pos.getZ(i)), k = Math.round(a / (Math.PI * 2) * 24); pos.setY(i, k % 2 ? .02 : .09); }
  shape.computeVertexNormals();
  const g = new THREE.Group();
  g.add(part(shape, M(0xffd24a, { surface: 'soft', side: THREE.DoubleSide })));
  for (let i = 0; i < 3; i++) { const dot = part(new THREE.SphereGeometry(.018, 10, 8), M([0xe8496a, 0x4fa3d9, 0x3aa655][i], { surface: 'glossy' }), { line: false }); const a = (i - 1) * .7; dot.position.set(Math.sin(a) * .122, 0, Math.cos(a) * .122); g.add(dot); }
  g.position.set(0, .26, -.01); g.rotation.x = -.12; return { at: 'head', g };
}
const clamp01 = x => Math.min(1, Math.max(0, x));
const tube = (pts, r, seg = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 8, false);
let weaveTex = null;
function weave() {
  if (weaveTex) return weaveTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#f0c868'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
    const over = (i + j) % 2; x.fillStyle = over ? '#e2ae4a' : '#f6d27a';
    x.fillRect(i * 8 + (over ? 0 : 1), j * 8 + (over ? 1 : 0), over ? 8 : 6, over ? 6 : 8);
  }
  weaveTex = new THREE.CanvasTexture(c); weaveTex.wrapS = weaveTex.wrapT = THREE.RepeatWrapping; weaveTex.colorSpace = THREE.SRGBColorSpace; weaveTex.userData.shared = true; // every straw hat uses it
  return weaveTex;
}
function strawHat() {
  const g = new THREE.Group(), tex = weave();
  const brimTex = tex.clone(); brimTex.repeat.set(4, 4); brimTex.needsUpdate = true;
  const crownTex = tex.clone(); crownTex.repeat.set(6, 1.5); crownTex.needsUpdate = true;
  const brimM = M(0xffffff, { surface: 'fabric', map: brimTex, side: THREE.DoubleSide }), crownM = M(0xffffff, { surface: 'fabric', map: crownTex });
  const edgeM = M(0xd49a3a, { surface: 'fabric' }), cord = M(0xd6453d, { surface: 'fabric' }), ink = M(0x2a2150, { surface: 'soft' });
  // Brim: wide, rolled up on the sides and dipping a little front and back.
  const brimG = new THREE.RingGeometry(.12, .4, 56, 6), p = brimG.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), a = Math.atan2(y, x), out = Math.max(0, r - .17);
    p.setZ(i, out * out * (1.1 + 1.9 * Math.cos(a) ** 2) - out * .25 * Math.sin(a) ** 2); }
  brimG.computeVertexNormals();
  const brim = part(brimG, brimM); brim.rotation.x = -Math.PI / 2; g.add(brim);
  // Rolled edge all round the brim.
  const rim = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2, out = .23; rim.push(V(Math.cos(a) * .4, out * out * (1.1 + 1.9 * Math.cos(a) ** 2) - out * .25 * Math.sin(a) ** 2, -Math.sin(a) * .4)); }
  g.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), 96, .014, 8, true), edgeM, { line: false }));
  // Tall crown, pinched at the top into a peak (the classic palm hat).
  const prof = [[.15, 0], [.148, .06], [.135, .14], [.11, .2], [.07, .235], [.02, .245], [0, .245]].map(([r, y]) => new THREE.Vector2(r, y));
  const crownG = new THREE.LatheGeometry(prof, 40), cp = crownG.attributes.position;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), z = cp.getZ(i), y = cp.getY(i), a = Math.atan2(x, z), k = 1 - .18 * (y / .245) * Math.abs(Math.cos(a)); cp.setX(i, x * k); }
  crownG.computeVertexNormals(); const crown = part(crownG, crownM); crown.scale.y = 1.45; g.add(crown);
  // Red cord band with two tassels hanging on the side.
  const band = part(new THREE.TorusGeometry(.15, .016, 8, 40), cord, { line: false }); band.rotation.x = Math.PI / 2; band.position.y = .03; g.add(band);
  for (const dz of [-.02, .025]) { const t = part(new THREE.CylinderGeometry(.006, .014, .07, 8), cord, { line: false }); t.position.set(.155, -.01, dz); t.rotation.z = .2; g.add(t); }
  // A few loose palm strands at the edge.
  for (let i = 0; i < 9; i++) { const a = i * 2.37 + .4, s = part(new THREE.BoxGeometry(.05, .004, .008), edgeM, { line: false }), out = .25; s.position.set(Math.cos(a) * .43, out * out * (1.1 + 1.9 * Math.cos(a) ** 2) - .01, -Math.sin(a) * .43); s.rotation.y = a; s.rotation.z = -.3; g.add(s); }
  void ink;
  g.position.set(0, .19, -.03); g.rotation.set(-.1, 0, .06); return { at: 'head', g };
}
function cap() {
  const g = new THREE.Group(), cloth = M(0x3aa655, { surface: 'fabric' }), white = M(0xf6f4ef, { surface: 'fabric' });
  const dome = part(new THREE.SphereGeometry(.16, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), cloth); dome.scale.y = .78; g.add(dome);
  const visor = part(new THREE.CylinderGeometry(.15, .15, .014, 28, 1, false, -Math.PI / 2, Math.PI), cloth); visor.scale.z = .9; visor.position.set(0, .005, .08); visor.rotation.x = .12; g.add(visor);
  const btn = part(new THREE.SphereGeometry(.02, 10, 8), white); btn.position.y = .125; g.add(btn);
  const patch = part(new THREE.CircleGeometry(.045, 20), white, { line: false }); patch.position.set(0, .07, .142); patch.rotation.x = -.5; g.add(patch);
  g.position.set(0, .2, -.01); g.rotation.x = -.1; return { at: 'head', g };
}
function chefHat() {
  const g = new THREE.Group(), white = M(0xfbfbf8, { surface: 'fabric' });
  const band = part(new THREE.CylinderGeometry(.13, .14, .08, 28), white); band.position.y = .04; g.add(band);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, s = part(new THREE.SphereGeometry(.085, 16, 12), white, { line: i % 2 === 0 }); s.position.set(Math.sin(a) * .09, .15, Math.cos(a) * .09); g.add(s); }
  const top = part(new THREE.SphereGeometry(.11, 20, 14), white); top.position.y = .2; g.add(top);
  g.position.set(0, .2, -.02); g.rotation.x = -.12; return { at: 'head', g };
}
function partyHat() {
  const g = new THREE.Group(), paper = M(0x8a6ae0, { surface: 'soft' }), spot = M(0xffd24a, { surface: 'soft' });
  g.add(part(new THREE.ConeGeometry(.09, .25, 28), paper));
  for (let i = 0; i < 7; i++) { const h = -.08 + (i % 3) * .07, r = .09 * (.125 - h) / .25, a = i * 2.1, d = part(new THREE.SphereGeometry(.016, 10, 8), spot, { line: false }); d.scale.set(1, 1, .4); d.position.set(Math.sin(a) * r, h, Math.cos(a) * r); d.lookAt(Math.sin(a) * 2, h, Math.cos(a) * 2); g.add(d); }
  const pom = part(new THREE.IcosahedronGeometry(.035, 2), M(0xe8496a, { surface: 'fabric' })); pom.position.y = .135; g.add(pom);
  g.position.set(.05, .37, .06); g.rotation.set(.1, 0, -.22); g.scale.setScalar(1.15); return { at: 'head', g };
}
function heartGlasses(cat) {
  const g = new THREE.Group(), frameM = flat(0xe8496a), lensM = flat(0xff9ec0, { transparent: true, opacity: .55 });
  const heart = k => { const s = new THREE.Shape(); s.moveTo(0, -.07 * k); s.bezierCurveTo(-.05 * k, -.03 * k, -.1 * k, .0, -.09 * k, .04 * k); s.bezierCurveTo(-.08 * k, .08 * k, -.02 * k, .085 * k, 0, .045 * k); s.bezierCurveTo(.02 * k, .085 * k, .08 * k, .08 * k, .09 * k, .04 * k); s.bezierCurveTo(.1 * k, 0, .05 * k, -.03 * k, 0, -.07 * k); return s; };
  for (const s of [-1, 1]) {
    const { p, n } = cat.surf(s * .135, -.005);
    const hold = new THREE.Group(); hold.position.copy(p).addScaledVector(n, .036); hold.quaternion.setFromUnitVectors(V(0, 0, 1), n); g.add(hold);
    const ring = heart(1.25); ring.holes.push(new THREE.Path(heart(1.0).getPoints(30)));
    const fr = new THREE.Mesh(new THREE.ExtrudeGeometry(ring, { depth: .012, bevelEnabled: false }), frameM); fr.position.z = -.006; hold.add(fr);
    const lens = new THREE.Mesh(new THREE.ShapeGeometry(heart(1.0)), lensM); hold.add(lens);
    const arm = part(new THREE.CylinderGeometry(.008, .008, .2, 8), M(0xe8496a, { surface: 'glossy' }), { line: false });
    arm.position.set(s * .25, p.y + .02, p.z - .07); arm.rotation.x = Math.PI / 2; arm.rotation.z = s * .35; g.add(arm);
  }
  const c = cat.surf(0, .02), br = part(new THREE.CylinderGeometry(.009, .009, .06, 8), M(0xe8496a, { surface: 'glossy' }), { line: false });
  br.rotation.z = Math.PI / 2; br.position.copy(c.p).addScaledVector(c.n, .045); g.add(br);
  return { at: 'head', g };
}
function sunglasses(cat) {
  const g = new THREE.Group(), frameM = M(0x1d1a2e, { surface: 'glossy' }), lensM = flat(0x23203a), shine = flat(0xffffff, { transparent: true, opacity: .7 });
  for (const s of [-1, 1]) {
    const { p, n } = cat.surf(s * .135, -.005);
    const hold = new THREE.Group(); hold.position.copy(p).addScaledVector(n, .036); hold.quaternion.setFromUnitVectors(V(0, 0, 1), n); g.add(hold);
    const sh = new THREE.Shape(); sh.moveTo(-.09, .05); sh.lineTo(.09, .05); sh.quadraticCurveTo(.1, -.07, 0, -.07); sh.quadraticCurveTo(-.1, -.07, -.09, .05);
    const lens = new THREE.Mesh(new THREE.ShapeGeometry(sh, 12), lensM); hold.add(lens);
    const bar = part(new THREE.BoxGeometry(.2, .022, .014), frameM, { line: false }); bar.position.y = .05; hold.add(bar);
    const st = new THREE.Mesh(new THREE.PlaneGeometry(.018, .06), shine); st.position.set(-s * .035 + .02, .0, .002); st.rotation.z = -.6; hold.add(st);
    const arm = part(new THREE.CylinderGeometry(.009, .009, .2, 8), frameM, { line: false });
    arm.position.set(s * .25, p.y + .03, p.z - .07); arm.rotation.x = Math.PI / 2; arm.rotation.z = s * .35; g.add(arm);
  }
  return { at: 'head', g };
}
function moustache() {
  const g = new THREE.Group(), m = M(0x3a2a22, { surface: 'soft' });
  for (const s of [-1, 1]) {
    const pts = [V(0, -.105, .297), V(s * .05, -.115, .29), V(s * .1, -.1, .265), V(s * .125, -.065, .24), V(s * .108, -.05, .238)];
    const geo = tube(pts, .024, 20), pos = geo.attributes.position;
    // Thick in the middle, thin at the curl.
    const curve = new THREE.CatmullRomCurve3(pts), tmp = V();
    for (let i = 0; i < pos.count; i++) { const j = Math.floor(i / 9) / 20, c = curve.getPointAt(Math.min(1, j)); tmp.fromBufferAttribute(pos, i).sub(c).multiplyScalar(1 - j * .65).add(c); pos.setXYZ(i, tmp.x, tmp.y, tmp.z); }
    geo.computeVertexNormals(); g.add(part(geo, m));
  }
  return { at: 'head', g };
}
function medal() {
  const g = new THREE.Group(), gold = M(0xffcf4a, { surface: 'glossy' }), ribA = M(0x4fa3d9, { surface: 'fabric' }), ribB = M(0xe8496a, { surface: 'fabric' });
  const disc = part(new THREE.CylinderGeometry(.058, .058, .016, 30), gold); disc.rotation.x = Math.PI / 2; disc.position.set(0, .17, .155); g.add(disc);
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .016 : .036, a = i / 10 * Math.PI * 2; star[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
  const st = part(new THREE.ExtrudeGeometry(star, { depth: .008, bevelEnabled: false }), M(0xf2a516, { surface: 'glossy' }), { line: false }); st.position.set(0, .17, .163); g.add(st);
  for (const s of [-1, 1]) { const r = part(new THREE.BoxGeometry(.035, .13, .008), s < 0 ? ribA : ribB, { line: false }); r.position.set(s * .025, .25, .14); r.rotation.set(-.25, 0, s * .32); g.add(r); }
  g.scale.setScalar(1.5); g.position.set(0, -.12, -.08); return { at: 'chest', g };
}
function apron() {
  const g = new THREE.Group(), cloth = M(0xfbfbf8, { surface: 'fabric', side: THREE.DoubleSide }), red = M(0xe0524a, { surface: 'fabric' });
  const front = part(new THREE.CylinderGeometry(.168, .2, .3, 24, 3, true, -.95, 1.9), cloth); front.scale.z = .95; front.position.y = .13; g.add(front);
  const hem = part(new THREE.TorusGeometry(.2, .009, 6, 24, 1.9), red, { line: false }); hem.rotation.set(Math.PI / 2, 0, Math.PI / 2 - .95); hem.scale.y = .95; hem.position.y = -.02; g.add(hem);
  const pocket = part(new THREE.BoxGeometry(.1, .065, .015), red); pocket.position.set(0, .07, .195); pocket.rotation.x = -.1; g.add(pocket);
  const tie = part(new THREE.TorusGeometry(.17, .01, 6, 30, Math.PI), cloth, { line: false }); tie.rotation.x = Math.PI / 2; tie.rotation.z = Math.PI; tie.position.y = .2; tie.scale.y = .85; g.add(tie);
  for (const s of [-1, 1]) { const w = part(new THREE.ConeGeometry(.03, .07, 4), cloth); w.rotation.z = s * Math.PI / 2; w.position.set(s * .03, .2, -.15); w.scale.z = .4; g.add(w); }
  return { at: 'chest', g };
}
function cape() {
  const g = new THREE.Group(), cloth = M(0xd94a4a, { surface: 'fabric', side: THREE.DoubleSide }), gold = M(0xffcf4a, { surface: 'glossy' });
  const geo = new THREE.CylinderGeometry(.17, .34, .52, 32, 6, true, Math.PI - 1.7, 3.4), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const low = clamp01((.26 - p.getY(i)) / .52), a = Math.atan2(p.getX(i), p.getZ(i)); const k = 1 + Math.sin(a * 6) * .05 * low; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  geo.computeVertexNormals();
  const sheet = part(geo, cloth); sheet.position.y = .08; sheet.scale.z = .9; g.add(sheet);
  const clasp = part(new THREE.SphereGeometry(.025, 12, 10), gold, { line: false }); clasp.position.set(.11, .32, .08); g.add(clasp);
  g.position.z = -.01;
  return { at: 'chest', g, tick: t => { sheet.rotation.x = -.18 - Math.sin(t * 2.1) * .05; } };
}
function wings() {
  const g = new THREE.Group(), white = M(0xfdfcff, { surface: 'soft' }), tip = M(0xd9d6ff, { surface: 'soft' }), W = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * .07, .23, -.14); w.scale.setScalar(2.3); g.add(w); W.push([w, s]);
    for (let i = 0; i < 3; i++) { const f = part(new THREE.SphereGeometry(.05, 14, 10), i === 2 ? tip : white); f.scale.set(1.8 - i * .3, .55, .25); f.position.set(s * (.07 + i * .02), .03 - i * .05, -.02); f.rotation.z = s * (.35 + i * .35); w.add(f); }
  }
  return { at: 'chest', g, tick: t => W.forEach(([w, s]) => { w.rotation.y = s * (.5 + Math.sin(t * 5) * .25); }) };
}
function turtle() {
  const g = new THREE.Group(), shell = M(0x5bb56a, { surface: 'soft' }), plate = M(0x3f8f4f, { surface: 'soft' }), rim = M(0xf0d27a, { surface: 'soft' }), strap = M(0x7a4a2a, { surface: 'leather' });
  const dome = part(new THREE.SphereGeometry(.17, 30, 16, 0, Math.PI * 2, 0, Math.PI / 2), shell); dome.scale.y = .78; g.add(dome);
  const edge = part(new THREE.TorusGeometry(.17, .022, 8, 32), rim); edge.rotation.x = Math.PI / 2; g.add(edge);
  const plates = [[0, 0], ...Array.from({ length: 6 }, (_, i) => [.1, i / 6 * Math.PI * 2])];
  for (const [r, a] of plates) { const d = part(new THREE.CylinderGeometry(.04, .04, .012, 6), plate, { line: false }); const y = .093 * Math.sqrt(Math.max(0, 1 - (r / .17) ** 2)); d.position.set(Math.sin(a) * r, y, Math.cos(a) * r); d.lookAt(d.position.clone().multiply(V(1, 3.3, 1)).multiplyScalar(2)); d.rotateX(Math.PI / 2); g.add(d); }
  const hold = new THREE.Group(); hold.add(g); g.rotation.x = -Math.PI / 2; g.position.z = .02;
  for (const s of [-1, 1]) { const st = part(new THREE.TorusGeometry(.1, .012, 8, 20, Math.PI * 1.1), strap, { line: false }); st.rotation.y = Math.PI / 2; st.position.set(s * .08, .06, .1); hold.add(st); }
  hold.position.set(0, .16, -.13); return { at: 'chest', g: hold };
}
// Experto prizes (17 dic 2026, Mau: «hazlo directo»; ideas in dev/experto.html). Won only with the Experto record.
// Ninja band: red cloth round the forehead, knotted at the back; the two tails flutter, and lift when the cat goes
// up or down (the scarf's spring, cat.scarfS).
function ninjaBand(cat) {
  const g = new THREE.Group(), red = M(0xd9363e, { surface: 'fabric', side: THREE.DoubleSide }), dark = M(0xa3242c, { surface: 'fabric' });
  // Sits just outside the head's ellipsoid: narrower at the top edge, wider at the bottom one.
  const band = part(new THREE.CylinderGeometry(1, 1.25, .075, 56, 1, true), red); band.scale.set(.252, 1, .23); g.add(band);
  for (const [y, k] of [[.036, 1.005], [-.036, 1.255]]) { const e = part(new THREE.TorusGeometry(1, .03, 6, 56), dark, { line: false }); e.rotation.x = Math.PI / 2; e.scale.set(.252 * k, .23 * k, .3); e.position.y = y; g.add(e); }
  const knot = part(new THREE.SphereGeometry(.042, 14, 10), red); knot.scale.set(1.2, .9, .7); knot.position.set(0, 0, -.225); g.add(knot);
  const tails = [];
  for (const s of [-1, 1]) {
    let at = new THREE.Group(); at.position.set(s * .02, -.01, -.24); at.rotation.set(-.85 - (s > 0 ? .3 : 0), s * .3, 0); g.add(at);
    const segs = [];
    for (let i = 0; i < 4; i++) {
      const w = .052 - i * .007, seg = part(new THREE.BoxGeometry(w, .009, .07), i === 3 ? dark : red); seg.position.z = -.035; at.add(seg); segs.push(at);
      const next = new THREE.Group(); next.position.z = -.07; at.add(next); at = next;
    }
    tails.push([segs, s]);
  }
  g.position.set(0, .14, -.005); g.rotation.x = .12;
  return { at: 'head', g, tick: t => tails.forEach(([segs, s]) => segs.forEach((sg, i) => {
    if (i === 0) return; // the first piece hangs from the knot as it is set
    const lift = Math.max(-1, Math.min(1, cat.scarfS || 0));
    sg.rotation.x = .22 + lift * .22 + Math.sin(t * 6.5 - i * .9 + s) * .14;
    sg.rotation.y = Math.sin(t * 4.3 - i * .8 + s * 1.7) * .22;
  })) };
}
// Pilot's goggles: brown leather, amber glass. Up on the forehead while the cat is still; they come down over the
// eyes when it charges a jump (its pupils widen: cat.p.pupil) and stay down through the jump.
function goggles(cat) {
  const g = new THREE.Group(), leather = M(0x7a4a2a, { surface: 'leather' }), cupM = M(0x5e3820, { surface: 'leather' }), brass = M(0xd9a440, { surface: 'glossy' });
  const glass = flat(0xf2b230, { transparent: true, opacity: .62 }), shine = flat(0xffffff, { transparent: true, opacity: .75 });
  const ring = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2; ring.push(V(Math.sin(a) * .338, -.01, Math.cos(a) * .27)); }
  g.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring, true), 64, .018, 6, true), leather, { line: false }));
  for (const s of [-1, 1]) {
    const { p, n } = cat.surf(s * .135, -.005);
    const hold = new THREE.Group(); hold.position.copy(p).addScaledVector(n, .02); hold.quaternion.setFromUnitVectors(V(0, 0, 1), n); g.add(hold);
    const cup = part(new THREE.CylinderGeometry(.088, .096, .06, 28), cupM); cup.rotation.x = Math.PI / 2; cup.position.z = .025; hold.add(cup);
    const rim = part(new THREE.TorusGeometry(.082, .014, 8, 32), brass, { line: false }); rim.position.z = .056; hold.add(rim);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(.074, 28), glass); lens.position.z = .058; hold.add(lens);
    const st = new THREE.Mesh(new THREE.PlaneGeometry(.016, .07), shine); st.position.set(.025, .01, .06); st.rotation.z = -.6; hold.add(st);
  }
  const c = cat.surf(0, .01), br = part(new THREE.CylinderGeometry(.014, .014, .07, 8), cupM, { line: false });
  br.rotation.z = Math.PI / 2; br.position.copy(c.p).addScaledVector(c.n, .05); g.add(br);
  const UP = -.6; let down = 0, hold = 0, last = 0; g.rotation.x = UP;
  return { at: 'head', g, tick: t => {
    const dt = last ? Math.min(.1, Math.max(0, t - last)) : 0; last = t;
    if ((cat.p?.pupil || 1) > 1.05) hold = 1.2; else hold -= dt;
    const want = hold > 0 ? 1 : 0;
    down += (want - down) * (1 - Math.exp(-dt * (want ? 16 : 3.5)));
    g.rotation.x = UP * (1 - down);
  } };
}
export const SLOTS = [
  { id: 'cabeza', name: 'Cabeza' }, { id: 'ojos', name: 'Ojos' }, { id: 'hocico', name: 'Hocico' },
  { id: 'pecho', name: 'Pecho' }, { id: 'espalda', name: 'Espalda' },
];
// In the order they are won (centres across all games). `the` is the name with its article, for the end card.
export const ACCS = [
  { id: 'gorrito', slot: 'cabeza', name: 'Gorrito tejido', the: 'El gorrito tejido', by: { centres: 25 }, about: 'Tejido, con pompón.', make: beanie },
  { id: 'palma', slot: 'cabeza', name: 'Sombrero de palma', the: 'El sombrero de palma', by: { centres: 50 }, about: 'De palma tejida, con cordón rojo.', make: strawHat },
  { id: 'corazon', slot: 'ojos', name: 'Lentes de corazón', the: 'Los lentes de corazón', by: { centres: 80 }, about: 'Rosas: se te ven los ojos.', make: heartGlasses },
  { id: 'lentes', slot: 'ojos', name: 'Lentes redondos', the: 'Los lentes redondos', by: { centres: 120 }, about: 'Redondos, de armazón de tinta.', make: glasses },
  { id: 'gorra', slot: 'cabeza', name: 'Gorra', the: 'La gorra', by: { best: 800 }, about: 'Verde, con visera y botón.', make: cap },
  { id: 'bigote', slot: 'hocico', name: 'Bigote', the: 'El bigote', by: { centres: 200 }, about: 'Con las puntas enroscadas.', make: moustache },
  { id: 'delantal', slot: 'pecho', name: 'Delantal', the: 'El delantal', by: { piece: 'estufa' }, about: 'Con bolsillo rojo y moño atrás.', make: apron },
  { id: 'chef', slot: 'cabeza', name: 'Gorro de chef', the: 'El gorro de chef', by: { piece: 'libro' }, about: 'Inflado como pan.', make: chefHat },
  { id: 'oscuros', slot: 'ojos', name: 'Lentes oscuros', the: 'Los lentes oscuros', by: { best: 1500 }, about: 'Misterioso.', make: sunglasses },
  { id: 'mochila', slot: 'espalda', name: 'Mochilita del mandado', the: 'La mochilita del mandado', by: { piece: 'bolsa' }, about: 'En la espalda, para el mandado.', make: backpack },
  { id: 'fiesta', slot: 'cabeza', name: 'Gorrito de fiesta', the: 'El gorrito de fiesta', by: { piece: 'gelatina' }, about: 'Morado de puntos, chueco.', make: partyHat },
  { id: 'tortuga', slot: 'espalda', name: 'Mochila de tortuga', the: 'La mochila de tortuga', by: { centres: 350 }, about: 'Caparazón verde con placas.', make: turtle },
  { id: 'corona', slot: 'cabeza', name: 'Corona de papel', the: 'La corona de papel', by: { best: 4000 }, about: 'De papel dorado.', make: crown },
  { id: 'medalla', slot: 'pecho', name: 'Medalla de oro', the: 'La medalla de oro', by: { best: 2500 }, about: 'Para los que llegan lejos.', make: medal },
  { id: 'capa', slot: 'espalda', name: 'Capa', the: 'La capa', by: { piece: 'silla' }, about: 'Roja, con broche dorado.', make: cape },
  { id: 'ninja', slot: 'cabeza', name: 'Banda ninja', the: 'La banda ninja', by: { xbest: 100 }, about: 'Roja; las colitas ondean al saltar.', make: ninjaBand },
  { id: 'piloto', slot: 'ojos', name: 'Visor de piloto', the: 'El visor de piloto', by: { xbest: 300 }, about: 'Sube a la frente; baja al cargar el salto.', make: goggles },
  { id: 'alas', slot: 'espalda', name: 'Alitas', the: 'Las alitas', by: { piece: 'globo' }, about: 'Aletean despacio.', make: wings },
];
export const accById = id => ACCS.find(a => a.id === id);

// What is worn: { slot: id }. Takes the old single id too (before one per place) and drops what no longer exists.
export function outfit(v) {
  const o = {};
  if (typeof v === 'string') v = [v];
  for (const id of Array.isArray(v) ? v : Object.values(v || {})) { const a = accById(id); if (a) o[a.slot] = a.id; }
  return o;
}
const order = o => SLOTS.map(s => o[s.id]).filter(Boolean);
export const outfitIds = v => order(outfit(v));

// Put accessories on a freshly built cat: an id, a list of ids or an outfit ({ slot: id }); null: none.
// Returns the group of the last one (the album draws a locked one as a shadow). Ones that move (the cape, the
// wings) tick on their own while they are drawn.
export function wear(cat, v) {
  let last = null;
  for (const id of outfitIds(v)) {
    const r = accById(id).make(cat); (r.at === 'chest' ? cat.chest : cat.head).add(r.g); last = r.g;
    if (r.tick) { let mesh = null; r.g.traverse(m => { if (!mesh && m.isMesh) mesh = m; }); if (mesh) mesh.onBeforeRender = () => r.tick(performance.now() / 1000); }
  }
  return last;
}
