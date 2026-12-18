// Small synthesized sounds (Web Audio, no files): soft and short, never loud.
let ctx = null, master = null, muted = false, noiseBuf = null;

export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : .8; }
export const isMuted = () => muted;

// Audio can only start from a user gesture (iPhone): call on the first touch.
export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : .8; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * .5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
}

const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
function tone({ type = 'sine', f0, f1 = f0, t = .15, gain = .2, at = 0, attack = .005, vib = 0, vibF = 6 }) {
  if (!ctx) return;
  const now = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, now); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + t);
  g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(gain, now + attack); g.gain.exponentialRampToValueAtTime(.0001, now + t);
  if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = vibF; lg.gain.value = vib; l.connect(lg).connect(o.frequency); l.start(now); l.stop(now + t + .02); }
  o.connect(g).connect(master); o.start(now); o.stop(now + t + .02);
}
function noise({ t = .2, gain = .15, f = 1200, q = .8, f1 = f, at = 0 }) {
  if (!ctx) return;
  const now = ctx.currentTime + at, s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.setValueAtTime(f, now); bp.frequency.exponentialRampToValueAtTime(f1, now + t);
  g.gain.setValueAtTime(gain, now); g.gain.exponentialRampToValueAtTime(.0001, now + t);
  s.connect(bp).connect(g).connect(master); s.start(now); s.stop(now + t + .02);
}

// A plucked bar: a sine with a quick bright overtone (marimba).
const pluck = (f, at = 0, gain = .1, t = .5) => { tone({ f0: f, t, gain, at }); tone({ f0: f * 3.9, t: t * .18, gain: gain * .35, at }); };

// Sounds of our own (Mau, 15 dic 2026: charge and jump from «Gato», the rest from «Mudanza»; dev/premios.html).
// Charging: a purr, low noise beaten at ~24 Hz, that grows and quickens over the hold (no rising tone).
let hum = null;
export function chargeStart(max) {
  if (!ctx) return; chargeStop();
  const now = ctx.currentTime, s = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), am = ctx.createGain(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true;
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(260, now); lp.frequency.linearRampToValueAtTime(520, now + max);
  l.frequency.setValueAtTime(22, now); l.frequency.linearRampToValueAtTime(30, now + max); lg.gain.value = .5; am.gain.value = .5; l.connect(lg).connect(am.gain);
  g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(.5, now + .15); g.gain.linearRampToValueAtTime(.9, now + max);
  s.connect(lp).connect(am).connect(g).connect(master); s.start(now); l.start(now); hum = { s, l, g };
}
export function chargeStop() {
  if (!hum || !ctx) return; const now = ctx.currentTime;
  hum.g.gain.cancelScheduledValues(now); hum.g.gain.setValueAtTime(hum.g.gain.value, now); hum.g.gain.linearRampToValueAtTime(0, now + .06);
  hum.s.stop(now + .08); hum.l.stop(now + .08); hum = null;
}

