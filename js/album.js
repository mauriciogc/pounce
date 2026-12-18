// Two full screens from the cover (Mau, 15 dic 2026: «una página completa»; «una cosa es el álbum… y otra
// cambiarle el traje»; «que sea un catálogo, que permita ver, rotar y todo… lo mismo para el gato»).
// Second pass after the impeccable critique (15 dic 2026, Mau: «todo, P0 a P3», «el gato salta», «estampas»):
// - Álbum: a sticker album. Won: in colour, a little crooked, like a pasted sticker. Seen but not won: faded.
//   Not seen yet: an empty dashed slot with the ink drawing of its shape and its number; the next one says so.
//   Every card opens the detail: the piece on a little floor and your cat, dressed as you have it, jumps onto it
//   and the piece does its thing (the puf sinks, the jelly bounces, the ice slides…). Tap to jump again, drag to
//   turn, swipe the label or Anterior / Siguiente to go on. Poses play live.
// - Tu gato: the cat big on top, always in view; what it wears now on a sticker. Tabs Color / Accesorio under it
//   and the grid below scrolls on its own. A won one is worn at once (hop); a locked one is tried on
//   («Probando», «Así te verías», how far you are) until you tap it again, pick another, switch tab or leave.
// The 3D uses an orthographic camera like the game: the cel rim light floods whole faces with a perspective one
// (that was the salmon box).
import * as THREE from 'three';
import { look, calmBrush, free } from './look.js';
import { Cat, REST, idlePose, settlePose } from './cat.js';
import { PROPS, seeded } from './props.js';
import { LIVE, LIVE_NAMES } from './vivas.js';
import { POSES } from './cover.js';
import { COLORS, ACCS, SLOTS, wear, accById } from './wardrobe.js';
import { thumb, clearQueue } from './thumbs.js';
import { got, along, howLine } from './unlock.js';

const fmt = n => n.toLocaleString('es-MX');
const COLOR_ABOUT = { lila: 'El de siempre.', atigrado: 'Rayas en el lomo y ojos verdes.', gris: 'Gris claro, ojos azules.', menta: 'De fantasía, como el lila.', rosa: 'Rosa suave, ojos morados.', cafe: 'Café con rayas oscuras.', esmoquin: 'Negro con blanco: parece de traje.', noche: 'Azul de noche con rayas doradas.',
  tigre: 'Naranja encendido con rayas negras de verdad.', vaquita: 'Blanco con manchas negras y una oreja oscura.', calico: 'Tres colores: blanco, naranja y negro, como el de la abuela.',
  puntas: 'Crema con cara, orejas, patas y cola de chocolate. Ojos azules.', carey: 'Negro moteado de naranja y canela.', nevado: 'Gris de nieve con pintas de anillo.',
  atardecer: 'Del lomo morado a la panza dorada, con su sol.', galaxia: 'Azul de noche con nubes rosas, estrellas y la cola de oro.', arcoiris: 'Seis rayas de colores en el lomo.', dorado: 'De oro con brillitos. El más difícil.',
  brasa: 'Carbón con rayas que brillan como brasas. Solo en Experto.', eclipse: 'Azul noche, casi negro, con aros de oro en los ojos. Solo en Experto.' };
const ABOUT = {
  caja: 'La de siempre: firme y ancha.', maleta: 'Con ruedas y cierre; cae plano.', libros: 'Una pila de libros de lomo dorado.',
  cobijas: 'Dobladas a rayas; se hunde un poco al caer.', lavadora: 'Alta y cuadrada, con patas y cajón.', puff: 'Suave: se hunde al caer y rebota.',
  estufa: 'Con comal encima. No quema, palabra.', canasta: 'Canasta de ropa con toallas encima.', microondas: 'Chico, con puerta de vidrio.',
  bolsa: 'La del mandado, a cuadros y bien cerrada.', tele: 'Tele de bulto con antena atrás.', frigobar: 'Con la lista del mandado pegada.',
  torre: 'Dos cajas, una encima de otra.', olla: 'Olla de barro redonda: cuidado con la orilla.', tapete: 'Enrollado: arriba es curvo.',
  sillas: 'Sillas de plástico apiladas.', banco: 'Banco alto de asiento chico: la difícil.',
  almohada: 'Si caes cerca del centro, te acomoda.', gelatina: 'Te rebota sola a la siguiente.', fragil: 'La cinta se despega: no te quedes mucho.',
  libro: 'Se cierra y te avienta.', hielo: 'Resbalas un poco hacia adelante.', charola: 'Gira contigo: saltas hacia donde miras.',
  silla: 'Gira contigo: saltas hacia donde miras.', globo: 'Sube con globos… hasta que revientan.',
  baul: 'Largo y bajito: de los fáciles.', sillon: 'De la abuela: el cojín se hunde un poquito.', papel: 'Doce rollos: suavecito.',
  galletas: 'La lata azul donde se guardan los hilos.', buro: 'Con su lamparita, que tiembla.', cubeta: 'Roja y volteada.',
  pastel: 'Tres pisos: cae entre las velitas.', rascador: 'Su mueble. Si te quedas, se acuesta a jugar.', pecera: 'Si te caes de la orilla, se lleva la tabla.',
  platos: 'Chica y chueca: se sale un plato.', ventilador: 'El aire te levanta: carga flotando y llegas más lejos.', tostador: 'Salta el pan y te avienta lejos.',
  sorpresa: 'El resorte te lanza muy alto.', hamaca: 'Te columpia: saltas desde donde vaya.', estambre: 'Rueda contigo hacia la siguiente.',
  presion: 'Cada vapor te da un saltito; al tercero, fuera.', despertador: 'Suena, brinca y te avienta de lado.', tren: 'Va y viene: suelta del lado bueno.',
  aspiradora: 'Gira en su lugar: saltas hacia donde miras.',
  // poses
  'p:reverencia': 'Hace una reverencia, como al final de una función. Solo en Experto.', 'p:trofeo': 'Sentado muy derecho en el garrafón, como trofeo. Solo en Experto.',
  'p:caja': 'Sentado en su caja, esperando.', 'p:siesta': 'Cabecea en el cojín.', 'p:estira': 'Se estira de puntitas.',
  'p:mariposa': 'Sigue a una mariposa con la mirada.', 'p:cola': 'Se asoma a ver su cola.',
  'p:lavar': 'Se pasa la pata por la cara y la oreja.', 'p:pan': 'Echado como hogaza, sin patas a la vista.', 'p:bostezo': 'Un bostezo enorme de vez en cuando.',
  'p:amasar': 'Contento, amasa con una pata y la otra.', 'p:luz': 'Persigue un reflejo que nunca atrapa.', 'p:digno': 'Muy derecho, con el parpadeo lento.',
  'p:estambre': 'Juega con la bola de estambre.', 'p:vista': 'De espaldas, mirando lejos.', 'p:sacude': 'Se sacude de la cabeza a la cola.',
};
// What the piece does when the cat lands on it, in the detail.
const REACT = { puff: ['sink', .22], cobijas: ['sink', .13], almohada: ['sink', .3], gelatina: ['bounce'], hielo: ['slide'], charola: ['spin'], silla: ['spin'], globo: ['rise'], libro: ['toss'] };

