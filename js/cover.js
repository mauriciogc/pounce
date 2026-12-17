// Cat poses for the cover (the game opens on one) and for a long wait in play (3 to 4 minutes without a touch,
// the cat does one of them). Won with the record (Mau, 15 dic 2026); one at random of those won.
// Each pose: pose(t, ctx) returns the cat's numbers (from REST); start/tick/stop handle extras like the butterfly.
// ctx: { cat, yaw (where the cat faces), camH (unit vector, flat, toward the camera), add(mesh), remove(mesh),
// leaving (the butterfly flies off) }.
import * as THREE from 'three';
import { REST } from './cat.js';
import { part, M, flat } from './look.js';
import { got } from './unlock.js';

const clamp01 = x => Math.min(1, Math.max(0, x));
const smooth = u => { u = clamp01(u); return u * u * (3 - 2 * u); };
const lerp = (a, b, t) => a + (b - a) * t;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const seat = { gH: 0, crouch: 1.6, hA: -1.6, hK: .4, pitch: -.3, arms: .2, elbow: .4, tailA: 1.1 };
const idle = t => ({ ...REST, arms: .04, elbow: .12, headYaw: Math.sin(t * .45) * .22, headTilt: Math.sin(t * .8) * .06, headPitch: -.06 });

// A small lilac butterfly: two wings that flap.
function butterfly() {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xb9a6ff, side: THREE.DoubleSide }), e = new THREE.MeshBasicMaterial({ color: 0x2a2150, side: THREE.DoubleSide });
  const wing = s => { const w = new THREE.Group(), a = new THREE.Mesh(new THREE.CircleGeometry(.09, 12), m), b = new THREE.Mesh(new THREE.CircleGeometry(.1, 12), e); a.position.set(s * .09, 0, 0); b.position.set(s * .09, 0, -.002); b.scale.setScalar(1.08); w.add(b, a); w.rotation.x = -Math.PI / 2; return w; };
  const L = wing(-1), R = wing(1); g.add(L, R); g.userData.flap = t => { L.rotation.y = -Math.sin(t * 22) * .9; R.rotation.y = Math.sin(t * 22) * .9; };
  return g;
}