export const sfx = {
  // A little «mrrp»: two quick trills, a touch higher with a stronger jump.
  jump(power) { const u = 1 + power * .15; tone({ type: 'triangle', f0: 380 * u, f1: 620 * u, t: .09, gain: .1, vib: 40, vibF: 30 }); tone({ type: 'triangle', f0: 560 * u, f1: 760 * u, t: .1, gain: .08, at: .07 }); },
  // A hollow cardboard thump.
  land() { noise({ t: .12, gain: .3, f: 220, f1: 120, q: 1.2 }); tone({ f0: 120, f1: 70, t: .14, gain: .18 }); },
  // Centre: a marimba chord rolled upward, one step of the pentatonic scale higher with each centre in a row.
  perfect(combo) {
    const up = PENTA[Math.min(combo - 1, PENTA.length - 1)], notes = combo >= 3 ? [0, 4, 7, 12] : [0, 4, 7];
    notes.forEach((n, i) => pluck(523 * 2 ** ((n + up) / 12), i * .045, .1));
  },
  good() { pluck(523, 0, .1, .3); },
  wobble() { tone({ type: 'triangle', f0: 420, f1: 300, t: .12, gain: .06 }); tone({ type: 'triangle', f0: 300, f1: 420, t: .12, gain: .05, at: .13 }); },
  bonk() { tone({ type: 'square', f0: 220, f1: 90, t: .12, gain: .06 }); tone({ f0: 120, f1: 50, t: .16, gain: .25 }); },
  // Falling off: three wooden notes going down; hitting the floor: boxes that tumble.
  fall() { [784, 659, 523].forEach((f, i) => pluck(f, i * .09, .07, .3)); },
  thud() { [0, .17, .3, .4].forEach((t, i) => { noise({ at: t, t: .1, gain: .22 - i * .04, f: 260 - i * 30, q: 1 }); tone({ f0: 130 - i * 12, f1: 70, at: t, t: .1, gain: .12 }); }); },
  poof() { noise({ t: .32, gain: .16, f: 2400, f1: 500, q: .5 }); tone({ f0: 520, f1: 1300, t: .18, gain: .04, at: .04 }); },
  drop() { tone({ type: 'sine', f0: 1200, f1: 400, t: .35, gain: .05 }); },
  // Living pieces (js/vivas.js).
  rip() { noise({ t: .05, gain: .025, f: 3200, q: 2 }); },
  open() { noise({ t: .18, gain: .08, f: 900, f1: 300, q: .7 }); tone({ f0: 300, f1: 160, t: .15, gain: .08 }); },
  boing() { tone({ f0: 170, f1: 430, t: .3, gain: .12 }); tone({ type: 'triangle', f0: 240, f1: 520, t: .25, gain: .04, at: .03 }); },
  pop() { noise({ t: .07, gain: .18, f: 1800, q: .6 }); tone({ f0: 900, f1: 300, t: .06, gain: .05 }); },
  tug() { tone({ type: 'triangle', f0: 200, f1: 150, t: .08, gain: .06 }); noise({ t: .05, gain: .04, f: 1500 }); },
  clap() { noise({ t: .22, gain: .3, f: 700, f1: 200, q: .5 }); tone({ f0: 140, f1: 50, t: .2, gain: .3 }); },
  spin() { tone({ type: 'triangle', f0: 300, f1: 700, t: .4, gain: .05 }); },
  // Landing by what the piece is made of (Mau, 16 dic 2026: «sonido cuando cae en algo metálico… que concuerde»).
  // carton is the plain land(); the rest are proposals in dev/nuevas.html, not used by the game yet.
  landOn(mat = 'carton') { (LAND[mat] || LAND.carton)(); },
  // Living pieces in dev/nuevas.html.
  ring() { for (let i = 0; i < 14; i++) { tone({ type: 'triangle', f0: 1480, t: .05, gain: .045, at: i * .07 }); tone({ f0: 2210, t: .04, gain: .02, at: i * .07 + .02 }); } },
  hiss(k = 1) { noise({ t: .25 + .2 * k, gain: .05 + .06 * k, f: 4200, f1: 2600, q: .7 }); if (k > 1.5) tone({ f0: 1900, f1: 2300, t: .4, gain: .03, vib: 30, vibF: 9 }); },
  crank() { [0, 2, 4, 7, 4, 2].forEach((n, i) => pluck(1046 * 2 ** (n / 12), i * .2, .04, .25)); },
  // A plastic bucket dragged a little on the floor: a short low scrape.
  scrape() { noise({ t: .14, gain: .07, f: 520, f1: 320, q: 3 }); },
  // Old TV: the switch clicks, the tube whines up and a breath of snow; off: a falling blip.
  tvOn() { noise({ t: .03, gain: .12, f: 2500, q: 2 }); tone({ f0: 5200, f1: 7400, t: .5, gain: .012, at: .05 }); noise({ t: .4, gain: .05, f: 3000, f1: 5000, q: .4, at: .28 }); },
  tvOff() { noise({ t: .03, gain: .1, f: 2200, q: 2 }); tone({ f0: 1400, f1: 180, t: .25, gain: .03, at: .02 }); },
  // Ice: a crisp crackle and two glassy clinks.
  ice() { [0, .04, .09].forEach((a, i) => noise({ at: a, t: .03, gain: .07 - i * .015, f: 5200, q: 3 })); tone({ f0: 2600, t: .12, gain: .03, at: .02 }); tone({ f0: 3500, t: .09, gain: .02, at: .07 }); },
  drip() { tone({ f0: 900, f1: 1700, t: .06, gain: .025 }); },
  splat() { noise({ t: .12, gain: .12, f: 900, f1: 300, q: 1.5 }); },
  toast() { tone({ type: 'square', f0: 300, f1: 200, t: .05, gain: .03 }); noise({ t: .05, gain: .1, f: 2500, q: 2, at: .02 }); },
};

// One landing per material: short and soft like land(), each with its own colour.
const LAND = {
  carton: () => sfx.land(),
  // A tin: a dull tap and a short ring of three bell-like partials.
  metal: () => { noise({ t: .05, gain: .18, f: 1800, q: 1.5 }); [[523, .07, .45], [1307, .04, .3], [2143, .025, .2]].forEach(([f, g, t]) => tone({ f0: f, f1: f * .99, t, gain: g })); tone({ f0: 160, f1: 90, t: .1, gain: .1 }); },
  // Wood: a dry knock.
  madera: () => { noise({ t: .05, gain: .2, f: 950, q: 3 }); tone({ f0: 210, f1: 150, t: .09, gain: .16 }); },
  // Soft: a low «fump», no tone.
  suave: () => { noise({ t: .22, gain: .22, f: 260, f1: 140, q: .5 }); },
  // Plastic: hollow and a little higher than cardboard.
  plastico: () => { noise({ t: .06, gain: .14, f: 700, q: 1.5 }); tone({ type: 'triangle', f0: 300, f1: 190, t: .11, gain: .1 }); },
  // China and glass: a light clink.
  loza: () => { noise({ t: .03, gain: .08, f: 3500, q: 2 }); tone({ f0: 2100, t: .14, gain: .05 }); tone({ f0: 2950, t: .1, gain: .03, at: .03 }); tone({ f0: 150, f1: 90, t: .08, gain: .08 }); },
  // Cake: a creamy squelch.
  pastel: () => { noise({ t: .16, gain: .16, f: 600, f1: 220, q: 2 }); tone({ f0: 110, f1: 60, t: .12, gain: .1 }); },
};