let el = null, mode = 'album', tab = 'piezas', gtab = 'color', G = null, viewer = null, detail = null, trying = null, hintNow = false, lastAcc = null;

// ctx: { best, centres, centresShown, intro, nameOf, won (Set), seen (Set), coat, acc, setCoat(id), setAcc(id),
//        viewed (Set of 'piece:x' 'pose:x' 'coat:x' 'acc:x'), markViewed(id), onClose() }
export function openAlbum(ctx, m = 'album') {
  G = ctx; mode = m; detail = null; trying = null; lastAcc = null;
  if (!el) build();
  el.hidden = false; el.classList.toggle('gato', mode === 'gato'); draw();
  enter(el);
  el.querySelector('.back').focus({ preventScroll: true });
}
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const enter = node => { if (!calm()) node.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.23, 1, .32, 1)' }); };

function build() {
  el = document.createElement('div'); el.className = 'screen'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<header><button type="button" class="back">Volver</button><h2></h2><span></span></header><div class="sbody"></div>`;
  document.getElementById('game').append(el);
  el.addEventListener('pointerdown', e => e.stopPropagation());
  el.addEventListener('click', e => {
    e.stopPropagation();
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('back')) return back();
    if (b.dataset.tab) { tab = b.dataset.tab; draw(); return; }
    if (b.dataset.gtab) { if (gtab !== b.dataset.gtab) { gtab = b.dataset.gtab; trying = null; draw(); } return; }
    if (b.dataset.item !== undefined) { detail = +b.dataset.item; hintNow = true; draw(); enter(el.querySelector('.sbody')); return; }
    if (b.dataset.step) return step(+b.dataset.step);
    if (b.dataset.coat) return pick('coat', b.dataset.coat);
    if (b.dataset.acc) return pick('acc', b.dataset.acc);
  });
  el.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Escape') back();
    if (detail !== null && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) step(e.key === 'ArrowRight' ? 1 : -1);
  });
}
// Locked prizes: far ones are a dashed place with their number; only the next one, or one within half again of
// what you have, shows its picture, locked (Mau, 16 dic 2026). Same rule for poses, colours and accessories.
const near = (have, need, first) => first || need <= Math.max(have, 1) * 1.5;
// How each prize is won is mixed (record, centres or a piece; js/unlock.js, Mau 16 dic 2026). Each one shows its
// way with a mark taken from the game (voted with the impeccable shape pass): the gold sparkle of the record card,
// the gold rings of a Centro, or the picture of the piece to land on.
const has = (key, by) => got(key, by, G.P);
const SPARK = '<svg class="mk" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5 12.3 7.7 18.5 10 12.3 12.3 10 18.5 7.7 12.3 1.5 10 7.7 7.7Z"/></svg>';
const RINGS = '<svg class="mk rings" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.6"/><circle cx="10" cy="10" r="3.6"/></svg>';
const isPiece = by => by.piece !== undefined;
const amount = by => by.best ?? by.xbest ?? by.centres;
// Experto-only prizes (17 dic 2026): the record sparkle on a red chip, the Experto colour (--xp).
const isX = by => by.xbest !== undefined;
// The first locked one of each way in a list is always near (it's «the next one»).
const firsts = items => { const out = new Set(); for (const w of ['best', 'xbest', 'centres']) { const f = items.find(([k, by]) => by[w] !== undefined && !has(k, by)); if (f) out.add(f[0]); } return out; };
const nearBy = (by, first) => isPiece(by) ? G.seen.has(by.piece) || G.won.has(by.piece) : near(by.best !== undefined ? G.best : isX(by) ? G.P.bestX || 0 : G.centres, amount(by), first);
// The small picture of a piece, for marks.
function mini(kind, ink) {
  const id = 'm' + Math.random().toString(36).slice(2); let now = true, src = '';
  thumb({ type: 'piece', kind }, ink, url => { if (now) src = url; else { const img = document.getElementById(id); if (img) img.src = url; } });
  now = false; return `<img id="${id}" alt=""${src ? ` src="${src}"` : ''}>`;
}
// Any picture drawn in ink (a far prize of Tu gato).
function inkPic(spec) {
  const id = 'm' + Math.random().toString(36).slice(2); let now = true, src = '';
  thumb(spec, true, url => { if (now) src = url; else { const img = document.getElementById(id); if (img) img.src = url; } });
  now = false; return `<img id="${id}" alt=""${src ? ` src="${src}"` : ''}>`;
}
// The chip on a near locked card: sparkle + record, rings + centres, or the piece.
const SHORT = { globo: 'Globos', hielo: 'Hielo', almohada: 'Cojín' };
const shortName = k => SHORT[k] || G.nameOf(k).split(' ')[0];
const wayTag = by => isPiece(by) ? `<i class="ctg way" title="Cae en el centro de: ${G.nameOf(by.piece)}">${RINGS}${shortName(by.piece)}</i>` : `<i class="ctg way${isX(by) ? ' xp' : ''}"${isX(by) ? ' title="Récord Experto"' : ''}>${by.best !== undefined || isX(by) ? SPARK : RINGS}${fmt(amount(by))}</i>`;
// A far one: a dashed place with its mark and what it needs; a piece one shows that piece in ink.
// In Tu gato (spec given) the drawing is the prize itself, the cat in that colour or wearing that thing, never the
// piece that gives it (18 dic 2026, Mau: «sale en la sección de cosas del gato, por eso está mal»).
const farSlot = (by, spec) => isPiece(by)
  ? `<div class="scard slot way" role="img" aria-label="Se gana con una pieza que no has visto">${`<span class="pic">${spec ? inkPic(spec) : mini(by.piece, true)}</span>`}<b>Una pieza nueva</b></div>`
  : isX(by) ? `<div class="scard slot way xp" role="img" aria-label="Se gana con ${fmt(amount(by))} de récord Experto"><span class="pic big">${SPARK}${fmt(amount(by))}</span><b>récord Experto</b></div>`
  : `<div class="scard slot way" role="img" aria-label="Se gana con ${fmt(amount(by))} ${by.best !== undefined ? 'de récord' : 'centros'}"><span class="pic big">${by.best !== undefined ? SPARK : RINGS}${fmt(amount(by))}</span><b>${by.best !== undefined ? 'de récord' : 'centros'}</b></div>`;
// What a locked one needs, in the detail and on Tu gato's sticker: the line, and a bar unless it's a piece.
const needs = by => `<p class="sstat${isPiece(by) ? ' way' : ''}${isX(by) ? ' xp' : ''}">${isPiece(by) ? mini(by.piece, false) : ''}${howLine(by, G.P, G.nameOf)}</p>${isPiece(by) ? '' : (({ have, need }) => bar(have, need))(along(by, G.P))}`;
const LEGEND = `con tu récord ${SPARK}, con centros ${RINGS}, cayendo en el centro de una pieza (${RINGS} y su nombre) o, en rojo, con tu récord Experto`;
const poseEntries = () => Object.entries(POSES).map(([k, p]) => ['pose:' + k, p.by]);
const poseNear = id => { const p = POSES[id]; return has('pose:' + id, p.by) || nearBy(p.by, firsts(poseEntries()).has('pose:' + id)); };
// Only what can be opened: pieces you have seen, poses won or near.
const open = i => tab === 'piezas' ? G.won.has(G.intro[i]) || G.seen.has(G.intro[i]) : poseNear(Object.keys(POSES)[i]);
function step(d) {
  const n = list().length; let i = detail;
  do i = (i + d + n) % n; while (!open(i) && i !== detail);
  if (i === detail) return; detail = i; draw();
  if (!calm()) el.querySelector('#sstage canvas')?.animate([{ opacity: .3 }, { opacity: 1 }], { duration: 120, easing: 'ease-out' });
  if (!calm()) el.querySelector('.sinfo')?.animate([{ opacity: 0, transform: `translateX(${d * 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.23, 1, .32, 1)' });
}
function back() {
  if (detail !== null) { detail = null; draw(); return; }
  el.hidden = true; clearQueue(); viewer?.stop(); trying = null; G.onClose?.();
}

// An <img> that fills in when its picture is ready (at once if it was made before); hidden until then.
function pic(spec, ink) {
  const id = 'p' + Math.random().toString(36).slice(2);
  let now = true, src = '';
  thumb(spec, ink, url => { if (now) src = url; else { const img = document.getElementById(id); if (img) img.src = url; } });
  now = false;
  return `<span class="pic"><img id="${id}" alt=""${src ? ` src="${src}"` : ''}></span>`;
}
const list = () => tab === 'piezas' ? G.intro : Object.keys(POSES);
const bar = (have, need) => `<div class="sbar" role="progressbar" aria-valuemin="0" aria-valuemax="${need}" aria-valuenow="${Math.min(have, need)}"><i style="width:${Math.min(100, have / need * 100)}%"></i></div>`;
const tilt = i => `style="--tilt:${((i * 37) % 5 - 2) * .7}deg"`;
const isNew = id => !G.viewed.has(id);

function draw() {
  const title = mode === 'gato' ? 'Tu gato' : 'Álbum';
  el.querySelector('h2').textContent = title; el.setAttribute('aria-label', title);
  el.querySelector('.back').textContent = detail !== null ? (tab === 'piezas' ? 'Piezas' : 'Poses') : 'Volver';
  const body = el.querySelector('.sbody');
  clearQueue(); viewer?.stop();
  body.classList.toggle('fill', mode === 'gato' || detail !== null);
  if (mode === 'gato') return drawCat(body);
  if (detail !== null) return drawDetail(body);
  const nWon = G.intro.filter(k => G.won.has(k)).length, nPoses = Object.entries(POSES).filter(([k, p]) => has('pose:' + k, p.by)).length;
  let html = `<nav class="stabs"><button type="button" data-tab="piezas" class="${tab === 'piezas' ? 'on' : ''}">Piezas <small>${nWon}/${G.intro.length}</small></button><button type="button" data-tab="poses" class="${tab === 'poses' ? 'on' : ''}">Poses <small>${nPoses}/${Object.keys(POSES).length}</small></button></nav>`;
  if (tab === 'piezas') {
    const next = G.intro.findIndex(k => !G.won.has(k) && !G.seen.has(k));
    html += `<p class="slead">Cae en el centro de una pieza para pegarla en tu álbum.</p><div class="sgrid four">${G.intro.map((k, i) => {
      const won = G.won.has(k), seen = won || G.seen.has(k);
      if (won) return `<button type="button" class="scard won" data-item="${i}" ${tilt(i)}>${pic({ type: 'piece', kind: k }, false)}<b>${G.nameOf(k)}</b>${isNew('piece:' + k) ? '<i class="ctg gold">Nueva</i>' : ''}</button>`;
      if (seen) return `<button type="button" class="scard seen" data-item="${i}" aria-label="${G.nameOf(k)}, sin ganar">${pic({ type: 'piece', kind: k }, false)}<b>${G.nameOf(k)}</b></button>`;
      // Not seen yet: just a place in the album, it doesn't open (Mau, 16 dic 2026).
      if (i === next) return `<div class="scard slot next" role="img" aria-label="Pieza ${i + 1}, la siguiente por descubrir">${pic({ type: 'piece', kind: k }, true)}<b>Sale pronto</b><i class="num">${i + 1}</i><i class="ctg gold">La siguiente</i></div>`;
      return `<div class="scard slot" role="img" aria-label="Pieza ${i + 1}, por descubrir"><span class="pic big">${i + 1}</span><b>Por ver</b></div>`;
    }).join('')}</div>`;
  } else {
    html += `<p class="slead">Salen en la portada y cuando dejas al gato quieto un rato. Se ganan ${LEGEND}.</p><div class="sgrid four">${Object.entries(POSES).map(([id, p], i) => {
      const ok = has('pose:' + id, p.by);
      if (!poseNear(id)) return farSlot(p.by);
      return ok ? `<button type="button" class="scard won" data-item="${i}" ${tilt(i)}>${pic({ type: 'pose', id, coat: G.coat, acc: G.acc }, false)}<b>${p.name}</b>${isNew('pose:' + id) ? '<i class="ctg gold">Nueva</i>' : ''}</button>`
        : `<button type="button" class="scard seen" data-item="${i}">${pic({ type: 'pose', id, coat: G.coat, acc: G.acc }, false)}<b>${p.name}</b>${wayTag(p.by)}</button>`;
    }).join('')}</div>`;
  }
  body.innerHTML = html;
}

/* Detail: the piece (with your cat jumping on it) or the pose, big, with its label stuck on. */
function drawDetail(body) {
  const items = list(), n = items.length, key = items[detail];
  let name, about, status, locked, stamp = '', id;
  if (tab === 'piezas') {
    const won = G.won.has(key), seen = won || G.seen.has(key); locked = !won; id = 'piece:' + key;
    // How to win one is said once, above the grid; the label only says what the piece is (Mau, 16 dic 2026).
    name = G.nameOf(key); about = ABOUT[key] + (LIVE_NAMES[key] ? ' Es una pieza con vida.' : ''); status = '';
  } else {
    const p = POSES[key], ok = has('pose:' + key, p.by); locked = !ok; id = 'pose:' + key;
    name = p.name; about = ABOUT['p:' + key];
    status = ok ? '' : needs(p.by);
  }
  if (!locked) { const fresh = isNew(id); stamp = `<span class="stamp${fresh ? ' fresh' : ''}">${fresh ? '¡Nueva!' : 'Ya es tuya'}</span>`; G.markViewed(id); }
  // How to play with it: a small chip on top of the stage that goes away by itself, only when you open one
  // from the grid, not on every Siguiente (Mau, 16 dic 2026: «fuera de ahí, discreto, como chip temporal»).
  const hint = hintNow ? `<span class="shint" aria-hidden="true">${tab === 'piezas' ? 'Toca: salta otra vez · Arrastra: gira' : 'Arrastra para girar'}</span>` : '';
  hintNow = false;
  body.innerHTML = `<div class="stage" id="sstage">${hint}
      <div class="sinfo corner">${stamp}<h3>${name}</h3><p>${about}</p>${status}</div></div>
    <nav class="snext"><button type="button" data-step="-1">Anterior</button><span>${detail + 1} de ${n}</span><button type="button" data-step="1">Siguiente</button></nav>`;
  const st = body.querySelector('#sstage');
  view(st).show(tab === 'piezas' ? pieceScene(key, locked) : poseScene(key), locked && tab === 'poses');
  const s = st.querySelector('.stamp.fresh');
  if (s && !calm()) s.animate([{ transform: 'scale(1.9)', opacity: 0 }, { transform: 'scale(.92)', opacity: 1, offset: .55 }, { transform: 'none' }], { duration: 380, delay: tab === 'piezas' ? 1350 : 300, easing: 'cubic-bezier(.23, 1, .32, 1)', fill: 'backwards' });
  swipe(st.querySelector('.sinfo'));
  const h = st.querySelector('.shint');
  if (h) {
    const out = () => { if (!h.isConnected || h.dataset.out) return; h.dataset.out = 1; h.animate([{ opacity: 1 }, { opacity: 0, transform: 'translate(-50%, -6px)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' }).onfinish = () => h.remove(); };
    if (!calm()) h.animate([{ opacity: 0, transform: 'translate(-50%, -8px)' }, { opacity: 1, transform: 'translate(-50%, 0)' }], { duration: 260, delay: 500, easing: 'cubic-bezier(.23, 1, .32, 1)', fill: 'backwards' });
    setTimeout(out, 3800); st.querySelector('canvas')?.addEventListener('pointerdown', out, { once: true });
  }
}
// Swipe the label sideways to go to the next or the previous one.
function swipe(node) {
  let x0 = null;
  node.addEventListener('pointerdown', e => { x0 = e.clientX; });
  node.addEventListener('pointerup', e => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1); });
  node.addEventListener('pointercancel', () => { x0 = null; });
}

