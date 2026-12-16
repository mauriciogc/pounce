// What the cat can wear (Mau, 15 dic 2026, all approved in dev/look-gato.html): coats won with the record and
// accessories won with the centres gathered across all games. One accessory at a time; the scarf always stays.
import * as THREE from 'three';
import { part, M } from './look.js';

export const COLORS = [
  { id: 'lila', name: 'Lila', need: 0, sw: '#9f9fe0' },
  { id: 'atigrado', name: 'Naranja atigrado', need: 300, sw: '#f6a13c' },
  { id: 'gris', name: 'Gris perla', need: 600, sw: '#babdc4' },
  { id: 'menta', name: 'Menta', need: 1000, sw: '#96d8bf' },
  { id: 'rosa', name: 'Rosa algodón', need: 1500, sw: '#f7a7b8' },
  { id: 'cafe', name: 'Atigrado café', need: 2500, sw: '#a67a55' },
  { id: 'esmoquin', name: 'Esmoquin', need: 4000, sw: '#2c2f48' },
  { id: 'noche', name: 'Noche', need: 6000, sw: '#3d4c94' },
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
function bow() {
  const g = new THREE.Group(), cloth = M(0xf27aa6, { surface: 'fabric' });
  for (const s of [-1, 1]) { const w = part(new THREE.ConeGeometry(.06, .11, 4), cloth); w.rotation.z = s * Math.PI / 2; w.position.x = s * .055; w.scale.z = .45; g.add(w); }
  const knot = part(new THREE.SphereGeometry(.03, 14, 10), cloth); knot.scale.z = .7; g.add(knot);
  g.position.set(-.2, .19, .06); g.rotation.set(.2, -.3, .45); return { at: 'head', g };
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
export const ACCS = [
  { id: 'gorrito', name: 'Gorrito tejido', the: 'El gorrito tejido', need: 25, make: beanie },
  { id: 'lentes', name: 'Lentes redondos', the: 'Los lentes redondos', need: 75, make: glasses },
  { id: 'mono', name: 'Moño', the: 'El moño', need: 150, make: bow },
  { id: 'mochila', name: 'Mochilita del mandado', the: 'La mochilita del mandado', need: 300, make: backpack },
  { id: 'corona', name: 'Corona de papel', the: 'La corona de papel', need: 500, make: crown },
];

// Put an accessory on a freshly built cat (null: none). Returns its group (the album draws a locked one as a shadow).
export function wear(cat, id) {
  const a = ACCS.find(x => x.id === id); if (!a) return null;
  const { at, g } = a.make(cat); (at === 'chest' ? cat.chest : cat.head).add(g); return g;
}