export const POSES = {
  // Sitting, legs out in front, tail hanging and swaying, a slow glance ahead (never at the camera).
  caja: { name: 'Sentado en la caja', by: { best: 0 }, piece: 'caja',
    pose: t => ({ ...REST, ...seat, tailBend: .25, tailWag: .3, headYaw: Math.sin(t * .4) * .3, headTilt: Math.sin(t * .7) * .07 }) },
  // Dozing sitting up: head drooping and nodding, eyes shut, slow breathing; little z's float up (zz: true).
  siesta: { name: 'La siesta', by: { best: 0 }, piece: 'almohada', zz: true,
    pose: t => ({ ...REST, ...seat, tailWag: .05, headPitch: .5 + Math.sin(t * 1.3) * .08, headTilt: .35, eyeOpen: .04, earBack: .2, squash: 1 + Math.sin(t * 1.6) * .02 }) },
  // Rises on tiptoe, arms up, eyes shut; holds it; lets go.
  estira: { name: 'Estirándose', by: { best: 450 }, piece: 'caja',
    pose: t => {
      const c = t % 3.4, u = c < 1.1 ? smooth(c / 1.1) : c < 2.2 ? 1 : 1 - smooth((c - 2.2) / 1);
      const r = idle(t), s = { ext: .9, stretch: 1.15, arms: -2.7, elbow: .1, splay: .55, headPitch: -.35, eyeOpen: .15, tailA: 1.3, tailBend: .05, earBack: .4 }, o = { ...r };
      for (const k in s) o[k] = lerp(r[k] ?? REST[k], s[k], u);
      return o;
    } },
  // Sitting, the head follows a butterfly that circles on the far side (so the cat never looks at the camera).
  mariposa: { name: 'La mariposa', by: { best: 1200 }, piece: 'caja',
    start(ctx) { ctx.bf = butterfly(); ctx.add(ctx.bf); ctx.bfT = 0; },
    tick(t, ctx, dt) {
      const bf = ctx.bf; if (!bf) return;
      ctx.bfT += dt; bf.userData.flap(ctx.bfT);
      // Circles on the far side of the cat from the camera, a little ahead of it.
      const f = V(Math.sin(ctx.yaw), 0, Math.cos(ctx.yaw)), P = ctx.cat.root.position;
      if (ctx.leaving) { ctx.away = (ctx.away || 0) + dt; bf.position.addScaledVector(V(.8, 2.4, -.8), dt * 1.4); if (ctx.away > 1.6) { ctx.remove(bf); ctx.bf = null; } return; }
      const a = t * .9;
      bf.position.copy(P).addScaledVector(f, .25 + Math.sin(a) * .5).addScaledVector(ctx.camH, -.5 - Math.cos(a) * .3).setY(P.y + 1.0 + Math.sin(a * 2.3) * .15);
      bf.rotation.y = -a;
    },
    stop(ctx) { if (ctx.bf) ctx.remove(ctx.bf); ctx.bf = null; },
    pose(t, ctx) {
      const r = { ...REST, ...seat, pupil: 1.3, tailWag: .2 }, bf = ctx.bf; if (!bf || ctx.leaving) return r;
      const P = ctx.cat.root.position, d = bf.position.clone().sub(V(P.x, P.y + .95, P.z));
      const near = d.length() < .75;
      return { ...r, headYaw: Math.max(-1.1, Math.min(1.1, wrap(Math.atan2(d.x, d.z) - ctx.yaw))), headPitch: Math.max(-.45, -Math.atan2(d.y, Math.hypot(d.x, d.z)) * .5), earBack: near ? .5 + Math.sin(t * 30) * .3 : 0 };
    } },
  // Standing with its back to the camera, it sways side to side looking over its shoulder at its tail (a profile,
  // never the face: the look stays 65 degrees or more from the camera), and now and then swats at it.
  // The body turns through ctx.turn (on top of the cat's yaw), which the game eases in and out.
  cola: { name: 'Su cola', by: { best: 2000 }, piece: 'caja',
    pose(t, ctx) {
      const away = Math.atan2(-ctx.camH.x, -ctx.camH.z);
      ctx.turn = ctx.leaving ? 0 : wrap(away + .5 + Math.sin(t * 2.2) * .55 - ctx.yaw);
      const c = t % 3, swat = c < 2.2 ? 0 : Math.sin((c - 2.2) / .8 * Math.PI);
      return { ...REST, crouch: .25, headYaw: .95, headPitch: .3, tailA: -.15, tailBend: .06, tailWag: .16, tailTwitch: .3, arms: .2 - swat * 1.6, elbow: .3, splay: .3 * swat, pupil: 1.5, earBack: .2 };
    } },
};
function V(x, y, z) { return new THREE.Vector3(x, y, z); }