/* Tu gato: the cat big, then Color / Accesorio as a grid that scrolls under it.
   Accesorio, one per place (Mau, 16 dic 2026; laid out with the impeccable layout pass): the grid is grouped by
   place (Cabeza, Ojos, Hocico, Pecho, Espalda), a small heading right on top of its row and more room between
   places; tapping one puts it on in its place (the one there comes off), tapping what you wear takes it off.
   The sticker keeps its height: what you just touched, and in one line what else you wear. */
const outfitOf = () => trying?.acc ? { ...G.acc, [accById(trying.acc).slot]: trying.acc } : G.acc;
const wornList = o => SLOTS.map(sl => o[sl.id]).filter(Boolean).map(accById);
function drawCat(body) {
  const coat = trying?.coat ?? G.coat, acc = outfitOf();
  const cw = COLORS.find(x => x.id === G.coat), worn = wornList(G.acc);
  let info;
  if (trying) {
    const c = trying.coat && COLORS.find(x => x.id === trying.coat), a = trying.acc && accById(trying.acc);
    info = c ? `<small class="sput try">Bloqueado</small><h3>${c.name}</h3>${needs(c.by)}`
      : `<small class="sput try">Bloqueado · así te verías</small><h3>${a.name}</h3>${needs(a.by)}`;
  } else if (gtab === 'color') info = `<small class="sput">Puesto</small><h3>${cw.name}</h3><p>${COLOR_ABOUT[cw.id]}</p>`;
  else {
    // The one you just touched leads; if you took it off, it says so; the rest of the outfit goes in one line.
    const lead = lastAcc && accById(lastAcc), on = lead && worn.includes(lead), rest = worn.filter(a => a !== lead);
    const also = rest.length ? `<p class="swear">${lead ? 'Con ' : ''}${rest.map(a => a.name.toLowerCase()).join(', ')}</p>` : '';
    info = lead ? `<small class="sput">${on ? 'Puesto' : 'Te lo quitaste'}</small><h3>${lead.name}</h3>${also || `<p>${lead.about}</p>`}`
      : worn.length ? `<small class="sput">Puesto</small><h3>${worn.length === 1 ? worn[0].name : `${worn.length} cosas`}</h3>${worn.length === 1 ? `<p>${worn[0].about}</p>` : also}`
      : `<small class="sput">Puesto</small><h3>Nada encima</h3><p>Uno por lugar; la bufanda se queda siempre.</p>`;
  }
  // Far ones are a dashed place with what they need; only the next one, or one within half again of what you have,
  // shows its picture and can be tried on (Mau, 16 dic 2026: «bloquea los que le falte mucho con su número»).
  const firstC = firsts(COLORS.map(c => ['coat:' + c.id, c.by])), firstA = firsts(ACCS.map(a => ['acc:' + a.id, a.by]));
  const accCard = a => { const ok = has('acc:' + a.id, a.by), on = G.acc[a.slot] === a.id, tr = trying?.acc === a.id, nw = ok && isNew('acc:' + a.id);
    if (!ok && !nearBy(a.by, firstA.has('acc:' + a.id))) return farSlot(a.by, { type: 'head', coat: G.coat, acc: a.id });
    return `<button type="button" data-acc="${a.id}" class="scard ${ok ? 'won' : 'seen keep'}${on ? ' on' : ''}${tr ? ' trying' : ''}" aria-pressed="${on}">${pic({ type: 'head', coat: G.coat, acc: a.id, lockAcc: !ok }, false)}<b>${a.name}</b>${tr ? '<i class="ctg dash">Probando</i>' : ok ? (nw ? '<i class="ctg gold">Nuevo</i>' : '') : wayTag(a.by)}</button>`; };
  const grid = gtab === 'color'
    ? `<div class="sgrid four">${COLORS.map(c => { const ok = has('coat:' + c.id, c.by), on = G.coat === c.id, tr = trying?.coat === c.id, nw = ok && isNew('coat:' + c.id);
        if (!ok && !nearBy(c.by, firstC.has('coat:' + c.id))) return farSlot(c.by, { type: 'head', coat: c.id, acc: null });
        return `<button type="button" data-coat="${c.id}" class="scard ${ok ? 'won' : 'seen'}${on ? ' on' : ''}${tr ? ' trying' : ''}" aria-pressed="${on}">${pic({ type: 'head', coat: c.id, acc: null }, false)}<b>${c.name}</b>${tr ? '<i class="ctg dash">Probando</i>' : ok ? (nw ? '<i class="ctg gold">Nuevo</i>' : '') : wayTag(c.by)}</button>`; }).join('')}</div>`
    : SLOTS.map(sl => `<section class="sslot" aria-label="${sl.name}"><h3>${sl.name}</h3><div class="sgrid four">${ACCS.filter(a => a.slot === sl.id).map(accCard).join('')}</div></section>`).join('');
  for (const c of COLORS) if (gtab === 'color' && has('coat:' + c.id, c.by)) G.markViewed('coat:' + c.id);
  for (const a of ACCS) if (gtab === 'acc' && has('acc:' + a.id, a.by)) G.markViewed('acc:' + a.id);
  body.innerHTML = `<div class="stage" id="sstage"><div class="sinfo corner">${info}</div></div>
    <nav class="stabs"><button type="button" data-gtab="color" class="${gtab === 'color' ? 'on' : ''}">Color</button><button type="button" data-gtab="acc" class="${gtab === 'acc' ? 'on' : ''}">Accesorio</button></nav>
    <div class="sscroll"><p class="slead">${gtab === 'color' ? `Se ganan ${LEGEND}. Toca uno para ponértelo o probártelo.` : `Uno por lugar. Se ganan ${LEGEND}. Llevas ${fmt(G.centresShown ?? G.centres)} centros.`}</p>
    ${grid}</div>`;
  // Trying on a locked colour: the cat is a lilac silhouette, like a locked pose; a locked accessory is tried on in
  // colour, so you see how it looks (Mau, 16 dic 2026). Something just put on the back: the cat shows its back.
  const backNow = (trying?.acc || lastAcc) && accById(trying?.acc || lastAcc).slot === 'espalda';
  view(body.querySelector('#sstage')).show(catScene(coat, acc, backNow), !!trying?.coat);
}
function pick(kind, id) {
  const it = kind === 'coat' ? COLORS.find(x => x.id === id) : accById(id);
  const ok = has(kind + ':' + it.id, it.by);
  const same = trying && (kind === 'coat' ? trying.coat === id : trying.acc === id);
  let hop = 1;
  if (ok) {
    trying = null;
    if (kind === 'coat') { G.coat = id; G.setCoat(id); }
    else { const o = { ...G.acc }; if (o[it.slot] === id) { delete o[it.slot]; hop = .5; } else o[it.slot] = id; G.acc = o; G.setAcc(o); lastAcc = id; }
  } else { trying = same ? null : kind === 'coat' ? { coat: id } : { acc: id }; if (same) hop = .5; } // tap it again: take it off
  const sc = el.querySelector('.sscroll'), y = sc?.scrollTop || 0; draw(); const sc2 = el.querySelector('.sscroll'); if (sc2) sc2.scrollTop = y;
  viewer?.hop(hop);
}

