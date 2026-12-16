// The Lab window (test mode only, as PipoLab in pipo): a plain white tool on the right that does not block the game.
// Tabs: Partida (which living piece and from which points, start now, out of tests), Bot (plays many games and
// says where it falls) and Objetos (when each living piece shows up, try one). Open or closed and the tab are
// kept in jump-lab-open; the choices in jump-lab (game.js); the last bot run in jump-lab-bot.
import { LIVE_NAMES } from './vivas.js';
import { POSES } from './cover.js';

const OPEN = 'jump-lab-open', BOT = 'jump-lab-bot';
const get = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const TABS = [['partida', 'Partida'], ['portada', 'Portada'], ['bot', 'Bot'], ['objetos', 'Objetos']];

export function mount(G) {
  if (!document.querySelector('link[href$="css/lab.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../css/lab.css', import.meta.url).href; document.head.append(l); }
  const el = document.createElement('div'); el.className = 'lab-panel'; el.hidden = true;
  el.innerHTML = `<header><nav>${TABS.map(([k, t]) => `<button type="button" data-tab="${k}">${t}</button>`).join('')}</nav><button type="button" data-x aria-label="Cerrar">×</button></header><div class="lab-body"></div>`;
  document.getElementById('game').append(el);
  // The window is a tool: touches on it never reach the game.
  for (const ev of ['pointerdown', 'pointerup']) el.addEventListener(ev, e => e.stopPropagation());
  const body = el.querySelector('.lab-body');
  let tab = get(OPEN, {}).tab || 'partida', run = null, last = get(BOT, null);
  const save = () => put(OPEN, { open: !el.hidden, tab });

  const chips = (items, on, pick) => `<div class="lab-row">${items.map(([k, t]) => `<button type="button" data-${pick}="${k}" class="${on(k) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  function draw() {
    for (const b of el.querySelectorAll('nav button')) b.classList.toggle('on', b.dataset.tab === tab);
    const set = G.labSet;
    if (tab === 'partida') {
      body.innerHTML = `
        <section><h4>Pieza con vida</h4>${chips([['', 'Normal'], ...Object.entries(LIVE_NAMES)], k => (set.piece ?? '') === k, 'piece')}
          <p class="lab-info">Con una pieza elegida, sale una de cada dos.</p></section>
        <section><h4>Empezar en</h4>${chips([[0, 'Inicio'], ...G.intro.map((k, i) => [Math.max(0, i * G.INTRO_EVERY - 2), k]).filter(([, k]) => LIVE_NAMES[k]).map(([n, k]) => [n, LIVE_NAMES[k]])], k => +k === set.from, 'from')}
          <p class="lab-info">Arranca justo antes de que entre esa pieza, con todas las anteriores.</p></section>
        <section><div class="lab-row"><button type="button" class="go" data-act="start">Empezar ya</button></div>
          <p class="lab-info">Lo que elijas se usa desde la siguiente partida. En pruebas no se guardan récords.</p></section>
        <section><h4>Salir</h4><div class="lab-row"><button type="button" data-act="off">Salir de pruebas</button></div></section>`;
    } else if (tab === 'portada') {
      const list = Object.entries(POSES);
      body.innerHTML = `
        <section><h4>Premios</h4>${chips([['0', 'Lo que llevo'], ['1', 'Todo ganado']], k => !!+k === !!G.labSet.all, 'all')}
          <div class="lab-row" style="margin-top:6px"><button type="button" class="go" data-act="home">Ir a Inicio</button></div>
          <p class="lab-info">Con «Todo ganado» tienes todas las piezas, poses, colores y accesorios para ver el Álbum y Tu gato. No toca tu progreso: al salir de pruebas vuelve a lo que llevas.</p></section>
        <section><h4>Tu progreso de verdad</h4>
          <p class="lab-info">Ahora: récord ${get('jump-best', 0).toLocaleString('es-MX')}, ${get('jump-centres', 0).toLocaleString('es-MX')} centros, ${get('jump-pieces', []).length} de ${G.intro.length} piezas.</p>
          <p class="lab-info" style="margin-top:6px">Récord</p>${chips([[0, '0'], [300, '300'], [1000, '1,000'], [2500, '2,500'], [6000, '6,000']], () => false, 'pbest')}
          <p class="lab-info" style="margin-top:6px">Centros juntados</p>${chips([[0, '0'], [25, '25'], [100, '100'], [300, '300'], [500, '500']], () => false, 'pcen')}
          <p class="lab-info" style="margin-top:6px">Piezas ganadas (en orden)</p>${chips([[0, '0'], [5, '5'], [10, '10'], [G.intro.length, 'Todas']], () => false, 'ppie')}
          <div class="lab-row" style="margin-top:8px"><button type="button" data-act="wipe">Empezar desde 0</button></div>
          <p class="lab-info">Esto sí cambia lo que llevas (para probar como jugador nuevo o con ciertos premios) y recarga. Para jugar con eso, sal de pruebas: en pruebas no se gana nada.</p></section>
        <section><h4>Ver la portada</h4>${chips(list.map(([k, p]) => [k, p.name]), () => false, 'cover')}
          <p class="lab-info">Como al abrir el juego. Afuera de pruebas sale una al azar de las ganadas.</p></section>
        <section><h4>Pose de espera ya</h4>${chips(list.map(([k, p]) => [k, p.name]), () => false, 'wait')}
          <p class="lab-info">En el juego la hace sola si dejas al gato quieto 3 a 4 minutos en una pieza normal. Aquí, ahora (con el gato quieto).</p></section>
        <section><h4>Cuándo se ganan</h4><ul class="lab-when">${list.map(([, p]) => `<li><b>${p.unlock}</b><span>${p.name}</span></li>`).join('')}</ul>
          <p class="lab-info">Con el récord. Las de 0 se tienen desde el principio.</p></section>`;
    } else if (tab === 'bot') {
      const o = get(BOT + '-set', { skill: 'normal', total: 100, speed: 40 });
      const sel = (id, opts, v) => `<select data-set="${id}">${opts.map(([k, t]) => `<option value="${k}"${String(k) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
      body.innerHTML = `
        <section><h4>Bot</h4><p class="lab-info" style="margin-top:0">Juega solo con la pieza y los puntos de Partida y cuenta dónde se cae.</p>
          <div class="lab-grid">
            <label>Jugador${sel('skill', [['bueno', 'Bueno'], ['normal', 'Normal'], ['novato', 'Novato']], o.skill)}</label>
            <label>Partidas${sel('total', [[20, '20'], [100, '100'], [300, '300']], o.total)}</label>
            <label>Velocidad${sel('speed', [[1, 'x1'], [10, 'x10'], [40, 'x40'], [80, 'x80']], o.speed)}</label>
          </div>
          <div class="lab-row" style="margin-top:8px">${run ? `<button type="button" class="stop" data-act="stop">Parar · ${run.played} de ${run.total}</button>` : '<button type="button" class="go" data-act="bot">Que juegue el bot</button>'}
          ${last && !run ? '<button type="button" data-act="copy">Copiar resultados</button>' : ''}</div></section>
        <section class="lab-res"></section>`;
      if (last) import('./bot.js').then(({ report }) => { const box = body.querySelector('.lab-res'); if (box) box.innerHTML = report(last).html; });
    } else {
      body.innerHTML = `
        <section><h4>Cuándo entran en el juego</h4>
          <ul class="lab-when">${G.intro.map((k, i) => `<li><b>${i * G.INTRO_EVERY + 1}</b><span>${G.nameOf(k)}</span>${LIVE_NAMES[k] ? `<button type="button" data-try="${k}">Probar</button>` : ''}</li>`).join('')}</ul>
          <p class="lab-info">El número es la pieza de la partida en que entra (una nueva cada ${G.INTRO_EVERY}, con el aviso «Nuevo»). Las de vida salen una cada 7 u 8 piezas normales. «Probar» empieza una partida donde sale una de cada dos.</p></section>`;
    }
  }

  el.addEventListener('change', e => {
    const s = e.target.dataset.set; if (!s) return;
    const o = get(BOT + '-set', { skill: 'normal', total: 100, speed: 40 }); o[s] = s === 'skill' ? e.target.value : +e.target.value; put(BOT + '-set', o);
    if (s === 'speed' && run) G.speed = o.speed;
  });
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.tab) { tab = d.tab; save(); draw(); return; }
    if ('x' in d) { close(); return; }
    if ('piece' in d) { G.labSet = { ...G.labSet, piece: d.piece || null }; draw(); return; }
    if ('from' in d) { G.labSet = { ...G.labSet, from: +d.from }; draw(); return; }
    if (d.cover) { G.cover(d.cover); return; }
    if (d.wait) { G.waitNow(d.wait); return; }
    if (d.try) { G.labSet = { ...G.labSet, piece: d.try }; G.restart(); tab = 'partida'; save(); draw(); return; }
    if (d.all !== undefined) { G.labSet = { ...G.labSet, all: !!+d.all }; draw(); return; }
    if (d.act === 'home') { G.home(); return; }
    // Real progress (Mau, 15 dic 2026: «que me permita comenzar desde 0 todo, o ya con ciertos puntos y centros o piezas»).
    if (d.pbest !== undefined) { put('jump-best', +d.pbest); location.reload(); return; }
    if (d.pcen !== undefined) { put('jump-centres', +d.pcen); location.reload(); return; }
    if (d.ppie !== undefined) { const k = G.intro.slice(0, +d.ppie); put('jump-pieces', k); put('jump-seen', [...new Set([...get('jump-seen', []), ...k])]); location.reload(); return; }
    if (d.act === 'wipe') {
      if (!confirm('¿Borrar récord, centros, piezas, colores y accesorios? Tu configuración del Lab se queda.')) return;
      for (const k of ['jump-best', 'jump-seen', 'jump-pieces', 'jump-centres', 'jump-coat', 'jump-acc', 'jump-viewed']) localStorage.removeItem(k);
      location.reload(); return;
    }
    if (d.act === 'start') { G.lab = { ...G.labSet }; G.restart(); return; }
    if (d.act === 'off') { G.off(); return; }
    if (d.act === 'bot') { startRun(); return; }
    if (d.act === 'stop') { run?.stop(); return; }
    if (d.act === 'copy') import('./bot.js').then(({ report }) => navigator.clipboard?.writeText(report(last).text)).then(() => { b.textContent = 'Copiado'; }, () => { b.textContent = 'No se pudo copiar'; });
  });

  async function startRun() {
    const { startBot } = await import('./bot.js');
    const o = get(BOT + '-set', { skill: 'normal', total: 100, speed: 40 }), set = G.labSet, wasMuted = G.muted;
    G.muted = true; G.bot(true);
    const ctl = startBot(G, { ...o, piece: set.piece, from: set.from }, {
      onProgress: r => { run.played = r.played; if (tab === 'bot' && !el.hidden) { const s = body.querySelector('[data-act="stop"]'); if (s) s.textContent = `Parar · ${r.played} de ${r.total}`; } },
      onDone: r => { run = null; G.bot(false); G.muted = wasMuted; if (r.played) { last = { skill: r.skill, piece: r.piece, total: r.total, played: r.played, games: r.games, seen: r.seen }; put(BOT, last); } tab = 'bot'; open(); },
    });
    run = { played: 0, total: o.total, stop: ctl.stop };
    draw();
  }
  function open() { el.hidden = false; save(); draw(); }
  function close() { el.hidden = true; save(); }
  return {
    open, close,
    toggle: () => (el.hidden ? open() : close()),
    restore: () => { if (get(OPEN, {}).open) open(); },
    stopBot: () => run?.stop(),
  };
}