// Nine more (Mau, 16 dic 2026, voted in dev/ropero.html). Props sit on the piece next to the cat, in the cat's own
// frame (forward is +z); stop() takes away what a pose brought (the game calls it when the cat gets up).
const at = (ctx, x, y, z) => { const c = Math.cos(ctx.yaw), s = Math.sin(ctx.yaw); return V(x * c + z * s, y, -x * s + z * c).add(ctx.cat.root.position); };
function yarnBall() {
  const g = new THREE.Group(), m = M(0xe8496a, { surface: 'fabric' }), d = M(0xc23a58, { surface: 'fabric' });
  g.add(part(new THREE.SphereGeometry(.085, 20, 14), m));
  for (let i = 0; i < 5; i++) { const r = part(new THREE.TorusGeometry(.086, .006, 6, 30), d, { line: false }); r.rotation.set(i * .7, i * 1.3, 0); g.add(r); }
  return g;
}
function lightDot() {
  const g = new THREE.Group();
  const a = new THREE.Mesh(new THREE.CircleGeometry(.07, 28), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: .45, depthWrite: false }));
  const b = new THREE.Mesh(new THREE.CircleGeometry(.035, 24), new THREE.MeshBasicMaterial({ color: 0xfff6d0, depthWrite: false }));
  a.rotation.x = b.rotation.x = -Math.PI / 2; b.position.y = .001; g.add(a, b); return g;
}
function yawnMouth(cat) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CircleGeometry(.05, 24), flat(0x7a2f3a)));
  const tongue = new THREE.Mesh(new THREE.CircleGeometry(.028, 18), flat(0xf08a9a)); tongue.position.set(0, -.022, .002); tongue.scale.y = .6; g.add(tongue);
  const { p, n } = cat.surf(0, -.155); g.position.copy(p).addScaledVector(n, .06); g.position.z = .27; g.rotation.x = .25; g.scale.set(1, .1, 1);
  cat.head.add(g); return g;
}
const tube = (pts, r, seg) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 6, false);
Object.assign(POSES, {
  lavar: { name: 'Lavándose la cara', by: { best: 150 }, piece: 'caja',
    pose: t => { const w = Math.sin(t * 4.2), c = t % 6, rest = c > 4.6 ? Math.sin((c - 4.6) / 1.4 * Math.PI) : 0, k = 1 - rest;
      return { ...REST, ...seat, paw: (1.2 + w * .12) * k, elbow: 1.4 - w * .2, arms: .2, headYaw: .3 * k, headPitch: -.02 + w * .08, headTilt: (.5 + w * .12) * k, eyeOpen: .05 + rest * .4, earBack: (.5 + w * .2) * k, tailWag: .1, tailBend: .25 }; } },
  pan: { name: 'El pan', by: { piece: 'canasta' }, piece: 'caja',
    pose: t => ({ ...REST, gH: 0, crouch: 1.35, hA: -1.5, hK: 2.6, pitch: .12, arch: .1, arms: .9, elbow: 2.4, splay: -.1, squash: .74 + Math.sin(t * 1.3) * .012, headPitch: -.1 + Math.sin(t * .5) * .03, headTilt: .08 + Math.sin(t * .35) * .04, headYaw: .25, eyeOpen: .32, earBack: .15, tailA: -.5, tailBend: .12, tailWag: .5 }) },
  bostezo: { name: 'El bostezo', by: { centres: 100 }, piece: 'caja',
    start(ctx) { ctx.mouth = yawnMouth(ctx.cat); },
    stop(ctx) { ctx.mouth?.parent?.remove(ctx.mouth); ctx.mouth = null; },
    pose(t, ctx) { const c = t % 5.5, u = c < 1 ? 0 : c < 1.8 ? smooth((c - 1) / .8) : c < 3 ? 1 : 1 - smooth((c - 3) / .7);
      if (ctx.mouth) ctx.mouth.scale.set(1 - u * .1, .1 + u * 1.3, 1);
      return { ...REST, ...seat, headPitch: -.06 - u * .5, headYaw: Math.sin(t * .4) * .2 * (1 - u), eyeOpen: 1 - u * .97, earBack: u * .7, stretch: 1 + u * .07, arms: .2 - u * .15, tailA: 1.1 + u * .2, tailBend: .25 }; } },
  amasar: { name: 'Amasando', by: { piece: 'almohada' }, piece: 'caja',
    start(ctx) { ctx.cat.setMood('happy', 1e9); }, stop(ctx) { ctx.cat.setMood('n'); },
    pose: t => { const s = Math.sin(t * 5.5);
      return { ...REST, crouch: .55, pitch: .3, arms: 1.05 + s * .32, paw: s * .32, elbow: .55 - Math.abs(s) * .2, headPitch: -.15, headTilt: s * .08, tailA: 1.0, tailBend: .1, tailWag: .25 }; } },
  luz: { name: 'El puntito de luz', by: { piece: 'tele' }, piece: 'caja', floor: true,
    start(ctx) { ctx.dot = lightDot(); ctx.add(ctx.dot); },
    stop(ctx) { if (ctx.dot) ctx.remove(ctx.dot); ctx.dot = null; },
    pose(t, ctx) {
      const hop = Math.floor(t / 1.6), f = (t % 1.6) / 1.6, r = k => Math.abs(Math.sin(k * 12.9898) * 43758.5453 % 1);
      const spot = k => V(r(k) * .56 - .28, 0, .26 + r(k + 7) * .18), p = spot(hop).lerp(spot(hop + 1), smooth(clamp01((f - .7) / .3)));
      if (ctx.dot) ctx.dot.position.copy(at(ctx, p.x, .012, p.z));
      const swat = f > .45 && f < .75 ? Math.sin((f - .45) / .3 * Math.PI) : 0;
      return { ...REST, crouch: .45, pitch: .2, arms: .6, elbow: .4, paw: swat * .9, headYaw: Math.atan2(p.x, p.z) * .9, headPitch: .45, pupil: 1.3, earBack: -.1, tailA: .6, tailTwitch: .5, wiggle: .4 };
    } },
  digno: { name: 'Muy digno', by: { centres: 250 }, piece: 'caja',
    pose: t => { const c = t % 4, blink = c > 2.4 && c < 3.6 ? Math.sin((c - 2.4) / 1.2 * Math.PI) : 0;
      return { ...REST, ...seat, pitch: -.3, stretch: 1.1, arms: .05, elbow: .05, splay: -.04, headPitch: -.28, headYaw: .55, headTilt: -.04, eyeOpen: .55 - blink * .52, tailA: -.2, tailBend: .3, tailWag: .02 }; } },
  estambre: { name: 'La bola de estambre', by: { centres: 500 }, piece: 'caja', floor: true,
    start(ctx) { ctx.yarn = yarnBall(); ctx.add(ctx.yarn); ctx.thread = new THREE.Mesh(new THREE.BufferGeometry(), M(0xe8496a, { surface: 'fabric' })); ctx.add(ctx.thread); },
    stop(ctx) { for (const k of ['yarn', 'thread']) if (ctx[k]) ctx.remove(ctx[k]); ctx.yarn = ctx.thread = null; },
    pose(t, ctx) {
      const ph = t * 1.5, x = Math.sin(ph) * .28, v = Math.cos(ph), z = .42;
      if (ctx.yarn) { ctx.yarn.position.copy(at(ctx, x, .085, z)); ctx.yarn.rotation.z = -x / .085; }
      if (ctx.thread) {
        const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(at(ctx, x * (1 - u) - .3 * u + Math.sin(u * 5 + t) * .04, .012 + (1 - u) * .07, z - .05 * u)); }
        ctx.thread.geometry.dispose(); ctx.thread.geometry = tube(pts, .007, 20);
      }
      const hitR = x > .16 && v < 0 ? Math.sin(clamp01((.28 - x) / .12) * Math.PI) : 0, hitL = x < -.16 && v > 0 ? Math.sin(clamp01((x + .28) / .12) * Math.PI) : 0;
      return { ...REST, crouch: .95, pitch: .45, arch: -.05, arms: .2 - hitL * 1.4, paw: hitR * .9 - hitL * .7, elbow: .5, splay: .15 + hitL * .3, headPitch: -.3, headYaw: Math.atan2(x, z) * .75, headTilt: -x * .3, pupil: 1.15, earBack: -.05, tailA: 1.0, tailBend: .2, tailWag: .3, wiggle: .25 };
    } },
  // Its back to the camera, looking far away (like Su cola, the body turns through ctx.turn).
  vista: { name: 'Viendo lejos', by: { piece: 'torre' }, piece: 'caja',
    pose(t, ctx) {
      const away = Math.atan2(-ctx.camH.x, -ctx.camH.z); ctx.turn = ctx.leaving ? 0 : wrap(away + .35 - ctx.yaw);
      const c = t % 7, look = c > 4 && c < 6.2 ? Math.sin((c - 4) / 2.2 * Math.PI) : 0;
      return { ...REST, ...seat, headYaw: Math.sin(t * .3) * .2 + look * .8, headPitch: -.12, headTilt: look * .12, tailA: -.25, tailBend: .35, tailWag: .3, earBack: Math.sin(t * 1.7) > .9 ? .35 : 0 };
    } },
  sacude: { name: 'Sacudiéndose', by: { piece: 'hielo' }, piece: 'caja',
    start(ctx) { ctx.fluff = []; },
    tick(t, ctx, dt) {
      const c = t % 3.6;
      if (c > 2.4 && c < 3.1 && Math.random() < dt * 30) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true })), a = Math.random() * Math.PI * 2;
        m.position.copy(ctx.cat.root.position).add(V(Math.sin(a) * .2, .4 + Math.random() * .5, Math.cos(a) * .2)); m.userData = { v: V(Math.sin(a) * 1.4, 1 + Math.random(), Math.cos(a) * 1.4), life: .7 };
        ctx.add(m); ctx.fluff.push(m);
      }
      ctx.fluff = ctx.fluff.filter(m => { m.userData.life -= dt; m.userData.v.y -= 4 * dt; m.position.addScaledVector(m.userData.v, dt); m.material.opacity = clamp01(m.userData.life / .4); if (m.userData.life <= 0) { ctx.remove(m); return false; } return true; });
    },
    stop(ctx) { (ctx.fluff || []).forEach(m => ctx.remove(m)); ctx.fluff = []; },
    pose(t) {
      const c = t % 3.6, env = c > 2.4 && c < 3.1 ? Math.sin((c - 2.4) / .7 * Math.PI) : 0, w = Math.sin(t * 42);
      return { ...idle(t), crouch: .15 * env, roll: w * .2 * env, headYaw: w * .7 * env + (1 - env) * Math.sin(t * .45) * .2, headTilt: -w * .3 * env, earBack: env * (.6 + w * .4), eyeOpen: 1 - env * .95, arms: .1 + env * .3, splay: env * .4, tailA: .5 + env * .6, tailWag: .04 + env * 1.2, squash: 1 - env * .05 };
    } },
});
// Experto only (17 dic 2026, Mau: «hazlo directo»; ideas in dev/experto.html).
Object.assign(POSES, {
  // Standing on the box, it bows like at the end of a show: leans in, one arm ahead (paw) and the other back, eyes
  // shut; holds it; straightens up proud with the tail high; a pause, and again.
  reverencia: { name: 'La reverencia', by: { xbest: 400 }, piece: 'caja',
    pose: t => {
      const c = t % 5.2, bow = c < .9 ? smooth(c / .9) : c < 2 ? 1 : 1 - smooth((c - 2) / .8), proud = c < 2.4 ? 0 : c < 2.9 ? smooth((c - 2.4) / .5) : c < 4.3 ? 1 : 1 - smooth((c - 4.3) / .9);
      const r = idle(t);
      return { ...r, crouch: .1 * bow, pitch: .62 * bow - .08 * proud, arch: .45 * bow, arms: .1 + .75 * bow, paw: .55 * bow, elbow: .2 + .25 * bow, splay: .05,
        headPitch: lerp(lerp(r.headPitch, .5, bow), -.25, proud), headYaw: r.headYaw * (1 - bow) * (1 - proud) + .35 * proud, headTilt: lerp(r.headTilt, .06, Math.max(bow, proud)),
        eyeOpen: 1 - .9 * bow - .35 * proud, earBack: .25 * bow, stretch: 1 + .06 * proud,
        tailA: lerp(.42, 1.35, proud) - .3 * bow, tailBend: lerp(.26, .05, proud), tailWag: .05 + .1 * proud, tailHz: 1.4 };
    } },
  // Sitting up very straight on top of the water jug like a trophy, the tail curled round the paws, looking far off
  // to the side (never at the camera). Now and then it lifts its chin a little more.
  trofeo: { name: 'En el garrafón', by: { xbest: 800 }, piece: 'garrafon',
    pose: t => { const c = t % 6, chin = c > 3.5 && c < 5.3 ? Math.sin((c - 3.5) / 1.8 * Math.PI) : 0;
      return { ...REST, ...seat, pitch: -.38, stretch: 1.12, arms: .02, elbow: .04, splay: -.06, headPitch: -.16 - .12 * chin, headYaw: .62 + Math.sin(t * .25) * .06, headTilt: -.03,
        eyeOpen: .7 - .15 * chin, earBack: -.05, tailA: -.75, tailBend: .42, tailWag: .015, tailHz: .8 }; } },
});
// In order: from the start, then by record, by centres and by piece (Mau, 16 dic 2026: mixed, see js/unlock.js).
const rank = ({ by }) => by.best !== undefined ? by.best : by.centres !== undefined ? 1e6 + by.centres : by.xbest !== undefined ? 3e6 + by.xbest : 2e6;
for (const [k, v] of Object.entries(POSES).sort((a, b) => rank(a[1]) - rank(b[1]))) { delete POSES[k]; POSES[k] = v; }

// The poses won so far. P: { best, centres, pieces, all } (js/unlock.js).
export const wonPoses = P => Object.keys(POSES).filter(k => got('pose:' + k, POSES[k].by, P));
// For a long wait in play: poses that need no piece of their own (any sitting or standing one).
export const waitPoses = P => wonPoses(P).filter(k => !POSES[k].floor); // the dot and the yarn need room on the piece