/* ---------- Scenes for the viewer ---------- */
const stubEnv = new Proxy({}, { get: () => () => {} });
function dressed(coat, acc) { const was = look.fur; look.fur = coat; const c = new Cat(); look.fur = was; wear(c, acc); return c; }
const silM = new THREE.MeshBasicMaterial({ color: 0xb9b3d6 }); silM.userData.shared = true;
const smooth = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
// The jump, as in the game (AIR_STAND in js/game.js), a little shorter.
const AIR = [
  [0, { ext: .9, pitch: -.05, arch: -.1, stretch: 1.12, hA: .35, hK: .1, arms: -2.5, elbow: .15, splay: .4, tailA: -.4, tailBend: .04 }],
  [.3, { ext: 0, pitch: .05, arch: .15, stretch: 1.02, hA: -1.15, hK: 1.9, arms: -2.1, elbow: 1.4, splay: .25, tailA: -.2, tailBend: .05 }],
  [.6, { ext: 0, pitch: .1, arch: .1, stretch: 1, hA: -1.2, hK: 2.0, arms: -1.2, elbow: .3, splay: 1.25, tailA: .2, tailBend: .08 }],
  [1, { ext: 0, pitch: .15, arch: .05, stretch: 1, hA: -.15, hK: .3, arms: -.4, elbow: .4, splay: .6, tailA: .7, tailBend: .12 }],
];
function airPose(k) {
  let i = 0; while (i < AIR.length - 2 && k > AIR[i + 1][0]) i++;
  const [k0, a] = AIR[i], [k1, b] = AIR[i + 1], e = smooth((k - k0) / (k1 - k0)), o = { ...REST, gH: 0 };
  for (const key in a) o[key] = a[key] + (b[key] - a[key]) * e;
  return o;
}
// The body follows the arc, as in the game (16 dic 2026): long going up, round at the top, reaching coming down.
function arcPose(k) {
  const v = 1 - 2 * k, o = airPose(k);
  return Object.assign(o, { squash: 1 + .1 * Math.max(0, v) ** 1.5 + .05 * Math.max(0, -v) ** 2 - .05 * (1 - v * v), pitch: o.pitch - .16 * v, earBack: .2 + .55 * Math.max(0, v), tailA: o.tailA - .35 * v, tailWag: .1, pupil: 1.2 });
}
// Tu gato's hop when you put something on (16 dic 2026, Mau: «el salto está muy seco»): it gets ready, jumps,
// tucks, and lands on a spring, instead of the whole cat going up and down in one piece. k scales it (.5: taking off).
const HOP = { prep: .16, air: .42 };
function hopPose(h, k) {
  if (h < HOP.prep) { const e = smooth(h / HOP.prep); return { y: 0, T: { crouch: .45 * k * e, arms: 1.1 * k * e, elbow: .3 + .3 * e, pitch: .18 * k * e, squash: 1 - .1 * k * e, earBack: .4 * e, tailA: .2 } }; }
  h -= HOP.prep;
  if (h < HOP.air) { const u = h / HOP.air; return { y: Math.sin(Math.PI * u) * .3 * k, T: { ...arcPose(u), gH: 0 } }; }
  return { y: 0, T: settlePose(h - HOP.air, k) };
}
// The piece on its floor; your cat waits beside it, jumps on, and the piece does its thing. Tap: again.
// Living pieces run their own reactions from js/vivas.js through a small host (the recipe book tugs and slams, the
// fragile box loses its tape…); the cat hops off before the bad ending. Third pass (review, 15 dic 2026): the cat
// waits far enough not to go through the piece, the arc clears tall pieces, it never turns to face you.
const REAL = { fragil: 1, libro: 1, gelatina: 1, almohada: 1, hielo: 1, ventilador: 1, tostador: 1, despertador: 1, presion: 1 }; // start() is safe in the album
// Pieces whose deck travels stay put in the album (the cat would be left in the air).
const STILL = { tren: 1, estambre: 1 };
function pieceScene(kind, locked) {
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  const runs = [];
  let s; // the cat's state, read by the host's riding()
  const env = new Proxy({
    run: gen => { gen.next(); runs.push(gen); }, add: m => inner.add(m), remove: m => { inner.remove(m); free(m); },
    riding: () => s && (s.ph === 'land' || s.ph === 'idle'), holding: () => false,
  }, { get: (o, k) => k in o ? o[k] : () => {} });
  const build = () => { const p = LIVE[kind] ? LIVE[kind](env) : PROPS[kind](seeded(7)); p.tick?.(0); if (locked) p.g.traverse(m => { if (m.isMesh) m.material = silM; }); return p; };
  let p = build(); inner.add(p.g);
  const box = new THREE.Box3().setFromObject(p.g), size = box.getSize(new THREE.Vector3());
  const top0 = (p.top ? p.top() : p.h ?? box.max.y) - (kind === 'almohada' ? .06 : 0), foot = Math.max(size.x, size.z) * .5, sx = foot + .8;
  const topNow = () => (kind === 'globo' ? top0 : p.top ? p.top(0, 0) - (kind === 'almohada' ? .06 : 0) : top0);
  const cat = dressed(G.coat, G.acc); inner.add(cat.root);
  inner.position.x = -(sx - foot) / 2; // turn around the middle of the piece and the cat
  let [react, soft] = REACT[kind] || [];
  if (kind === 'almohada') soft = .18;
  const landZ = kind === 'charola' ? .35 : 0;
  s = { ph: calm() ? 'idle' : 'wait', u: calm() ? 1 : 0, x: calm() ? 0 : sx, y: 0, turn: 0 };
  const go = ph => { s.ph = ph; s.u = 0; };
  const fresh = () => { inner.remove(p.g); free(p.g); runs.length = 0; p = build(); inner.add(p.g); };
  const tick = (t, dt) => {
    for (let i = runs.length - 1; i >= 0; i--) if (runs[i].next(dt).done) runs.splice(i, 1);
    if ('ridden' in p) p.ridden = env.riding(); if (!STILL[kind]) p.tick?.(dt);
    s.u += dt; const u = s.u, top = topNow(); let T = { ...REST, ...idlePose(t, 3) }, lift = 0, sq = 1, z = 0;
    if (react !== 'rise') p.g.position.y = 0;
    if (react === 'sink' || react === 'bounce') p.g.scale.y = 1;
    if (s.ph === 'wait') { // on the floor, turning back to the piece (away from you), then a crouch before the jump
      s.x = sx; s.y = 0;
      cat.root.rotation.y = s.turn ? Math.PI / 2 + Math.PI * smooth(u / .35) : -Math.PI / 2;
      const k = smooth((u - .45) / .35); Object.assign(T, { crouch: .55 * k, arms: 1.3 * k, elbow: .3 + .3 * k, pitch: .22 * k, earBack: .6 * k, headPitch: -.12 * k });
      if (u > .85) { s.turn = 0; go('jump'); }
    } else if (s.ph === 'jump' || s.ph === 'off') { // an arc that clears the piece, up or back down
      const D = .5 + .12 * top, k = Math.min(1, u / D), up = s.ph === 'jump', e = smooth(k);
      s.x = up ? sx * (1 - e) : sx * e;
      s.y = (up ? top * (1 - (1 - k) ** 3) : top * (1 - k ** 3)) + .45 * Math.sin(Math.PI * k);
      cat.root.rotation.y = up ? -Math.PI / 2 : -Math.PI / 2 - Math.PI * smooth(k / .3); // turns away from you
      T = arcPose(k);
      if (k >= 1) { if (up) { go('land'); if (!locked) { p.land?.(); p.jolt?.(); } if (REAL[kind] && !locked) p.start?.(); } else { s.turn = 1; go('wait'); if (REAL[kind] || p.land) fresh(); } }
    } else { // landed: settle, then stand and look around; the piece reacts
      s.x = 0; s.y = top; cat.root.rotation.y = -Math.PI / 2;
      const r = s.ph === 'land' ? u : u + .4;
      if (r < .6) Object.assign(T, settlePose(r)); // a spring, like the game
      if (s.ph === 'land' && u > .4) go('idle');
      if (react === 'sink') { sq = 1 - soft * Math.exp(-r * 3.5) * Math.cos(r * 9); }
      else if (react === 'bounce') { const b = Math.abs(Math.sin(r * Math.PI / .55)) * .5 * Math.exp(-r * 1.6); lift = r < 2.2 ? b : 0; sq = 1 - .12 * Math.exp(-r * 4) * Math.abs(Math.cos(r * Math.PI / .55)); if (lift > .02) Object.assign(T, airPose(.85)); }
      else if (react === 'slide') { const k = Math.min(1, r / .55); s.x = -.5 * (1 - (1 - k) ** 3); if (r < .8) Object.assign(T, { splay: 1.2, arms: -1, pitch: -.15, tailA: .6 }); }
      else if (react === 'spin') { const a = -Math.PI * (kind === 'silla' ? 2 : 1) * (1 - Math.exp(-r * 2.5)); /* the chair goes all the way round: half a turn left its back between you and the cat */ p.g.rotation.y = a; cat.root.rotation.y = -Math.PI / 2 + a; z = landZ; s.x = Math.sin(a) * z; z = Math.cos(a) * z; }
      else if (react === 'rise') { p.g.position.y = .35 * smooth(r / 1.6); lift = p.g.position.y; }
      if (kind === 'libro' && p.closed && s.ph === 'idle') go('off');
      if (kind === 'fragil' && r > 2.2 && s.ph === 'idle') go('off');
      if (react === 'sink' || react === 'bounce') p.g.scale.y = sq;
      s.y = top * sq + lift;
      // Pieces that carry the cat (the hammock swings, the robot vacuum goes round): it stands where their deck is now.
      if (p.move && p.deck && !STILL[kind]) { const d = p.deck.getWorldPosition(new THREE.Vector3()); inner.worldToLocal(d); s.x += d.x - p.g.position.x; z += d.z - p.g.position.z; }
    }
    if (s.ph !== 'idle' && s.ph !== 'land' && react === 'spin') p.g.rotation.y = 0;
    cat.root.position.set(s.x, s.y, z); cat.update(dt, T);
  };
  tick(0, 1 / 60);
  // The room it can ever take (any turn, top of the jump, bounce, ears): the viewer frames it so it is never cut.
  const extra = react === 'bounce' ? .5 : react === 'rise' ? .35 : 0;
  const yTop = Math.max(top0 + 2 + extra, kind === 'globo' ? 3.5 : 0), r = sx + .35;
  return { obj: g, sway: .3, env: { yTop, r }, fixed: true, tick,
    tap: () => { if (s.ph === 'idle' || s.ph === 'land') { if (react === 'spin') p.g.rotation.y = 0; go('off'); } } };
}
function poseScene(id) {
  const P = POSES[id], g = new THREE.Group(), pc = LIVE[P.piece] ? LIVE[P.piece](stubEnv) : PROPS[P.piece](seeded(7)); g.add(pc.g); pc.tick?.(0);
  const top = new THREE.Box3().setFromObject(pc.g).max.y - (P.piece === 'almohada' ? .12 : 0);
  const cat = dressed(G.coat, G.acc); cat.root.position.y = top; g.add(cat.root);
  const ctx = { cat, yaw: 0, camH: new THREE.Vector3(0, 0, 1), add: m => g.add(m), remove: m => g.remove(m) };
  P.start?.(ctx);
  const sz = new THREE.Box3().setFromObject(pc.g).getSize(new THREE.Vector3()), foot = Math.max(sz.x, sz.z) * .5;
  return { obj: g, sway: .8, env: { yTop: top + 2.1, r: Math.max(1.42 * foot, .8) }, fixed: true, tick: (t, dt, yaw) => {
    ctx.yaw = 0; ctx.camH.set(-Math.sin(yaw), 0, Math.cos(yaw)); // where the camera is, seen from the turned group
    P.tick?.(t, ctx, dt); cat.update(dt, P.pose(t, ctx)); cat.root.rotation.y = ctx.turn || 0;
  } };
}
// Tu gato: what you just put on its back, the cat shows it, its back three-quarters.
function catScene(coat, acc, back) {
  const cat = dressed(coat, acc);
  return { obj: cat.root, sway: back ? Math.PI - .8 : .8, cat, env: { yTop: 2.3, r: .7 }, hops: true,
    tick: (t, dt, yaw, hop) => {
      const T = { ...REST, ...idlePose(t, 7) };
      if (hop && hop.t < HOP.prep + HOP.air + .6) { const h = hopPose(hop.t, hop.k); Object.assign(T, h.T); cat.root.position.y = h.y; } else cat.root.position.y = 0;
      cat.update(dt, T);
    } };
}

