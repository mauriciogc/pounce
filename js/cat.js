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
};
let C = COATS.naranja;

// Rest pose and every number the controller can push.
export const REST = {
  crouch: 0, ext: 0, pitch: 0, roll: 0, wiggle: 0, stretch: 1, squash: 1, arch: 0,
  gH: 1, footH: 0, hA: 0, hK: 0, splay: 0, paddle: 0, paw: 0,
  earBack: 0, headYaw: 0, headPitch: 0, headTilt: 0,
  arms: 0, elbow: .25, tailA: .5, tailBend: .2, tailWag: .04, tailTwitch: 0, pupil: 1, eyeOpen: 1,
};

const hex = n => '#' + n.toString(16).padStart(6, '0');
function furTex() {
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
    this.t = 0; this.blinkAt = 2; this.mood = 'n'; this.moodT = 0;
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
    const skull = part(new THREE.SphereGeometry(1, 48, 32), furM(headTex() ? { color: 0xffffff, map: headTex() } : {}));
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
      ear.add(part(earGeo(wide, tall), furM()));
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
      const up = part(upGeo, furM()); up.position.y = -L / 2; hip.add(up);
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
      const arm = part(upA, furM()); arm.position.y = -.085; sh.add(arm);
      const elbow = new THREE.Group(); elbow.position.y = -.17; sh.add(elbow);
      const fore = part(loA, furM()); fore.position.y = -.07; elbow.add(fore);
      const hand = part(new THREE.SphereGeometry(.058, 18, 12), furM({ color: C.sock })); hand.scale.set(1, 1.1, .95); hand.position.y = -.15; elbow.add(hand);
      sh.userData = { side: s, elbow }; this.arms.push(sh);
    }
    this.tail = part(tube([V(0, 0, 0), V(0, .1, -.1), V(0, .2, -.15)], .05), furM()); hips.add(this.tail);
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
    const pts = []; let pos = V(0, -.02, -.12), a = p.tailA;
    pts.push(pos.clone());
    for (let i = 0; i < 9; i++) {
      a += p.tailBend * (.6 + i * .12);
      const yaw = Math.sin(t * 2.2 - i * .55) * p.tailWag * i + (i > 5 ? Math.sin(t * 16) * p.tailTwitch * (i - 5) : 0);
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
