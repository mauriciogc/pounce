// The Lab window (test mode only, as PipoLab in pipo): a plain white tool on the right that does not block the game.
// Tabs: Partida (which living piece and from which points, start now, out of tests), Bot (plays many games and
// says where it falls) and Objetos (when each living piece shows up, try one). Open or closed and the tab are
// kept in jump-lab-open; the choices in jump-lab (game.js); the last bot run in jump-lab-bot.
import { LIVE_NAMES } from './vivas.js';
import { POSES } from './cover.js';

const OPEN = 'jump-lab-open', BOT = 'jump-lab-bot';
const get = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const TABS = [['partida', 'Partida'], ['registro', 'Registro'], ['portada', 'Portada'], ['bot', 'Bot'], ['objetos', 'Objetos']];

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

  const kv = (title, rows) => `<section><h4>${title}</h4><dl class="lab-kv">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></section>`;
  const sel = (id, opts, v) => `<select data-set="${id}">${opts.map(([k, t]) => `<option value="${k}"${String(k) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  const chips = (items, on, pick) => `<div class="lab-row">${items.map(([k, t]) => `<button type="button" data-${pick}="${k}" class="${on(k) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  function draw() {
    for (const b of el.querySelectorAll('nav button')) b.classList.toggle('on', b.dataset.tab === tab);
    const set = G.labSet;
    if (tab === 'partida') {
      // Distilled (impeccable, 16 dic 2026: «demasiados botones… no se lee bien»): what this game is, at a glance;
      // what to try in two lists and one main button; play it again; leave tests. Like pipo's Partida.
      const now = G.lab || {}, live = Object.entries(LIVE_NAMES);
      const starts = [[0, 'Desde el inicio'], ...G.intro.map((k, i) => [Math.max(0, i * G.INTRO_EVERY - 2), k]).filter(([, k]) => LIVE_NAMES[k]).map(([n, k]) => [n, `Antes de ${LIVE_NAMES[k].toLowerCase()} (pieza ${n + 2})`])];
      const startName = n => (starts.find(([k]) => +k === +n) || [0, `Pieza ${n}`])[1];
      body.innerHTML = `
        ${kv('Esta partida', [['Semilla', G.seed], ['Modo', G.mode === 'experto' ? 'Experto' : 'Normal'], ['Pieza con vida', now.piece ? LIVE_NAMES[now.piece] : 'Normal'], ['Empieza', startName(now.from || 0)], ['Saltos', G.log?.jumps.length || 0], ['Puntos', G.score.toLocaleString('es-MX')]])}
        <section><h4>Probar</h4>
          <label class="lab-field">Modo${sel('mode', [['normal', 'Normal'], ['experto', 'Experto']], G.mode)}</label>
          <label class="lab-field">Pieza con vida${sel('piece', [['', 'Normal (como el juego)'], ...live], set.piece ?? '')}</label>
          <label class="lab-field">Empezar${sel('from', starts, set.from ?? 0)}</label>
          <button type="button" class="go wide" data-act="start">Empezar ya</button>
          <p class="lab-info">Con una pieza elegida sale una de cada dos.</p></section>
        <section><h4>Volver a jugarla</h4><div class="lab-two"><button type="button" data-act="again">Misma semilla</button><button type="button" data-act="fresh">Semilla nueva</button></div></section>
        <section><h4>Modo pruebas</h4><button type="button" class="stop wide" data-act="off">Salir de pruebas</button>
          <p class="lab-info">Al salir vuelves a tu avance de verdad, tal como lo dejaste.</p></section>`;
    } else if (tab === 'registro') {
      // Each game's seed and jumps (jump-log, the last 20). Same seed + same progress and Lab choices = same course.
      const games = get('jump-log', []), when = t => new Date(t).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      body.innerHTML = `
        <section><h4>Esta partida</h4><p class="lab-info" style="margin-top:0">Semilla <b>${G.seed}</b> · ${G.log?.jumps.length || 0} saltos</p>
          <div class="lab-row"><button type="button" data-act="again">Otra vez igual</button><button type="button" data-act="seed">Usar una semilla…</button></div>
          <p class="lab-info">La semilla decide el recorrido: qué piezas, hacia dónde y a qué distancia. Con la misma semilla, el mismo progreso y lo mismo elegido en Partida, sale el mismo recorrido.</p></section>
        <section><h4>Últimas partidas</h4>${games.length ? `<ul class="lab-log">${games.map((g, i) => `<li><div><b>${g.score.toLocaleString('es-MX')}</b> <span>${when(g.at)}${g.test ? ' · prueba' : ''}</span></div>
            <div class="lab-info">${g.jumps.length} saltos · ${g.centres} centro${g.centres === 1 ? '' : 's'}${g.combo > 1 ? ` · combo x${g.combo}` : ""} · ${g.end?.why || 'Sin terminar'}${g.end?.on ? ` (${G.nameOf(g.end.on)})` : ''}</div>
            <div class="lab-row"><button type="button" data-replay="${g.seed}">Jugar igual</button><button type="button" data-copylog="${i}">Copiar</button></div></li>`).join('')}</ul>`
          : '<p class="lab-info" style="margin-top:0">Todavía no hay: termina una partida.</p>'}
          <p class="lab-info">Se guardan las últimas 20 (las del bot no). «Copiar» da cada salto: de qué pieza a cuál, cuánto lo mantuviste, a qué distancia del centro cayó y los puntos.</p></section>`;
    } else if (tab === 'portada') {
      // Test progress is its own copy: nothing here touches the real one (Mau, 16 dic 2026).
      const list = Object.entries(POSES), P = k => G.prog(k), nPieces = (P('jump-pieces') || []).length;
      const pick = get('jump-lab-pose', list[0][0]);
      body.innerHTML = `
        <section><h4>Premios</h4><div class="lab-two">${['0', '1'].map(k => `<button type="button" data-all="${k}" class="${!!+k === !!G.labSet.all ? 'on' : ''}">${+k ? 'Todo ganado' : 'Lo que llevo'}</button>`).join('')}</div>
          <button type="button" class="go wide" data-act="home">Ir a Inicio</button>
          <p class="lab-info">«Todo ganado» abre todo el Álbum y Tu gato para verlos; no cambia nada.</p></section>
        ${kv('Avance de prueba', [['Récord', (P('jump-best') || 0).toLocaleString('es-MX')], ['Centros', (P('jump-centres') || 0).toLocaleString('es-MX')], ['Piezas', `${nPieces} de ${G.intro.length}`]])}
        <section>
          <div class="lab-grid">
            <label>Récord${sel('pbest', [['', '—'], [0, '0'], [300, '300'], [1000, '1,000'], [2500, '2,500'], [6000, '6,000']], '')}</label>
            <label>Centros${sel('pcen', [['', '—'], [0, '0'], [25, '25'], [100, '100'], [300, '300'], [1000, '1,000']], '')}</label>
            <label>Piezas${sel('ppie', [['', '—'], [0, '0'], [5, '5'], [10, '10'], [G.intro.length, 'Todas']], '')}</label>
          </div>
          <div class="lab-two"><button type="button" data-act="zero">Desde 0</button><button type="button" data-act="copyreal">Copiar el real</button></div>
          <p class="lab-info">Es una copia solo para pruebas: aquí ganas y reinicias sin tocar tu avance de verdad. Al cambiar algo empieza otra partida.</p></section>
        <section><h4>Poses</h4>
          <label class="lab-field">Pose${sel('pose', list.map(([k, p]) => [k, `${p.name} · ${p.by.best === 0 ? 'de inicio' : p.by.best ? `récord ${p.by.best.toLocaleString('es-MX')}` : p.by.xbest ? `Experto ${p.by.xbest}` : p.by.centres ? `${p.by.centres} centros` : `pieza: ${G.nameOf ? G.nameOf(p.by.piece) : p.by.piece}`}`]), pick)}</label>
          <div class="lab-two"><button type="button" data-act="cover">Ver en la portada</button><button type="button" data-act="wait">Hacerla ya</button></div>
          <p class="lab-info">«Hacerla ya»: la de espera, con el gato quieto en una pieza.</p></section>`;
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
          <p class="lab-info">El número es la pieza de la partida en que entra (una nueva cada ${G.INTRO_EVERY}, con el aviso «Nuevo»). Las de vida salen una cada 3 o 4 piezas normales. «Probar» empieza una partida donde sale una de cada dos.</p></section>`;
    }
  }

  el.addEventListener('change', e => {
    const s = e.target.dataset.set; if (!s) return;
    const v = e.target.value;
    if (s === 'mode') { G.setMode(v); draw(); return; }
    if (s === 'piece') { G.labSet = { ...G.labSet, piece: v || null }; return; }
    if (s === 'from') { G.labSet = { ...G.labSet, from: +v }; return; }
    if (s === 'pose') { put('jump-lab-pose', v); return; }
    if (/^p(best|cen|pie)$/.test(s) && v === '') return;
    if (s === 'pbest') { G.setProg('jump-best', +v); draw(); return; }
    if (s === 'pcen') { G.setProg('jump-centres', +v); draw(); return; }
    if (s === 'ppie') { const k = G.intro.slice(0, +v); put('jump-test:seen', [...new Set([...(G.prog('jump-seen') || []), ...k])]); G.setProg('jump-pieces', k); draw(); return; }
    const o = get(BOT + '-set', { skill: 'normal', total: 100, speed: 40 }); o[s] = s === 'skill' ? e.target.value : +e.target.value; put(BOT + '-set', o);
    if (s === 'speed' && run) G.speed = o.speed;
  });
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.tab) { tab = d.tab; save(); draw(); return; }
    if ('x' in d) { close(); return; }
    if (d.try) { G.labSet = { ...G.labSet, piece: d.try }; G.restart(); tab = 'partida'; save(); draw(); return; }
    if (d.all !== undefined) { G.labSet = { ...G.labSet, all: !!+d.all }; draw(); return; }
    if (d.act === 'home') { G.home(); return; }
    if (d.act === 'again') { G.playSeed(G.seed); draw(); return; }
    if (d.act === 'seed') { const v = prompt('Semilla (un número)'); if (v && /^\d+$/.test(v.trim())) { G.playSeed(+v.trim()); draw(); } return; }
    if (d.replay) { G.playSeed(+d.replay); return; }
    if (d.copylog !== undefined) { const g = get('jump-log', [])[+d.copylog]; navigator.clipboard?.writeText(logText(g, G.nameOf)).then(() => { b.textContent = 'Copiado'; }, () => { b.textContent = 'No se pudo copiar'; }); return; }
    if (d.act === 'cover') { G.cover(get('jump-lab-pose', Object.keys(POSES)[0])); return; }
    if (d.act === 'wait') { G.waitNow(get('jump-lab-pose', Object.keys(POSES)[0])); return; }
    if (d.act === 'zero') { G.testProgress('zero'); draw(); return; }
    if (d.act === 'copyreal') { G.testProgress('copy'); draw(); return; }
    if (d.act === 'fresh') { G.restart(); draw(); return; }
    if (d.act === 'start') { G.lab = { ...G.labSet }; G.restart(); draw(); return; }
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

// One game's log as plain text, a jump per line.
const RES = { centro: 'Centro', bien: 'Bien', orilla: 'Orilla', misma: 'En la misma', 'cayó': 'Se cayó' };
function logText(g, nameOf) {
  const head = `Partida ${new Date(g.at).toLocaleString('es-MX')} · semilla ${g.seed}${g.test ? ' · prueba' : ''}${g.piece ? ` · pieza ${nameOf(g.piece)}` : ''}${g.from ? ` · desde la pieza ${g.from}` : ''}`;
  const sum = `${g.score} puntos · ${g.jumps.length} saltos · ${g.centres} centro${g.centres === 1 ? '' : 's'}${g.combo > 1 ? ` · combo x${g.combo}` : ""} · ${g.end?.why || 'sin terminar'}`;
  const rows = g.jumps.map(j => [j.n, `${nameOf(j.from)} > ${nameOf(j.to)}`, j.by === 'tú' ? `${j.hold} ms` : `lo lanzó ${nameOf(j.by)}`, `${j.dist} m`, RES[j.res] || '?', j.d != null ? `a ${j.d} del centro` : `${j.over > 0 ? '+' : ''}${j.over}`, j.pts ? `+${j.pts}${j.combo > 1 ? ` x${j.combo}` : ''}` : ''].join('\t'));
  return [head, sum, '', ['#', 'Salto', 'Presión', 'Distancia', 'Resultado', 'Dónde', 'Puntos'].join('\t'), ...rows].join('\n');
}
