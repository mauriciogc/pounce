// Two sheets from the cover (Mau, 15 dic 2026: «una cosa es el álbum… y otra cambiarle el traje y color»):
// the album (pieces won with a Centro, poses won with the record) and «Tu gato» (coats won with the record and
// accessories won with the centres gathered, to wear). A sheet from the bottom with the game's look; the cat stays
// in view above it and changes as you pick.
import { LIVE_NAMES } from './vivas.js';
import { POSES } from './cover.js';
import { COLORS, ACCS } from './wardrobe.js';

const fmt = n => n.toLocaleString('es-MX');
let el = null, tab = 'piezas', mode = 'album', G = null;

// ctx: { best, centres, intro, nameOf, won (Set of pieces), seen (Set), coat, acc, setCoat(id), setAcc(id), onClose() }
export function openAlbum(ctx, m = 'album') {
  G = ctx; mode = m;
  if (!el) {
    el = document.createElement('div'); el.className = 'album'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Álbum');
    el.innerHTML = `<div class="asheet"><header><h2></h2><button type="button" class="ax" aria-label="Cerrar">×</button></header>
      <nav><button type="button" data-tab="piezas">Piezas</button><button type="button" data-tab="poses">Poses</button></nav>
      <div class="abody"></div></div>`;
    document.getElementById('game').append(el);
    el.addEventListener('pointerdown', e => e.stopPropagation());
    el.addEventListener('click', e => {
      e.stopPropagation();
      const b = e.target.closest('button'); if (!b) { if (e.target === el) close(); return; }
      if (b.classList.contains('ax')) return close();
      if (b.dataset.tab) { tab = b.dataset.tab; draw(); return; }
      if (b.dataset.coat && !b.disabled) { G.coat = b.dataset.coat; G.setCoat(G.coat); draw(); }
      if (b.dataset.acc !== undefined && !b.disabled) { G.acc = b.dataset.acc || null; G.setAcc(G.acc); draw(); }
    });
    el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  }
  el.hidden = false; draw();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) el.querySelector('.asheet').animate([{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.23, 1, .32, 1)' });
  el.querySelector('.ax').focus({ preventScroll: true });
}
export const albumOpen = () => !!el && !el.hidden;
function close() { el.hidden = true; G.onClose?.(); }

function draw() {
  const title = mode === 'gato' ? 'Tu gato' : 'Álbum';
  el.querySelector('h2').textContent = title; el.setAttribute('aria-label', title);
  el.querySelector('nav').hidden = mode === 'gato';
  if (mode === 'gato') tab = 'gato'; else if (tab === 'gato') tab = 'piezas';
  for (const b of el.querySelectorAll('nav button')) b.classList.toggle('on', b.dataset.tab === tab);
  const body = el.querySelector('.abody');
  if (tab === 'piezas') {
    const n = G.intro.filter(k => G.won.has(k)).length;
    body.innerHTML = `<p class="alead">${n} de ${G.intro.length}. Cae en el centro de una pieza para ganarla (hasta dos por partida).</p>
      <div class="acells">${G.intro.map(k => {
        const won = G.won.has(k), seen = G.seen.has(k), live = !!LIVE_NAMES[k];
        return `<div class="acell ${won ? 'won' : seen ? 'seen' : 'lock'}${live ? ' live' : ''}"><b>${won || seen ? G.nameOf(k) : '?'}</b><small>${won ? (live ? 'Con vida' : '') : seen ? 'Cae en su centro' : 'Aún no sale'}</small></div>`;
      }).join('')}</div>`;
  } else if (tab === 'poses') {
    body.innerHTML = `<p class="alead">Salen en la portada y cuando dejas al gato quieto un rato.</p>
      <div class="arows">${Object.values(POSES).map(p => { const ok = G.best >= p.unlock;
        return `<div class="arow ${ok ? 'won' : 'lock'}"><b>${p.name}</b><small>${ok ? 'Ganada' : `Récord ${fmt(p.unlock)}`}</small></div>`; }).join('')}</div>`;
  } else {
    body.innerHTML = `<h3>Color</h3><div class="aswatches">${COLORS.map(c => { const ok = G.best >= c.need;
        return `<button type="button" data-coat="${c.id}" class="${G.coat === c.id ? 'on' : ''}" ${ok ? '' : 'disabled'}><i style="background:${c.sw}"></i><b>${c.name}</b><small>${ok ? '' : `Récord ${fmt(c.need)}`}</small></button>`; }).join('')}</div>
      <h3>Accesorio <small>llevas ${fmt(G.centres)} centros</small></h3><div class="aswatches">
        <button type="button" data-acc="" class="${!G.acc ? 'on' : ''}"><i class="none"></i><b>Ninguno</b><small></small></button>
        ${ACCS.map(a => { const ok = G.centres >= a.need;
          return `<button type="button" data-acc="${a.id}" class="${G.acc === a.id ? 'on' : ''}" ${ok ? '' : 'disabled'}><i class="acc-${a.id}"></i><b>${a.name}</b><small>${ok ? '' : `${fmt(a.need)} centros`}</small></button>`; }).join('')}</div>`;
  }
}