/* ---------- The viewer: one renderer, the game's orthographic view; drag turns it (with a little momentum);
   when left alone it sways back to three-quarters (the cat never faces you for long). ---------- */
function view(box) {
  if (!viewer) viewer = makeViewer();
  viewer.mount(box); return viewer;
}
function makeViewer() {
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight(0xb9aef5, 0x8f82cf, 1.2));
  const sun = new THREE.DirectionalLight(0xfff7ec, 2.7); sun.position.set(3, 8, 6); scene.add(sun);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 100), pivot = new THREE.Group(); scene.add(pivot);
  // A little round floor, like a sticker under the thing.
  const floor = new THREE.Group(); scene.add(floor);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 56), new THREE.MeshBasicMaterial({ color: 0x8cc6c6 })); disc.rotation.x = -Math.PI / 2; disc.position.y = -.004;
  const ring = new THREE.Mesh(new THREE.RingGeometry(1, 1.035, 56), new THREE.MeshBasicMaterial({ color: 0x2a2150 })); ring.rotation.x = -Math.PI / 2; ring.position.y = -.002;
  floor.add(disc, ring);
  const silAll = new THREE.MeshBasicMaterial({ color: 0xb9b3d6 });
  const o = { box: null, cur: null, locked: false, raf: 0, t: 0, yaw: 0, vel: 0, drag: null, idle: 9, hopT: 9, hopK: 1 };
  const cv = r.domElement; cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); o.drag = { x: e.clientX, x0: e.clientX, y0: e.clientY, t: performance.now() }; o.vel = 0; cv.classList.add('grabbing'); });
  cv.addEventListener('pointermove', e => { if (!o.drag) return; const dx = e.clientX - o.drag.x; o.drag.x = e.clientX; o.yaw += dx * .012; o.vel = dx * .012 * 60; o.idle = 0; });
  const up = e => {
    const d = o.drag; o.drag = null; cv.classList.remove('grabbing'); if (!d || e.type !== 'pointerup') return;
    if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 8 && performance.now() - d.t < 350) { o.vel = 0; o.cur?.tap?.(); }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  // Framing (third pass): the scene says the room it can ever take, {yTop, r}; it is fitted between the top of the
  // stage and its label, never cut at any turn. Album scenes share one scale per phone («ancho fijo», Mau), so the
  // cat keeps its size from piece to piece.
  const DIR = new THREE.Vector3(0, .42, 1).normalize(), C = DIR.z, S = DIR.y;
  function frame() {
    const w = o.box.clientWidth, h = o.box.clientHeight, pr = r.getPixelRatio();
    if (w && (cv.width !== Math.round(w * pr) || cv.height !== Math.round(h * pr))) r.setSize(w, h, false);
    const info = o.box.querySelector('.sinfo:not(.corner)');
    // The corner sticker may cover a bit of the scene: that is the point of a sticker (Mau, 16 dic 2026).
    const pt = 10, pb = Math.max(pt + 40, (info ? info.offsetTop : h) - 10);
    const { yTop, r: R } = o.cur.env, vTop = yTop * C + R * S, vBot = -R * S;
    // Album scenes may let the edge of the floor disc go past the sides (the cat never reaches it): closer, bigger cat.
    let k = Math.max((vTop - vBot) / (pb - pt), (o.cur.fixed ? 1.75 : 2.08) * R / Math.max(1, w));
    // One size for most pieces, bigger cat (Mau, 16 dic 2026); only the tall or wide ones get their own, smaller fit.
    if (o.cur.fixed) k = Math.max(k, 3.6 / (pb - pt), 2.2 / Math.max(1, w));
    // Room to spare (tall phones, low pieces): the scene sits in the middle of it, not on the floor of the stage.
    const spare = Math.max(0, (pb - pt) - (vTop - vBot) / k) / 2;
    const hh = k * h / 2, ww = k * w / 2, vC = vBot + k * (pb - spare - h / 2);
    Object.assign(cam, { left: -ww, right: ww, top: hh, bottom: -hh });
    const at = new THREE.Vector3(0, vC / C, 0);
    cam.position.copy(at).addScaledVector(DIR, 20); cam.lookAt(at); cam.updateProjectionMatrix();
  }
  let last = 0;
  function loop(now) {
    const dt = Math.max(0, Math.min(.05, (now - (last || now)) / 1000)); last = now; o.t += dt; o.idle += dt; o.hopT += dt;
    const s = o.cur;
    if (!o.drag) {
      o.yaw += o.vel * dt; o.vel *= Math.exp(-dt * 4);
      if (o.idle > 2.5 && !calm()) o.yaw += (s.sway + Math.sin(o.t * .5) * .3 - o.yaw) * (1 - Math.exp(-dt * 1.5));
    }
    pivot.rotation.y = o.yaw;
    s.tick?.(o.t, dt, o.yaw, calm() ? null : { t: o.hopT, k: o.hopK });
    frame();
    scene.overrideMaterial = o.locked ? silAll : null;
    calmBrush(() => r.render(scene, cam)); o.raf = requestAnimationFrame(loop);
  }
  // The scene on show is built for it (its own cat, its own piece): when it goes, it goes from the GPU too.
  // Without this, leafing through the album kept every piece and cat it had shown (16 pieces: 900 to 7,000 buffers).
  const drop = () => { if (!o.cur) return; pivot.remove(o.cur.obj); free(o.cur.obj); o.cur = null; };
  return {
    mount(box) { o.box = box; box.prepend(cv); },
    show(sc, locked) {
      drop();
      o.cur = sc; o.locked = locked; pivot.add(sc.obj);
      o.yaw = sc.sway; o.vel = 0; o.idle = 9; o.t = 0;
      floor.scale.setScalar(sc.env.r * .88);
      cancelAnimationFrame(o.raf); last = 0; o.raf = requestAnimationFrame(loop);
    },
    hop(k = 1) { o.hopT = 0; o.hopK = k; },
    stop() { cancelAnimationFrame(o.raf); drop(); },
  };
}
