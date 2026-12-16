// Cat poses for the cover (the game opens on one) and for a long wait in play (3 to 4 minutes without a touch,
// the cat does one of them). Won with the record (Mau, 15 dic 2026); one at random of those won.
// Each pose: pose(t, ctx) returns the cat's numbers (from REST); start/tick/stop handle extras like the butterfly.
// ctx: { cat, yaw (where the cat faces), camH (unit vector, flat, toward the camera), add(mesh), remove(mesh),
// leaving (the butterfly flies off) }.
import * as THREE from 'three';
import { REST } from './cat.js';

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
  caja: { name: 'Sentado en la caja', unlock: 0, piece: 'caja',
    pose: t => ({ ...REST, ...seat, tailBend: .25, tailWag: .3, headYaw: Math.sin(t * .4) * .3, headTilt: Math.sin(t * .7) * .07 }) },
  // Dozing sitting up: head drooping and nodding, eyes shut, slow breathing; little z's float up (zz: true).
  siesta: { name: 'La siesta', unlock: 0, piece: 'almohada', zz: true,
    pose: t => ({ ...REST, ...seat, tailWag: .05, headPitch: .5 + Math.sin(t * 1.3) * .08, headTilt: .35, eyeOpen: .04, earBack: .2, squash: 1 + Math.sin(t * 1.6) * .02 }) },
  // Rises on tiptoe, arms up, eyes shut; holds it; lets go.
  estira: { name: 'Estirándose', unlock: 450, piece: 'caja',
    pose: t => {
      const c = t % 3.4, u = c < 1.1 ? smooth(c / 1.1) : c < 2.2 ? 1 : 1 - smooth((c - 2.2) / 1);
      const r = idle(t), s = { ext: .9, stretch: 1.15, arms: -2.7, elbow: .1, splay: .55, headPitch: -.35, eyeOpen: .15, tailA: 1.3, tailBend: .05, earBack: .4 }, o = { ...r };
      for (const k in s) o[k] = lerp(r[k] ?? REST[k], s[k], u);
      return o;
    } },
  // Sitting, the head follows a butterfly that circles on the far side (so the cat never looks at the camera).
  mariposa: { name: 'La mariposa', unlock: 1200, piece: 'caja',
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
  cola: { name: 'Su cola', unlock: 2000, piece: 'caja',
    pose(t, ctx) {
      const away = Math.atan2(-ctx.camH.x, -ctx.camH.z);
      ctx.turn = ctx.leaving ? 0 : wrap(away + .5 + Math.sin(t * 2.2) * .55 - ctx.yaw);
      const c = t % 3, swat = c < 2.2 ? 0 : Math.sin((c - 2.2) / .8 * Math.PI);
      return { ...REST, crouch: .25, headYaw: .95, headPitch: .3, tailA: -.15, tailBend: .06, tailWag: .16, tailTwitch: .3, arms: .2 - swat * 1.6, elbow: .3, splay: .3 * swat, pupil: 1.5, earBack: .2 };
    } },
};
function V(x, y, z) { return new THREE.Vector3(x, y, z); }

// The poses won with this record.
export const wonPoses = best => Object.keys(POSES).filter(k => best >= POSES[k].unlock);
// For a long wait in play: poses that need no piece of their own (any sitting or standing one).
export const waitPoses = best => wonPoses(best);
