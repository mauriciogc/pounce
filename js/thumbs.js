// Little pictures for the album and «Tu gato», drawn with the game's own models and cel light (no image files).
// One small offscreen renderer; pictures are made one per frame and kept for the session.
// Not won yet (impeccable critique, 15 dic 2026: «a wall of identical lumps»): pieces and poses become an ink
// drawing of their own edges (outline plus the folds between faces, so a box reads as a box); a locked accessory
// is drawn as a shadow on the cat in full colour, so you can see what you'd earn.
import * as THREE from 'three';
import { look, calmBrush, free } from './look.js';
import { Cat, REST } from './cat.js';
import { PROPS, seeded } from './props.js';
import { LIVE } from './vivas.js';
import { POSES } from './cover.js';
import { wear, accById } from './wardrobe.js';

const SIZE = 256;
let R = null, scene, cam, sun, c2 = null;
const cache = new Map(), queue = [];
let busy = false;
const shadowM = new THREE.MeshBasicMaterial({ color: 0xb9b3d6 }), normalM = new THREE.MeshNormalMaterial();
shadowM.userData.shared = true;
const stubEnv = new Proxy({}, { get: () => () => {} }); // living pieces only use it once they move

function setup() {
  R = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1); R.setSize(SIZE, SIZE, false); R.setClearColor(0x000000, 0);
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xb9aef5, 0x8f82cf, 1.2));
  sun = new THREE.DirectionalLight(0xfff7ec, 2.7); sun.position.set(3, 8, 6); scene.add(sun);
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 100);
}
// Frame what's in the scene from the game's three-quarter view (or the front, for the cat's head).
// at/r frame a point by hand (the cat's box counts hidden parts like the dizzy eyes). Pieces fit their whole
// bounding sphere, so no corner is ever cut off.
function frame(obj, { dir = [1, .9, 1], pad = 1.12, at = null, r: fixed = 0, sphere = false } = {}) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj), c = at || box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
  const r = fixed || (sphere ? s.length() * .5 * 1.02 : Math.max(s.x, s.y, s.z) * .5 * pad) + .02;
  const d = new THREE.Vector3(...dir).normalize();
  cam.position.copy(c).addScaledVector(d, 20); cam.lookAt(c);
  cam.left = -r; cam.right = r; cam.top = r; cam.bottom = -r; cam.updateProjectionMatrix();
}
function shoot(obj, opts, ink) {
  if (!R) setup();
  scene.add(obj); frame(obj, opts);
  scene.overrideMaterial = ink ? normalM : null;
  calmBrush(() => R.render(scene, cam));
  scene.overrideMaterial = null; scene.remove(obj);
  const url = ink ? edges() : R.domElement.toDataURL('image/png');
  free(obj); // the picture is kept, the model it was taken from goes (each one stayed on the GPU before)
  return url;
}
// The ink drawing: where the shape ends, or where the surface turns (normals jump), draw a line.
function edges() {
  if (!c2) { c2 = document.createElement('canvas'); c2.width = c2.height = SIZE; }
  const x = c2.getContext('2d', { willReadFrequently: true });
  x.clearRect(0, 0, SIZE, SIZE); x.drawImage(R.domElement, 0, 0);
  const d = x.getImageData(0, 0, SIZE, SIZE).data, out = x.createImageData(SIZE, SIZE), o = out.data, S = SIZE;
  for (let y = 2; y < S - 2; y++) for (let X = 2; X < S - 2; X++) {
    const i = (y * S + X) * 4, inA = d[i + 3] > 128;
    let edge = false;
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1], [2, 0], [0, 2]]) {
      const j = ((y + dy) * S + X + dx) * 4, inB = d[j + 3] > 128;
      if (inA !== inB) { edge = inA; if (edge) break; continue; }
      if (inA && Math.abs(d[i] - d[j]) + Math.abs(d[i + 1] - d[j + 1]) + Math.abs(d[i + 2] - d[j + 2]) > 80) { edge = true; break; }
    }
    if (edge) { o[i] = 0x8a; o[i + 1] = 0x82; o[i + 2] = 0xbd; o[i + 3] = 255; }
  }
  x.putImageData(out, 0, 0);
  return c2.toDataURL('image/png');
}
function posedCat(coat, acc, T, steps = 40) {
  const was = look.fur; look.fur = coat; const c = new Cat(); look.fur = was; const g = wear(c, acc);
  for (let i = 0; i < steps; i++) c.update(1 / 60, T);
  return { c, g };
}
const makers = {
  piece: ({ kind }) => { const p = LIVE[kind] ? LIVE[kind](stubEnv) : PROPS[kind](seeded(7)); p.tick?.(0); return { obj: p.g, opts: { sphere: true } }; },
  // The cat's head and shoulders, three-quarters (never head-on). A locked accessory is a shadow on it.
  head: ({ coat, acc, lockAcc }) => {
    const { c, g } = posedCat(coat, acc, { ...REST, arms: .04, elbow: .12, headYaw: .2, headPitch: -.05 });
    if (lockAcc && g) g.traverse(m => { if (m.isMesh) m.material = shadowM; });
    c.root.rotation.y = .75; c.root.updateMatrixWorld(true);
    // Framed by where it goes (one per place, 16 dic 2026): hats a little higher, the chest from the front, the back
    // from behind; the cape and the wings need more room.
    const slot = typeof acc === 'string' ? accById(acc)?.slot : null, back = slot === 'espalda', chest = slot === 'pecho';
    const lift = back ? .32 : chest ? .2 : slot === 'cabeza' ? (acc === 'palma' || acc === 'chef' || acc === 'fiesta' ? .22 : .18) : .1;
    const at = (back || chest ? c.chest : c.head).getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, lift, 0));
    const r = back ? (acc === 'capa' || acc === 'alas' ? .74 : .68) : chest ? .66 : slot === 'cabeza' && acc !== 'gorrito' ? .66 : .58;
    return { obj: c.root, opts: { dir: back ? [-1, .35, -.7] : chest ? [.45, .1, 1] : [.35, .25, 1], at, r } };
  },
  // A pose on its piece; the camera sits at 45 degrees, the cat faces the front, so it shows three-quarters.
  pose: ({ id, coat, acc }) => {
    const P = POSES[id], g = new THREE.Group(), pc = LIVE[P.piece] ? LIVE[P.piece](stubEnv) : PROPS[P.piece](seeded(7)); g.add(pc.g); pc.tick?.(0);
    const top = new THREE.Box3().setFromObject(pc.g).max.y - (P.piece === 'almohada' ? .12 : 0);
    const ctx = { cat: null, yaw: 0, camH: new THREE.Vector3(1, 0, 1).normalize(), add: m => g.add(m), remove: m => g.remove(m) };
    const { c } = posedCat(coat, acc, REST, 1); ctx.cat = c; c.root.position.y = top; c.root.rotation.y = -.15; g.add(c.root);
    P.start?.(ctx);
    for (let i = 0; i < 50; i++) { const t = 1.2 + i / 60; P.tick?.(t, ctx, 1 / 60); c.update(1 / 60, P.pose(t, ctx)); }
    c.root.rotation.y = -.15 + (ctx.turn || 0);
    return { obj: g, opts: { pad: 1.12 } };
  },
};
// A picture for the spec; calls back with a data URL (at once if it was made before). ink: the edge drawing.
export function thumb(spec, ink, cb) {
  const key = JSON.stringify(spec) + (ink ? '#' : '');
  if (cache.has(key)) return cb(cache.get(key));
  queue.push({ spec, ink, key, cb }); pump();
}
function pump() {
  if (busy || !queue.length) return; busy = true;
  requestAnimationFrame(() => {
    if (!queue.length) { busy = false; return; } // the screen closed meanwhile
    const { spec, ink, key, cb } = queue.shift();
    let url = cache.get(key);
    if (!url) { const { obj, opts } = makers[spec.type](spec); url = shoot(obj, opts, ink); cache.set(key, url); }
    cb(url); busy = false; pump();
  });
}
// Drop pictures not needed any more (a screen closed).
export const clearQueue = () => { queue.length = 0; };
