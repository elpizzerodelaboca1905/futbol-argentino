{
/* ===== Interfaz ===== */
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const U = E.U, KEY = 'fa26-v1';
let P = { clubs: {}, scns: {}, save: null, manual: { ext: {}, comp: {}, qual: {} } };
const ST = { mode: 'club', view: 'club', sub: 'fecha', f: { q: '', prov: '', div: '', reg: '' }, scn: 'base', pick: null, confirmNew: false, tdiv: null, cup: null, ed: null, dbtab: 'ver', last: null, ce: null, csvMsg: '', jsonMsg: '', del: null, cq: '', prev: null, busy: false };
let BASE, DB;

const SCOPES = ['nacional', 'CONMEBOL', 'FIFA', 'UEFA', 'CONCACAF'];
const EXTKEYS = { UCL: 'UEFA Champions League', CONCACAF: 'Copa de Campeones Concacaf', AAP: 'Copa África-Asia-Pacífico', AFC: 'Champions de Asia', CAF: 'Champions de África', OFC: 'Champions de Oceanía' };
const SRC_T = { div_all: 'Todos los clubes de una división', div_rand: 'Sorteo dentro de una división', div_pos: 'Posición en tabla anual', div_champ: 'Campeón de liga', cup_champ: 'Campeón de copa', ext_league: 'Liga extranjera (simulada o manual)', ext_champ: 'Campeón continental externo', ranking: 'Ranking de varias temporadas', cycle: 'Campeones del ciclo (copa del juego)', cycle_ext: 'Campeones del ciclo (externo)', host: 'Anfitrión', inv: 'Invitación', manual: 'Selección manual' };
const EXPECT = { lpf: 30, pn: 36, b: 22, c: 28, prom: 17, fa: 37 };

function persist() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { } }
function allScns() { const o = { base: BASE }; Object.values(P.scns).forEach(s => { o[s.id] = s; }); return o; }
function hist() {
  const h = U.clone(DATA.HIST);
  Object.entries(P.manual.ext).forEach(([k, v]) => { h.ext[k] = Object.assign(h.ext[k] || {}, v); });
  Object.entries(P.manual.comp).forEach(([k, v]) => { h.comp[k] = Object.assign(h.comp[k] || {}, v); });
  return h;
}
function start(d) {
  const b = E.baseScenario(); BASE = b.scenario;
  try { const raw = localStorage.getItem(KEY); if (raw) P = Object.assign(P, JSON.parse(raw)); } catch (e) { }
  if (d && d.P) P = d.P;
  if (d && d.view) { ST.view = d.view; ST.sub = d.sub || 'fecha'; }
  DB = { clubs: Object.assign({}, b.clubs, P.clubs), hist: hist() };
  E.init(DB); loadLocal();
  if (P.save && !(d && d.view)) ST.view = 'car';
  window.claude && window.claude.hot && window.claude.hot.snapshot && window.claude.hot.snapshot(() => ({ P, view: ST.view, sub: ST.sub }));
  render();
}

/* ---------- helpers ---------- */
function crest(id, sz) {
  sz = sz || 32; const c = DB.clubs[id];
  if (!c) return `<span class="crest" style="width:${sz}px;height:${sz}px;background:var(--line)">?</span>`;
  const st = `width:${sz}px;height:${sz}px;background:${esc(c.c1)};color:${esc(c.c2)};font-size:${Math.max(9, Math.round(sz * .32))}px`;
  return c.crest ? `<span class="crest" style="${st}"><img alt="" src="${esc(c.crest)}"></span>` : `<span class="crest" style="${st}" aria-hidden="true">${esc(c.short)}</span>`;
}
const cn = id => id && DB.clubs[id] ? DB.clubs[id].name : (id ? id : 'Pendiente');
const opt = (v, l, sel) => `<option value="${esc(v)}"${String(v) === String(sel) ? ' selected' : ''}>${esc(l)}</option>`;
const opts = (list, sel) => list.map(x => Array.isArray(x) ? opt(x[0], x[1], sel) : opt(x, x, sel)).join('');
const divOpts = (w, sel, none) => (none ? opt('', none, sel) : '') + w.divs.map(d => opt(d.id, d.name, sel)).join('');
const score = m => m.g ? `${m.g[0]}-${m.g[1]}${m.pen ? ` (${m.pen[0]}-${m.pen[1]} pen.)` : ''}` : '–';
function clubSelect(attrs, sel, filter) {
  const list = Object.values(DB.clubs).filter(filter || (() => true)).sort((a, b) => a.name.localeCompare(b.name));
  return `<select ${attrs}>${opt('', 'Elegí un club…', sel)}${list.map(c => opt(c.id, c.name + (c.country !== 'ARG' ? ' (' + c.country + ')' : ''), sel)).join('')}</select>`;
}

/* ---------- render ---------- */
function render() {
  document.querySelectorAll('#nav button').forEach(b => b.setAttribute('aria-current', b.dataset.v === ST.view));
  const v = { club: vClub, car: vCar, ed: vEd, db: vDb, map: vMap }[ST.view] || vClub;
  $('#app').innerHTML = v();
}

/* ---------- 1. Selección de club ---------- */
function clubIndex(scn) { const m = {}; scn.divs.forEach(d => E.clubsOf(scn, d.id).forEach(id => { m[id] = d; })); return m; }
const MODES = {
  club: { name: 'Presidente de club', icon: '🏟️', club: true, edit: false, desc: 'Elegís un club y lo llevás a Primera. Las reglas las pone la AFA: vos jugás con lo que hay.' },
  afa: { name: 'Presidente de AFA', icon: '🏛️', club: false, edit: true, desc: 'No tenés club: gobernás todo el fútbol argentino. Entre temporada y temporada cambiás reglas, copas y divisiones.' },
  chiqui: { name: 'Modo Chiqui Tapia', icon: '🤝', club: true, edit: true, desc: 'Las dos cosas a la vez: presidís tu club y también la AFA. Vos escribís las reglas del torneo que jugás.' }
};
const modeOf = s => (s && MODES[s.mode]) ? s.mode : 'chiqui'; // partidas viejas: tenían club y editor
const canEdit = () => !P.save || (MODES[modeOf(P.save)].edit && !P.save.depuesto);
const asamblea = () => ST.ed && ST.ed.mode === 'queue' && P.save && modeOf(P.save) !== 'club';
function modeTag(m) { return `<span class="tag ${m === 'chiqui' ? 'o' : m === 'afa' ? 'g' : ''}">${MODES[m].icon} ${esc(MODES[m].name)}</span>`; }
function afaCrest(sz) { return `<span class="crest" style="width:${sz}px;height:${sz}px;background:#4fb3e8;color:#fff;font-size:${Math.round(sz * .3)}px" aria-hidden="true">AFA</span>`; }
const CAM_TXT = {
  metro: 'Clubes afiliados directamente a AFA, casi todos de Capital y el conurbano. Suben por Promocional, C y B.',
  interior: 'Clubes afiliados a su liga local (Liga Cordobesa, Liga de Laboulaye…). Suben por el Regional y el Federal A.'
};
function stepBtn(scn, d, label) {
  const n = E.clubsOf(scn, d.id).length;
  return `<button class="step" data-a="fdivPick" data-v="${esc(d.id)}"><b>${esc(label || d.name)}</b><span class="mut">${n} clubes</span></button>`;
}
function pyramid(scn) {
  const cols = { tronco: [], metro: [], interior: [] };
  scn.divs.slice().sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)).forEach(d => cols[E.divColumn(scn, d)].push(d));
  const colHtml = k => {
    const plain = cols[k].filter(d => !d.regionKey), regs = cols[k].filter(d => d.regionKey);
    const regHtml = regs.length ? `<div class="step reg"><b>Regional Amateur</b><span class="mut">${regs.reduce((t, d) => t + E.clubsOf(scn, d.id).length, 0)} clubes en ${regs.length} regiones · elegí la tuya</span><div class="row" style="gap:6px;margin-top:6px">${regs.map(d => `<button class="btn sm" data-a="fdivPick" data-v="${esc(d.id)}">${esc(d.regionKey)}</button>`).join('')}</div></div>` : '';
    return plain.map(d => stepBtn(scn, d)).join('<span class="arr" aria-hidden="true">▲</span>') + (regHtml ? (plain.length ? '<span class="arr" aria-hidden="true">▲</span>' : '') + regHtml : '');
  };
  return `<div class="pyr">
    <div class="trunk">${cols.tronco.map(d => stepBtn(scn, d)).join('<span class="arr" aria-hidden="true">▲</span>')}</div>
    <div class="arr2" aria-hidden="true"><span>▲</span><span>▲</span></div>
    <div class="cols">${['metro', 'interior'].filter(k => cols[k].length).map(k => `<div class="col ${k}"><h3>${E.CAMINOS[k].name}</h3><p class="mut">${CAM_TXT[k]}</p>${colHtml(k)}</div>`).join('')}</div>
  </div>
  <details class="card" style="margin-top:12px"><summary>¿Por qué hay dos caminos?</summary><p>En la Argentina hay clubes <b>afiliados directamente a AFA</b> y clubes <b>afiliados a una liga local</b>, que a su vez está afiliada al Consejo Federal de AFA. Cada grupo tiene su propia escalera y las dos se juntan en la <b>Primera Nacional</b>. Por eso, si un club baja de la Primera Nacional, vuelve a su camino: los directos a la Primera B y los del interior al Federal A.</p><p class="mut">Un club no cambia de camino por subir: Talleres juega la Liga Profesional y sigue afiliado a la Liga Cordobesa.</p></details>`;
}
function ladderHtml(w, clubId) {
  const L = E.ladder(w, clubId); if (!L.cur) return '';
  const top = L.steps.length - 1, cam = L.camino ? E.CAMINOS[L.camino].name : '';
  const msg = top === 0 ? 'Ya estás en la cima: ahora, a ganarlo todo.' : `${top} ${top > 1 ? 'escalones' : 'escalón'} hasta ${esc(L.steps[top].name)}`;
  return `<div class="ladder"><div class="mut">${cam ? `<b>${cam}</b> · ` : ''}${msg}</div><ol>${L.steps.map((d, i) => `<li${i === 0 ? ' class="here"' : ''}>${esc(d.regionKey ? 'Regional · ' + d.regionKey : d.name)}</li>`).join('')}</ol></div>`;
}
function vClub() {
  const scns = allScns(), scn = scns[ST.scn] || BASE, idx = clubIndex(scn), f = ST.f;
  const ids = Object.keys(idx).filter(id => DB.clubs[id]);
  const provs = [...new Set(ids.map(id => DB.clubs[id].prov).filter(Boolean))].sort();
  const s = P.save, listing = f.q || f.div || f.prov || f.reg;
  const fd = f.div && E.divOf(scn, f.div);
  return `
  ${s ? `<div class="card row" style="margin-bottom:12px">${s.club ? crest(s.club, 40) : afaCrest(40)}<div style="flex:1"><b>Partida en curso:</b> ${s.club ? esc(cn(s.club)) + ' · ' : ''}temporada ${s.season} ${modeTag(modeOf(s))}</div><button class="btn p" data-a="go" data-v="car">Continuar</button></div>` : ''}
  <div class="titulo"><span class="logo xl" role="img" aria-label="Escudo de La Rosca Nostra: un sillón de presidente con el sol de mayo"></span><div><h1>La Rosca Nostra</h1><p class="mut">Elegí tu club, ganá votos y cambiá el fútbol argentino.</p><span class="cinta">Del potrero a Viamonte</span></div></div>
  <h2>¿Cómo querés jugar?</h2>
  <div class="grid g3 modes">${Object.entries(MODES).map(([k, m]) => `<button class="mode" data-a="mode" data-v="${k}" aria-pressed="${ST.mode === k}"><span class="ic" aria-hidden="true">${m.icon}</span><b>${esc(m.name)}</b><span class="mut">${esc(m.desc)}</span></button>`).join('')}</div>
  ${ST.mode === 'afa' ? vAfaStart(scns, scn) : `
  <h2 style="margin-top:20px">Elegí tu club y llevalo a Primera</h2>
  <p class="mut">Cualquier club real de 2026: de la Liga Profesional al Regional Amateur, y también los de las ligas locales. Arrancás en su división y subís escalón por escalón.${ST.mode === 'chiqui' ? ' Y como también presidís la AFA, entre temporadas podés cambiar las reglas.' : ''}</p>
  <div class="row" style="margin:12px 0"><input id="q" type="search" data-i="q" value="${esc(f.q)}" placeholder="Buscá tu club o tu ciudad (ej: Laboulaye)" aria-label="Buscar club o ciudad" style="flex:1;min-width:220px">${Object.keys(scns).length > 1 ? `<label class="f">Escenario<select data-c="scn">${Object.values(scns).map(x => opt(x.id, x.name, ST.scn)).join('')}</select></label>` : ''}</div>
  <div id="clist">${listing ? clubList(scn, idx) : pyramid(scn)}</div>
  <details class="card" style="margin-top:12px"${f.prov || f.reg ? ' open' : ''}><summary>Más filtros</summary><div class="fl" style="margin-top:8px">
    <label class="f">Provincia<select data-c="fprov">${opt('', 'Todas', f.prov)}${opts(provs, f.prov)}</select></label>
    <label class="f">Región<select data-c="freg">${opt('', 'Todas', f.reg)}${opts(['AMBA'].concat(DATA.REGIONS), f.reg)}</select></label>
    ${Object.keys(scns).length > 1 ? '' : `<label class="f">Escenario<select data-c="scn">${Object.values(scns).map(x => opt(x.id, x.name, ST.scn)).join('')}</select></label>`}
  </div></details>
  ${ST.pick ? `<div class="card pickbar">${crest(ST.pick, 48)}<div style="flex:1;min-width:0"><b>${esc(cn(ST.pick))}</b><div class="mut">${esc((idx[ST.pick] || {}).name || '')}</div>${idx[ST.pick] ? ladderHtml(scn, ST.pick) : ligaPick(scn, ST.pick)}</div><button class="btn p" data-a="start">${P.save && ST.confirmNew ? 'Sí, reemplazar la partida actual' : 'Empezar carrera'}</button></div>` : ''}`}`;
}
function ligaPick(scn, id) {
  const L = ligaOf(scn, id); if (!L) return '';
  const reg = scn.divs.find(d => d.regionKey === L.region) || {};
  return `<div class="ladder"><div class="mut"><b>Camino del interior</b> · arrancás en tu liga, con ${L.clubs.length} clubes</div><ol><li class="here">${esc(L.name)}</li><li>${esc(reg.regionKey ? 'Regional · ' + reg.regionKey : 'Regional Amateur')}</li><li>Federal A</li><li>Primera Nacional</li><li>Liga Profesional</li></ol></div>`;
}
function vAfaStart(scns, scn) {
  return `<h2 style="margin-top:20px">Asumí la presidencia de AFA</h2>
  <p class="mut">Arrancás en la temporada ${scn.season} con ${scn.divs.length} divisiones y ${scn.comps.length} copas. Cada temporada se simula sola; al terminar, aplicás ascensos y descensos y programás tus cambios para la temporada siguiente. Nada cambia a mitad de torneo.</p>
  ${Object.keys(scns).length > 1 ? `<label class="f" style="max-width:320px;margin:8px 0">Escenario de partida<select data-c="scn">${Object.values(scns).map(x => opt(x.id, x.name, ST.scn)).join('')}</select></label>` : ''}
  ${pyramid(scn)}
  <div class="card pickbar">${afaCrest(48)}<div style="flex:1;min-width:0"><b>Presidencia de AFA</b><div class="mut">${esc(scn.name)} · temporada ${scn.season}</div></div><button class="btn p" data-a="start">${P.save && ST.confirmNew ? 'Sí, reemplazar la partida actual' : 'Asumir la presidencia'}</button></div>`;
}
function clubList(scn, idx) {
  const f = ST.f, q = U.slug(f.q), fd = f.div && E.divOf(scn, f.div);
  if (!f.q && !f.div && !f.prov && !f.reg) return pyramid(scn);
  const ok = c => (!f.prov || c.prov === f.prov) && (!f.reg || c.region === f.reg);
  const list = Object.keys(idx).map(id => DB.clubs[id]).filter(c => c && hits(c, q) === 2 && ok(c) && (!f.div || idx[c.id].id === f.div))
    .sort((a, b) => idx[a.id].level - idx[b.id].level || a.name.localeCompare(b.name));
  let loc = '';
  if (q && !f.div) {
    if (!LOCAL || LOCAL === 'cargando') loc = '<p class="mut">Buscando también en las ligas locales…</p>';
    else if (LOCAL.ok) {
      const pool = Object.values(DB.clubs).filter(c => c.local && !idx[c.id] && ok(c)), full = pool.filter(c => hits(c, q) === 2), near = full.length || list.length ? [] : pool.filter(c => hits(c, q) === 1);
      const show = (full.length ? full : near).sort((a, b) => a.name.localeCompare(b.name)).slice(0, 60);
      if (show.length) loc = `<h3 style="margin:18px 0 4px">${full.length ? 'En ligas locales' : '¿Quisiste decir alguno de estos?'}</h3><p class="mut">Todavía no juegan torneos de AFA. Arrancás en tu liga: si salís campeón, jugás el Regional Amateur y de ahí para arriba.</p>
      <div class="grid g3">${show.map(c => `<button class="club" data-a="pick" data-id="${esc(c.id)}" aria-pressed="${ST.pick === c.id}">${crest(c.id, 40)}<span style="min-width:0"><b class="cl" style="display:block">${esc(c.name)}</b><span class="mut cl" style="display:block">${esc(c.city || 'Ciudad pendiente')}${c.prov ? ', ' + esc(c.prov) : ''}</span><span class="tag y">Liga local</span><span class="mut cl" style="display:block;font-size:12px">${esc(c.liga || '')}</span></span></button>`).join('')}</div>${full.length > 60 ? `<p class="mut">Y ${full.length - 60} más: escribí algo más preciso.</p>` : ''}`;
    }
  }
  const title = fd ? `<h3 style="margin:0">${esc(fd.name)}</h3><div class="mut">${E.rulesText(scn, fd).map(esc).join(' · ')}</div>` : '';
  return `<div class="row" style="margin-bottom:8px"><button class="btn sm" data-a="pyrBack">← Volver a la pirámide</button><div style="flex:1">${title}</div><span class="mut">${list.length ? list.length + " clubes" : ""}</span></div>${!list.length && loc ? '' : `<div class="grid g3">${list.map(c => `<button class="club" data-a="pick" data-id="${esc(c.id)}" aria-pressed="${ST.pick === c.id}">${crest(c.id, 40)}<span style="min-width:0"><b class="cl" style="display:block">${esc(c.name)}</b><span class="mut cl" style="display:block">${esc(c.city || 'Ciudad pendiente')}${c.prov ? ', ' + esc(c.prov) : ''}</span><span class="tag">${esc(idx[c.id].name)}</span>${c.liga ? `<span class="mut cl" style="display:block;font-size:12px">${esc(c.liga)}</span>` : ''}</span></button>`).join('') || '<p>No encontramos clubes de AFA ni del Regional con esos filtros.</p>'}</div>`}${loc}`;
}
// 2: todas las palabras de la búsqueda aparecen; 1: todas menos una (al menos dos); 0: no
function hits(c, q) {
  if (!q) return 2; const t = U.slug([c.name, c.short, c.city, c.liga, (c.alias || []).join(' ')].join(' ')), ws = q.split('-').filter(w => w.length > 1);
  if (!ws.length) return 2; const n = ws.filter(w => t.includes(w)).length;
  return n === ws.length ? 2 : ws.length >= 3 && n >= ws.length - 1 ? 1 : 0;
}
// Liga local del club elegido: la primera que tenga y sus clubes que no juegan torneos de AFA
function ligaOf(scn, id) {
  const c = DB.clubs[id]; if (!c || !c.local || !(c.ligas || []).length) return null;
  const k = c.ligas[0], inW = new Set([].concat(...scn.divs.map(d => E.clubsOf(scn, d.id))));
  const clubs = (LIGM[k] || []).map(x => DB.clubs[x]).filter(x => x && !inW.has(x.id));
  return { key: k, name: (LIGL[k] || [])[1] || 'Liga local', region: c.region, clubs };
}

/* ---------- 2. Carrera ---------- */
function vCar() {
  const s = P.save;
  if (!s) return `<h2>Sin partida</h2><p>Elegí cómo querés jugar para empezar.</p><button class="btn p" data-a="go" data-v="club">Ir al inicio</button>`;
  const d = E.userDiv(s), list = E.collect(s, true), mine = list.filter(x => x.m.h === s.club || x.m.a === s.club);
  const phase = s.phase === 'regular' ? `Fecha ${s.fecha + 1} de ${s.G}` : s.phase === 'post' ? 'Postemporada: finales, reducidos y copas' : 'Temporada terminada';
  const rev = Object.values(s.eds).filter(e => e.season === s.season && e.status === 'review');
  const next = mine[0], md = modeOf(s), edBtn = MODES[md].edit && !s.depuesto ? `<button class="btn s" data-a="edOpen">🏛️ Cambiar reglas para ${s.season + 1}</button>` : '';
  return `
  <section class="hero"><div class="in">
    <div class="row" style="align-items:flex-start">${s.club ? crest(s.club, 72) : afaCrest(72)}<div style="flex:1;min-width:0"><h2 style="margin:0">${s.club ? esc(cn(s.club)) : 'Presidencia de AFA'}</h2><div class="mut">${s.club ? esc(d ? d.name : 'Sin división') + ' · ' : ''}Temporada ${s.season} ${modeTag(md)}</div><div style="font:700 18px Outfit;margin-top:6px">${phase}</div>${s.club ? ladderHtml(s.world, s.club) : ''}</div></div>
    <div>${!s.club ? afaPanel(s) : next ? `<div class="mut">${esc(next.label)}</div><div class="vs">${crest(next.m.h, 48)}<span class="big">vs</span>${crest(next.m.a, 48)}<span>${esc(cn(next.m.h))}</span><span></span><span>${esc(cn(next.m.a))}</span></div>${mine.length > 1 ? `<div class="mut">y ${mine.length - 1} partido(s) más en esta fecha</div>` : ''}` : `<div class="mut">${s.phase === 'end' ? 'Aplicá ascensos y descensos para generar la próxima temporada.' : 'Tu club no juega en esta fecha.'}</div>`}</div>
    <div class="row" style="grid-column:1/-1">${s.phase === 'end' ? `<button class="btn p" data-a="endSeason">Terminar temporada y aplicar ascensos/descensos</button>` : s.club ? `<button class="btn p" data-a="play">${mine.length ? 'Jugar fecha' : 'Avanzar fecha'}</button><button class="btn" data-a="simF">Simular fecha</button><button class="btn" data-a="simNext">Hasta mi próximo partido</button><button class="btn" data-a="simAll">Simular temporada</button>` : `<button class="btn p" data-a="simAll">Simular temporada</button><button class="btn" data-a="simF">Simular fecha</button>`}${edBtn}</div>
  </div></section>
  ${rev.filter(e => e.entrants.some(x => x.club === s.club)).map(e => `<div class="warn">${esc(cn(s.club))} clasificó a ${esc(e.def.name)} ${e.season}. Revisá los clasificados y sus motivos antes de generar el fixture. <button class="btn sm s" data-a="cupOpen" data-id="${esc(e.id)}">Revisar</button></div>`).join('')}
  ${rev.filter(e => !e.entrants.some(x => x.club === s.club)).length ? `<p class="mut">${rev.filter(e => !e.entrants.some(x => x.club === s.club)).map(e => esc(e.def.name)).join(', ')}: clasificados listos para revisar en Copas. Se confirman solos cuando empieza su ventana.</p>` : ''}
  ${aprBar(s)}
  ${s.queue.length ? `<div class="warn">${s.queue.length} cambio(s) programado(s) para ${s.season + 1}: ${s.queue.map(o => esc(o.label || o.op)).join(' · ')}. ${MODES[md].edit ? '<button class="btn sm" data-a="edOpen">Ver en el editor</button>' : ''}</div>` : ''}
  <div class="tabs" role="tablist">${(s.club ? [['fecha', 'Fecha'], ['tabla', 'Tabla'], ['fixture', 'Fixture'], ['copas', 'Copas'], ['cal', 'Calendario'], ['hist', 'Historial']] : [['fecha', 'Fecha'], ['tabla', 'Tablas'], ['copas', 'Copas'], ['hist', 'Campeones y movimientos']]).map(([k, l]) => `<button class="btn sm" data-a="sub" data-v="${k}" aria-current="${ST.sub === k}">${l}</button>`).join('')}</div>
  ${({ fecha: sFecha, tabla: sTabla, fixture: sFixture, copas: sCopas, cal: sCal, hist: sHist }[ST.sub] || sFecha)()}`;
}
function aprBar(s) {
  if (modeOf(s) === 'club') return '';
  const g = E.aprGlobal(s), col = g >= 60 ? '#2f9e5b' : g >= 40 ? '#f2a530' : '#d9443a', face = g >= 60 ? '😀' : g >= 40 ? '😐' : '😠';
  const fl = ST.flash ? `<div class="warn okb">${esc(ST.flash)}</div>` : ''; ST.flash = null;
  if (s.depuesto) return fl + `<div class="warn err"><b>Ya no sos presidente de la AFA.</b> Perdiste el voto de confianza. Podés seguir mirando cómo sigue el fútbol argentino o empezar una partida nueva. <button class="btn sm" data-a="go" data-v="club">Nueva partida</button></div>`;
  return fl + `<div class="apr"><span>${face} Aprobación de los presidentes</span><span class="meter" role="meter" aria-valuenow="${g}" aria-valuemin="0" aria-valuemax="100" aria-label="Aprobación"><i style="width:${g}%;background:${col}"></i></span><b>${g}%</b>
  <button class="btn sm" data-a="sub" data-v="hist">Ver presidentes</button></div>
  ${s.mocion ? `<div class="warn err"><b>Moción de censura.</b> Los presidentes están en contra hace dos temporadas. Tenés que ganar un voto de confianza en la Asamblea para seguir. <button class="btn sm p" data-a="confianza">Pedir voto de confianza</button></div>`
    : s.crisis ? `<div class="warn">Crisis: con menos de 35% de aprobación, la Asamblea pide 2/3 para aprobar cambios. Si sigue así una temporada más, hay moción de censura.</div>` : ''}`;
}
function presCard(s) {
  if (modeOf(s) === 'club') return '';
  E.aprInit(s); const w = s.world, vs = E.voters(w).map(v => Object.assign({ a: s.apr[v.id] }, v)).sort((a, b) => a.a - b.a), dn = id => (E.divOf(w, id) || {}).name || id;
  const row = v => `<li>${esc(cn(v.id))} <span class="mut">(${esc(dn(v.div))}, ${v.w} voto${v.w > 1 ? 's' : ''})</span> <b>${v.a}%</b></li>`;
  return `<div class="card"><h3>Presidentes</h3><p class="mut">Votan los clubes AFA: Primera 3 votos, Nacional 2, B, C, Promocional y Federal A 1. Los del Regional no votan.</p>
  <h4>Los más enojados</h4><ul>${vs.slice(0, 6).map(row).join('')}</ul><h4>Los que más te apoyan</h4><ul>${vs.slice(-5).reverse().map(row).join('')}</ul>
  ${(s.votes || []).length ? `<h4>Últimas votaciones</h4><ul>${s.votes.slice(-6).reverse().map(v => `<li>${v.s}: ${v.decreto ? 'impuesto por decreto' : v.pass ? 'aprobado' : 'rechazado'} (${v.pct}% a favor)</li>`).join('')}</ul>` : ''}</div>`;
}
function voteCard(v, title) {
  const pct = Math.round(v.pct * 100), need = Math.round(v.need * 100), against = v.list.filter(x => !x.abst && !x.yes).sort((a, b) => b.w - a.w || a.s - b.s), favor = v.list.filter(x => x.yes).sort((a, b) => b.w - a.w || b.s - a.s);
  const li = x => `<li><b>${esc(cn(x.id))}</b> <span class="mut">(${x.w} voto${x.w > 1 ? 's' : ''}): ${esc(x.why)}</span></li>`;
  if (!v.nf && !v.na) return `<div class="card vote"><h3>🗳️ No hace falta votar</h3><p class="mut">El cambio no toca a ningún club con voto en la Asamblea (los clubes del Regional no votan): se aprueba solo.</p></div>`;
  return `<div class="card vote"><h3>🗳️ ${esc(title || 'Así votaría hoy la Asamblea')}</h3>
  <div class="vbar" aria-label="${pct}% a favor, necesitás ${need}%"><i style="width:${pct}%"></i><s style="left:${need}%"></s></div>
  <p><b>${pct}% a favor</b> · necesitás más de ${need}% ${v.pass ? '<span class="tag g">Se aprueba</span>' : '<span class="tag w">No alcanza</span>'}</p>
  <p class="mut">${v.nf} clubes a favor, ${v.na} en contra y ${v.nab} se abstienen (el cambio no los toca). El voto pesa por categoría.</p>
  <div class="grid g2"><div><h4>En contra</h4>${against.length ? `<ul>${against.slice(0, 6).map(li).join('')}</ul>` : '<p class="mut">Nadie.</p>'}</div><div><h4>A favor</h4>${favor.length ? `<ul>${favor.slice(0, 6).map(li).join('')}</ul>` : '<p class="mut">Nadie.</p>'}</div></div></div>`;
}
function afaPanel(s) {
  const w = s.world, n = w.divs.reduce((t, d) => t + E.clubsOf(w, d.id).length, 0), lvl = h => { const d = h.div && E.divOf(w, h.div); return d ? d.level : 99; }, last = s.hon.filter(h => h.s === s.season - 1).sort((a, b) => lvl(a) - lvl(b)).slice(0, 4);
  return `<div class="mut">Tu fútbol</div><div style="font:700 18px Outfit">${w.divs.length} divisiones · ${n} clubes · ${w.comps.length} copas</div>
  ${last.length ? `<div class="mut" style="margin-top:8px">Campeones ${s.season - 1}</div><ul style="margin:4px 0;padding-left:18px">${last.map(h => `<li>${esc(h.t)}: <b>${esc(cn(h.club))}</b></li>`).join('')}</ul>` : '<p class="mut">Simulá la temporada. Cuando termine, aplicás ascensos y descensos y se activan los cambios que hayas programado.</p>'}`;
}
function sFecha() {
  const L = ST.last, s = P.save;
  if (L && L.type === 'season') return `<div class="card"><h3>Temporada ${L.y} cerrada</h3><p>Se generó la temporada ${s.season} con ${s.G} fechas.</p>${movesTable(L.moves)}</div>`;
  if (!L || !L.items) return `<div class="card"><p>${s.club ? 'Jugá la fecha para ver los resultados. Tus partidos se definen con el minijuego de cinco ataques y cinco atajadas; el resto se simula.' : 'Simulá una fecha o la temporada entera para ver los resultados.'}</p></div>`;
  const mine = L.items.filter(x => x.m.h === s.club || x.m.a === s.club), groups = {};
  L.items.forEach(x => { (groups[x.label] = groups[x.label] || []).push(x.m); });
  return `<div class="card"><h3>Resultados de la fecha</h3>${mine.length ? mine.map(x => `<div class="mut">${esc(x.label)}</div><div class="vs" style="margin-bottom:10px">${crest(x.m.h, 40)}<span class="big">${esc(score(x.m))}</span>${crest(x.m.a, 40)}<span>${esc(cn(x.m.h))}</span><span></span><span>${esc(cn(x.m.a))}</span></div>`).join('') : (s.club ? '<p>Tu club no jugó.</p>' : '')}
  ${Object.entries(groups).map(([k, ms]) => `<details><summary>${esc(k)} (${ms.length})</summary><table>${ms.map(m => `<tr><td class="cl">${esc(cn(m.h))}</td><td class="n">${esc(score(m))}</td><td class="cl">${esc(cn(m.a))}</td></tr>`).join('')}</table></details>`).join('')}</div>`;
}
function movesTable(mv) {
  const w = P.save.world, dn = id => id === '_liga' ? 'Liga local' : (E.divOf(w, id) || {}).name || id || '—';
  if (!mv || !mv.length) return '<p>Sin movimientos.</p>';
  const mine = mv.filter(x => x.club === P.save.club);
  return `${mine.length ? `<p class="warn"><b>${esc(cn(P.save.club))}</b>: ${esc(dn(mine[0].from))} → ${esc(dn(mine[0].to))} (${esc(mine[0].why)})</p>` : ''}<div class="scroll"><table><tr><th>Club</th><th>De</th><th>A</th><th>Motivo</th></tr>${mv.map(x => `<tr${x.club === P.save.club ? ' class="me"' : ''}><td>${esc(cn(x.club))}</td><td>${esc(dn(x.from))}</td><td>${esc(dn(x.to))}</td><td>${esc(x.why)}</td></tr>`).join('')}</table></div>`;
}
function markSets(s, d, x) {
  const r = d.rules, rank = x.rank.map(y => y.id), up = new Set(), rd = new Set(), dn = new Set();
  E.relegated(s, d, x).forEach(o => dn.add(o.id));
  const rest = rank.filter(c => !dn.has(c));
  if (r.up) { if (r.ascMode === 'finalZonas' && x.tables.length > 1) x.tables.forEach(t => up.add(t[0].id)); else rest.slice(0, r.asc).forEach(c => up.add(c)); rest.filter(c => !up.has(c)).slice(0, r.red.n + r.prom.n).forEach(c => rd.add(c)); }
  return { up, rd, dn };
}
function sTabla() {
  const s = P.save, w = s.world, ud = E.userDiv(s), id = ST.tdiv && s.lg[ST.tdiv] ? ST.tdiv : (ud && s.lg[ud.id] ? ud.id : Object.keys(s.lg)[0]);
  if (!id) return '<p>No hay divisiones en juego.</p>';
  const d = E.divOf(w, id), x = E.divRanking(s, id), mk = markSets(s, d, x);
  return `<div class="row" style="margin-bottom:10px"><label class="f">División<select data-c="tdiv">${Object.keys(s.lg).map(k => opt(k, (E.divOf(w, k) || {}).name || k, id)).join('')}</select></label></div>
  <p class="mut">${E.rulesText(w, d).map(esc).join(' · ')}</p>
  <div class="grid g2">${x.tables.map((t, gi) => `<div class="card"><h3>${x.tables.length > 1 ? 'Zona ' + (gi + 1) : esc(d.name)}</h3><table><tr><th>#</th><th>Club</th><th class="n">PJ</th><th class="n hide-s">G</th><th class="n hide-s">E</th><th class="n hide-s">P</th><th class="n">DG</th><th class="n">Pts</th></tr>${t.map((r, i) => `<tr class="${mk.up.has(r.id) ? 'up' : mk.rd.has(r.id) ? 'rd' : mk.dn.has(r.id) ? 'dn' : ''}${r.id === s.club ? ' me' : ''}"><td>${i + 1}</td><td><span class="row" style="gap:6px;flex-wrap:nowrap">${crest(r.id, 22)}<span class="cl">${esc(cn(r.id))}</span></span></td><td class="n">${r.pj}</td><td class="n hide-s">${r.g}</td><td class="n hide-s">${r.e}</td><td class="n hide-s">${r.p}</td><td class="n">${r.dg}</td><td class="n"><b>${r.pts}</b></td></tr>`).join('')}</table></div>`).join('')}</div>
  <p class="mut">Verde: ascenso o final por el ascenso · Amarillo: reducido o promoción · Rojo: descenso (por tabla o por promedio). 3 puntos por ganar, 1 por empatar.</p>${promCard(s, d, x)}`;
}
function promCard(s, d, x) {
  if (!d.rules.descProm) return '';
  const T = E.promTable(s, d.id), ys = T.length ? T[0].years : [], bad = new Set(E.relegated(s, d, x).filter(o => /promedio/.test(o.why)).map(o => o.id));
  return `<div class="card" style="margin-top:12px"><h3>Tabla de promedios</h3><p class="mut">Puntos de las últimas ${d.rules.promY || 3} temporadas en ${esc(d.name)} divididos por los partidos jugados. ${d.rules.descProm} descenso${d.rules.descProm > 1 ? 's' : ''} por promedio; si coincide con el de la tabla anual, baja el siguiente de la tabla anual. Las temporadas de antes de ${s.start} son reales (AFA).</p>
  <div class="scroll"><table><tr><th>#</th><th>Club</th>${ys.map(y => `<th class="n">${y}</th>`).join('')}<th class="n">Pts</th><th class="n">PJ</th><th class="n">Prom.</th></tr>${T.map(r => `<tr class="${bad.has(r.id) ? 'dn' : ''}${r.id === s.club ? ' me' : ''}"><td>${r.pos}</td><td>${esc(cn(r.id))}</td>${ys.map(y => `<td class="n">${r.per[y] == null ? '—' : r.per[y]}</td>`).join('')}<td class="n">${r.pts}</td><td class="n">${r.pj}</td><td class="n"><b>${r.avg.toFixed(3)}</b></td></tr>`).join('')}</table></div></div>`;
}
function userMatches(s) {
  const out = [];
  Object.entries(s.lg).forEach(([id, l]) => l.rounds.forEach((r, i) => r.forEach(m => { if (m.h === s.club || m.a === s.club) out.push({ m, label: (E.divOf(s.world, id) || {}).name + ' · Fecha ' + (i + 1), f: l.at[i] }); })));
  Object.values(s.eds).forEach(ed => Object.entries(ed.st).forEach(([sid, st]) => {
    const sn = (ed.def.stages.find(x => x.id === sid) || {}).name;
    (st.rounds || []).forEach((r, i) => { const ms = Array.isArray(r) ? r : [].concat(...r.ties.map(t => t.ms)); ms.forEach(m => { if (m.h === s.club || m.a === s.club) out.push({ m, label: ed.def.name + ' · ' + (Array.isArray(r) ? sn + ' ' + (i + 1) : r.name) }); }); });
    if (st.cur) st.cur.ties.forEach(t => t.ms.forEach(m => { if (m.h === s.club || m.a === s.club) out.push({ m, label: ed.def.name + ' · ' + st.cur.name }); }));
  }));
  return out;
}
function sFixture() {
  const s = P.save, L = userMatches(s);
  const row = x => { const home = x.m.h === s.club, riv = home ? x.m.a : x.m.h; let res = ''; if (x.m.g) { const a = home ? x.m.g[0] : x.m.g[1], b = home ? x.m.g[1] : x.m.g[0]; res = `<span class="tag ${a > b ? 'g' : a < b ? 'w' : ''}">${a}-${b}${x.m.pen ? ' pen.' : ''}</span>`; } return `<tr><td class="mut">${esc(x.label)}</td><td>${home ? 'L' : 'V'}</td><td><span class="row" style="gap:6px;flex-wrap:nowrap">${crest(riv, 22)}<span class="cl">${esc(cn(riv))}</span></span></td><td class="n">${res || '–'}</td></tr>`; };
  return `<div class="card"><h3>Fixture de ${esc(cn(s.club))}</h3><div class="scroll"><table><tr><th>Partido</th><th>L/V</th><th>Rival</th><th class="n">Resultado</th></tr>${L.map(row).join('')}</table></div></div>`;
}
function sCopas() {
  const s = P.save, eds = Object.values(s.eds).filter(e => e.season === s.season);
  const sel = ST.cup && s.eds[ST.cup] ? s.eds[ST.cup] : null;
  const card = e => { const st = e.def.stages[e.si], inIt = e.entrants.some(x => x.club === s.club) || Object.values(e.inbox).flat().some(x => x.club === s.club); return `<button class="club" data-a="cupOpen" data-id="${esc(e.id)}" aria-pressed="${sel === e}"><span style="flex:1;min-width:0"><b class="cl" style="display:block">${esc(e.def.name)}</b><span class="mut">${e.done ? 'Campeón: ' + esc(cn(e.champ)) : e.status === 'review' ? 'Clasificados por revisar' : st ? esc(st.name) : ''}</span> ${inIt ? '<span class="tag o">Tu club</span>' : ''}</span>${e.champ ? crest(e.champ, 32) : ''}</button>`; };
  const nxt = s.world.comps.filter(c => !eds.some(e => e.comp === c.id)).map(c => `${esc(c.name)} (próxima: ${E.nextEdition(c, s.season + (E.active(c, s.season) ? 0 : 1))})`).join(' · ');
  return `<div class="grid g3">${eds.map(card).join('') || '<p>No hay copas esta temporada.</p>'}</div>${nxt ? `<p class="mut">Sin edición en curso: ${nxt}</p>` : ''}${sel ? edDetail(sel) : ''}`;
}
function edDetail(e) {
  const s = P.save;
  let h = `<div class="card" style="margin-top:12px"><h3>${esc(e.def.name)} ${e.season}</h3>${e.def.note ? `<p class="mut">${esc(e.def.note)}</p>` : ''}`;
  if (e.notes.length) h += `<details><summary>Reasignaciones y avisos (${e.notes.length})</summary><ul>${e.notes.map(n => `<li class="mut">${esc(n)}</li>`).join('')}</ul></details>`;
  const stName = id => (e.def.stages.find(x => x.id === id) || {}).name || id;
  if (e.status === 'review') {
    h += `<p>Clasificados y motivo. Podés reemplazar cualquier participante antes de generar el fixture.</p><div class="scroll"><table><tr><th>Club</th><th>Motivo</th><th>Fase</th><th>Reemplazar</th></tr>${e.entrants.map((x, i) => `<tr${x.club === s.club ? ' class="me"' : ''}><td><span class="row" style="gap:6px;flex-wrap:nowrap">${crest(x.club, 22)}<span class="cl">${esc(cn(x.club))}</span></span></td><td class="mut">${esc(x.why)}</td><td>${esc(stName(x.stage))}</td><td>${x.club ? clubSelect(`data-c="repl" data-ed="${esc(e.id)}" data-i2="${i}" aria-label="Reemplazar"`, '', c => !e.entrants.some(y => y.club === c.id)) : ''}</td></tr>`).join('')}</table></div><button class="btn p" data-a="cupConfirm" data-id="${esc(e.id)}">Confirmar y generar fixture</button>`;
    return h + '</div>';
  }
  h += `<details><summary>Participantes (${e.entrants.filter(x => x.club).length})</summary><div class="scroll"><table>${e.entrants.filter(x => x.club).map(x => `<tr${x.club === s.club ? ' class="me"' : ''}><td>${esc(cn(x.club))}</td><td class="mut">${esc(x.why)}</td><td>${esc(stName(x.stage))}</td></tr>`).join('')}</table></div></details>`;
  e.def.stages.forEach((st, i) => {
    const S = e.st[st.id];
    h += `<h3 style="margin-top:14px">${esc(st.name)}</h3>`;
    if (!S) { h += `<p class="mut">${i < e.si ? '' : `Esperando clasificados (${(e.inbox[st.id] || []).length} de ${st.size})`}</p>`; return; }
    if (st.type === 'ko') {
      const rounds = S.rounds.concat(S.cur ? [S.cur] : []);
      h += rounds.map(r => `<details ${r === S.cur || r === rounds[rounds.length - 1] ? 'open' : ''}><summary>${esc(r.name)}</summary><table>${r.ties.map(t => { const a = E.tieAgg(t); return `<tr${t.a === s.club || t.b === s.club ? ' class="me"' : ''}><td class="cl">${t.w === t.a ? '<b>' + esc(cn(t.a)) + '</b>' : esc(cn(t.a))}</td><td class="n">${t.ms.map(score).join(' / ')}${t.ms.length > 1 && t.ms.every(m => m.g) ? ` (${a.A}-${a.B})` : ''}</td><td class="cl">${t.w === t.b ? '<b>' + esc(cn(t.b)) + '</b>' : esc(cn(t.b))}</td></tr>`; }).join('')}${r.byes && r.byes.length ? `<tr><td colspan="3" class="mut">Libres: ${r.byes.map(cn).map(esc).join(', ')}</td></tr>` : ''}</table></details>`).join('');
    } else {
      const all = [].concat(...S.rounds), tabs = st.type === 'groups' ? S.groups.map((g, gi) => E.table(g, all.filter(m => m.grp === gi), st.tb)) : [E.table(S.clubs, all, st.tb)];
      const cls = (pos) => { const o = (st.out || []).find(o => o.sel === 'pos' && pos >= o.from && pos <= o.to); return o ? (o.dest.t === 'stage' && o === st.out[0] ? 'up' : 'rd') : ''; };
      h += `<p class="mut">${st.type === 'league' ? `Fase liga: ${st.rivals} rivales distintos (${st.rivals / 2} local, ${st.rivals / 2} visitante). Fecha ${Math.min(S.md + 1, S.rounds.length)} de ${S.rounds.length}.` : `Fecha ${Math.min(S.md + 1, S.rounds.length)} de ${S.rounds.length}.`} ${(st.out || []).map(o => `${o.from}.º-${o.to}.º: ${o.dest.t === 'stage' ? stName(o.dest.id) : o.dest.t === 'comp' ? E.compName(s, o.dest.comp) : 'afuera'}`).map(esc).join(' · ')}</p>`;
      h += `<div class="grid ${tabs.length > 1 ? 'g3' : ''}">${tabs.map((t, gi) => `<div class="scroll"><table>${tabs.length > 1 ? `<tr><th colspan="4">Grupo ${String.fromCharCode(65 + gi)}</th></tr>` : '<tr><th>#</th><th>Club</th><th class="n">DG</th><th class="n">Pts</th></tr>'}${t.map((r, k) => `<tr class="${cls(k + 1)}${r.id === s.club ? ' me' : ''}"><td>${k + 1}</td><td class="cl">${esc(cn(r.id))}</td><td class="n">${r.dg}</td><td class="n"><b>${r.pts}</b></td></tr>`).join('')}</table></div>`).join('')}</div>`;
    }
  });
  if (e.champ) h += `<p class="warn"><b>Campeón:</b> ${esc(cn(e.champ))}</p>`;
  return h + '</div>';
}
function sCal() {
  const s = P.save, rows = E.calendar(s);
  return `<div class="card"><h3>Calendario ${s.season}</h3><p class="mut">Fechas de liga y ventanas estimadas de copas nacionales e internacionales. Las copas avanzan cuando tienen todos sus clasificados.</p><div class="scroll"><table><tr><th>Fecha</th><th>Liga</th><th>Copas</th></tr>${rows.map(r => { const lg = r.items.find(i => i.t === 'liga'); let L = '–'; if (lg) { const home = lg.m.h === P.save.club, riv = home ? lg.m.a : lg.m.h; L = `${home ? 'L' : 'V'} ${esc(cn(riv))}${lg.m.g ? ' · ' + esc(score(lg.m)) : ''}`; } return `<tr${r.f === s.fecha ? ' class="rd"' : ''}><td>${r.f + 1}</td><td class="cl">${L}</td><td>${r.items.filter(i => i.t !== 'liga').map(i => `<span class="tag ${i.mine ? 'o' : ''}">${esc(i.label)}</span>`).join(' ')}</td></tr>`; }).join('')}</table></div></div>`;
}
function sHist() {
  if (!P.save.club) return sHistAfa();
  const s = P.save, me = s.club, H = s.hist[me] || [], hon = s.hon.filter(h => h.club === me);
  const ud = E.userDiv(s), dh = s.hon.filter(h => ud && h.div === ud.id);
  return `<div class="grid g2"><div class="card"><h3>Trayectoria</h3>${H.length ? `<table><tr><th>Temp.</th><th>División</th><th class="n">Pos.</th><th class="n">Pts</th><th>Movimiento</th></tr>${H.map(r => `<tr><td>${r.s}</td><td>${esc(r.dn)}</td><td class="n">${r.pos}</td><td class="n">${r.pts}</td><td>${r.mv ? '→ ' + esc(r.mv) : ''}</td></tr>`).join('')}</table>` : '<p class="mut">Todavía no terminó ninguna temporada.</p>'}</div>
  <div class="card"><h3>Títulos</h3>${hon.length ? `<ul>${hon.map(h => `<li><b>${esc(h.t)}</b> ${h.s}</li>`).join('')}</ul>` : '<p class="mut">Sin títulos todavía.</p>'}
  <h3>Campeones de ${esc(ud ? ud.name : 'tu división')}</h3>${dh.length ? `<ul>${dh.map(h => `<li>${h.s}${h.lbl ? ' · ' + esc(h.lbl) : ud && h.t !== 'Campeón ' + ud.name ? ' · ' + esc(h.t.replace(/^Campeón /, '').replace(' ' + ud.name, '').replace(/^./, c => c.toUpperCase())) : ''}: ${esc(cn(h.club))}${h.note ? ` <span class="mut">(${esc(h.note)})</span>` : ''}</li>`).join('')}</ul>` : '<p class="mut">Sin registros.</p>'}${ud && ud.merged ? `<p class="mut">Fusionada con: ${ud.merged.map(m => esc(m.name)).join(', ')}</p>` : ''}</div>
  <div class="card"><h3>Últimos ascensos y descensos</h3>${s.lastMoves ? movesTable(s.lastMoves) : '<p class="mut">Se muestran al cerrar la temporada.</p>'}</div>
  <div class="card"><h3>Registro</h3>${s.log.length ? `<ul>${s.log.map(l => `<li>${l.s}: ${esc(l.t)}</li>`).join('')}</ul>` : '<p class="mut">Sin cambios de estructura aplicados.</p>'}</div>${calCard(s)}${presCard(s)}</div>`;
}

function sHistAfa() {
  const s = P.save, years = [...new Set(s.hon.map(h => h.s))].sort((a, b) => b - a);
  return `<div class="grid g2"><div class="card"><h3>Campeones</h3>${years.length ? years.map(y => `<details${y === years[0] ? ' open' : ''}><summary>${y}</summary><ul>${s.hon.filter(h => h.s === y).map(h => `<li>${esc(h.t)}: <b>${esc(cn(h.club))}</b>${h.note ? ` <span class="mut">(${esc(h.note)})</span>` : ''}</li>`).join('')}</ul></details>`).join('') : '<p class="mut">Todavía no terminó ninguna temporada.</p>'}</div>
  <div class="card"><h3>Tus decisiones</h3>${s.log.length ? `<ul>${s.log.map(l => `<li>${l.s}: ${esc(l.t)}</li>`).join('')}</ul>` : '<p class="mut">Todavía no aplicaste cambios. Programalos con «Cambiar reglas» y se activan al cerrar la temporada.</p>'}</div>
  ${calCard(s)}${presCard(s)}<div class="card" style="grid-column:1/-1"><h3>Últimos ascensos y descensos</h3>${s.lastMoves ? movesTable(s.lastMoves) : '<p class="mut">Se muestran al cerrar la temporada.</p>'}</div></div>`;
}

/* ---------- Minijuego ---------- */
const MG = { q: [], i: 0, res: {}, cur: null };
const ZX = [22, 46.5, 71];
function mgStart(list) { MG.q = list; MG.i = 0; MG.res = {}; mgNext(); }
function mgNext() {
  if (MG.i >= MG.q.length) { $('#ov').innerHTML = ''; finishFecha(MG.res); return; }
  const x = MG.q[MG.i], s = P.save, home = x.m.h === s.club;
  MG.cur = { x, home, me: s.club, op: home ? x.m.a : x.m.h, my: 0, th: 0, t: 0, ph: 'juego', A: [], D: [], pm: [], po: [], busy: false, msg: '', ball: null, kp: 1 };
  miniBegin();
}
const pr = (a, b) => Math.max(0.28, Math.min(0.8, 0.5 + (DB.clubs[a].r - DB.clubs[b].r) / 60));
function mgShot(z) {
  const c = MG.cur; if (c.g || c.busy || c.ph === 'fin') return;
  c.busy = true;
  const att = c.ph === 'pen' ? c.pm.length <= c.po.length : c.t % 2 === 0;
  let goal;
  if (att) { const k = Math.floor(Math.random() * 3); c.kp = k; goal = Math.random() < (k === z ? (c.ph === 'pen' ? 0.22 : 0.12) : (c.ph === 'pen' ? 0.86 : pr(c.me, c.op))); c.ball = z; }
  else { const sh = Math.floor(Math.random() * 3); c.kp = z; c.ball = sh; goal = Math.random() < (sh === z ? (c.ph === 'pen' ? 0.22 : 0.1) : (c.ph === 'pen' ? 0.86 : pr(c.op, c.me))); }
  c.msg = att ? (goal ? '¡Gol!' : (c.kp === z ? '¡Atajó el arquero!' : 'Afuera')) : (goal ? 'Gol de ellos' : (c.kp === c.ball ? '¡Atajaste!' : 'Se fue desviado'));
  if (c.ph === 'pen') { (att ? c.pm : c.po).push(goal); } else { (att ? c.A : c.D).push(goal); if (goal) att ? c.my++ : c.th++; c.t++; }
  mgDraw(true);
  setTimeout(() => { c.busy = false; c.msg = ''; c.ball = null; c.kp = 1; mgAfter(); mgDraw(); }, 1100);
}
function mgAfter() {
  const c = MG.cur, s = P.save, g = c.home ? [c.my, c.th] : [c.th, c.my];
  if (c.ph === 'juego' && c.t >= 10) { if (c.x.m.tie && E.needsPens(s, c.x.m, g)) { c.ph = 'pen'; c.msg = ''; } else c.ph = 'fin'; }
  if (c.ph === 'pen') {
    const a = c.pm.filter(Boolean).length, b = c.po.filter(Boolean).length, na = c.pm.length, nb = c.po.length;
    if (na <= 5 && nb <= 5) { if (a > b + (5 - nb) || b > a + (5 - na)) c.ph = 'fin'; }
    else if (na === nb && a !== b) c.ph = 'fin';
    if (na === 5 && nb === 5 && a !== b) c.ph = 'fin';
  }
  if (c.ph === 'fin') {
    const r = { g: c.home ? [c.my, c.th] : [c.th, c.my] };
    if (c.pm.length) { const a = c.pm.filter(Boolean).length, b = c.po.filter(Boolean).length; r.pen = c.home ? [a, b] : [b, a]; }
    MG.res[c.x.m.id] = r;
  }
}
function mgAuto() { const c = MG.cur; c.busy = false; let n = 0; while (c.ph !== 'fin' && n++ < 60) { const att = c.ph === 'pen' ? c.pm.length <= c.po.length : c.t % 2 === 0; const z = Math.floor(Math.random() * 3), k = Math.floor(Math.random() * 3); const p = c.ph === 'pen' ? (z === k ? .22 : .86) : (z === k ? .11 : att ? pr(c.me, c.op) : pr(c.op, c.me)); const goal = Math.random() < p; if (c.ph === 'pen') (att ? c.pm : c.po).push(goal); else { (att ? c.A : c.D).push(goal); if (goal) att ? c.my++ : c.th++; c.t++; } mgAfter(); } c.msg = ''; mgDraw(); }
function mgDraw(anim) {
  const c = MG.cur, x = c.x, att = c.ph === 'pen' ? c.pm.length <= c.po.length : c.t % 2 === 0;
  const kc = att ? DB.clubs[c.op] : DB.clubs[c.me], hs = c.home ? c.my : c.th, as = c.home ? c.th : c.my;
  const dots = (arr, n) => Array.from({ length: Math.max(n, arr.length) }, (_, i) => `<i class="${arr[i] === true ? 'g' : arr[i] === false ? 'x' : ''}"></i>`).join('');
  const instr = c.ph === 'fin' ? 'Partido terminado' : c.ph === 'pen' ? (att ? 'Penales: elegí dónde patear' : 'Penales: elegí hacia dónde tirarte') : att ? `Ataque ${Math.floor(c.t / 2) + 1} de 5: elegí dónde patear` : `Atajada ${Math.floor(c.t / 2) + 1} de 5: elegí hacia dónde tirarte`;
  $('#ov').innerHTML = `<div class="ov" role="dialog" aria-modal="true" aria-label="Minijuego"><div class="mg">
    <div class="mut" style="text-align:center">${esc(x.label)}${MG.q.length > 1 ? ` · partido ${MG.i + 1} de ${MG.q.length}` : ''}</div>
    <div class="vs">${crest(x.m.h, 44)}<span class="big">${hs}-${as}</span>${crest(x.m.a, 44)}<span class="cl">${esc(cn(x.m.h))}</span><span>${c.pm.length ? `pen. ${c.home ? c.pm.filter(Boolean).length : c.po.filter(Boolean).length}-${c.home ? c.po.filter(Boolean).length : c.pm.filter(Boolean).length}` : ''}</span><span class="cl">${esc(cn(x.m.a))}</span></div>
    <div class="row" style="justify-content:center;gap:20px;font-size:13px"><span>Ataques <span class="dots">${dots(c.A, 5)}</span></span><span>Atajadas <span class="dots">${dots(c.D.map(v => !v), 5)}</span></span>${c.pm.length || c.ph === 'pen' ? `<span>Penales <span class="dots">${dots(c.pm, 5)}</span></span>` : ''}</div>
    <div class="pitch" aria-hidden="${c.ph === 'fin'}">
      <div class="goal"></div>
      <svg class="kp" style="left:${ZX[c.kp] - 6}%;transform:${c.kp === 0 ? 'rotate(-35deg)' : c.kp === 2 ? 'rotate(35deg)' : 'none'}" viewBox="0 0 40 80" aria-hidden="true"><circle cx="20" cy="10" r="8" fill="#f1c9a5"/><rect x="8" y="20" width="24" height="30" rx="6" fill="${esc(kc.c1)}"/><rect x="0" y="20" width="10" height="6" rx="3" fill="${esc(kc.c1)}"/><rect x="30" y="20" width="10" height="6" rx="3" fill="${esc(kc.c1)}"/><rect x="10" y="50" width="8" height="26" rx="3" fill="#222"/><rect x="22" y="50" width="8" height="26" rx="3" fill="#222"/></svg>
      <div class="ball" style="${c.ball != null ? `left:${ZX[c.ball] - 3}%;top:26%` : ''}"></div>
      ${c.ph !== 'fin' ? [0, 1, 2].map(z => `<button class="zone" style="left:${[14, 38, 62][z]}%" data-a="mgShot" data-z="${z}" ${c.busy ? 'disabled' : ''}>${['Izquierda', 'Centro', 'Derecha'][z]}</button>`).join('') : ''}
      <div class="msg">${esc(c.msg)}</div>
    </div>
    <p style="text-align:center;font:600 17px Outfit;margin:10px 0">${instr}</p>
    <div class="row" style="justify-content:center">${c.ph === 'fin' ? `<button class="btn p" data-a="mgNext">Continuar</button>` : `<button class="btn" data-a="mgAuto">Simular el resto</button>`}</div>
    ${c.ph === 'juego' ? mgPicker('pen') : ''}
  </div></div>`;
}

function finishFecha(res) {
  const s = P.save, list = E.playFecha(s, res);
  ST.last = { type: 'fecha', items: list.map(x => ({ m: x.m, label: x.label })) };
  ST.sub = 'fecha'; persist(); render();
}

/* ---------- 3. Editor ---------- */
function edBase() { const e = ST.ed; if (e.mode === 'queue') return U.clone(P.save.world); const sc = allScns()[e.scnId]; return U.clone({ divs: sc.divs, comps: sc.comps, crosses: sc.crosses || [], regs: sc.regs, sched: sc.sched || {}, plans: sc.plans || {} }); }
function W() { const w = edBase(); ST.ed.ops.forEach(o => E.applyOp(w, o)); return w; }
function edInit(mode) {
  if (P.save && !canEdit() && mode !== 'scn') mode = 'scn';
  if (mode === 'queue' || (!mode && P.save && canEdit())) ST.ed = { mode: 'queue', ops: U.clone(P.save.queue), tab: 'asis', open: null, cmp: null };
  else { const id = ST.ed && ST.ed.scnId && allScns()[ST.ed.scnId] ? ST.ed.scnId : (Object.keys(P.scns)[0] || 'base'); ST.ed = { mode: 'scn', scnId: id, ops: [], tab: 'asis', open: null, cmp: null }; }
}
function pushOp(op) { const w = W(); op.label = E.opLabel(w, op); ST.ed.ops.push(op); ST.ed.open = null; render(); }
function vEd() {
  if (!ST.ed || (ST.ed.mode === 'queue' && (!P.save || !canEdit()))) edInit();
  const e = ST.ed, w = W(), scns = allScns();
  const locked = e.mode === 'scn' && scns[e.scnId] && scns[e.scnId].base;
  const head = e.mode === 'queue'
    ? `<p>Estás en una carrera: los cambios se <b>programan para la temporada ${P.save.season + 1}</b> y se aplican después de los ascensos y descensos. Las copas cambian de formato desde su siguiente edición. <button class="btn sm" data-a="edMode" data-v="scn">Editar un escenario sin carrera</button></p>`
    : `<div class="row"><label class="f">Escenario<select data-c="edScn">${Object.values(scns).map(x => opt(x.id, x.name, e.scnId)).join('')}</select></label>${P.save && canEdit() ? '<button class="btn sm" data-a="edMode" data-v="queue">Programar cambios en la partida</button>' : ''}</div>${P.save && !canEdit() ? `<p class="warn">En el modo <b>Presidente de club</b> las reglas de tu partida las pone la AFA: acá solo podés preparar escenarios para partidas nuevas. Para cambiar las reglas sobre la marcha jugá como Presidente de AFA o en el Modo Chiqui Tapia.</p>` : ''}${locked ? `<p class="warn">El escenario base no se modifica. <button class="btn sm s" data-a="dupScn" data-id="base">Duplicarlo para editar</button></p>` : '<p class="mut">Los cambios se aplican al escenario antes de empezar una carrera.</p>'}`;
  const tabs = [['asis', '🪄 Asistente'], ['pyr', 'Pirámide'], ['div', 'Divisiones (avanzado)'], ['con', 'Repechajes'], ['cop', 'Copas y torneos'], ['prev', `Vista previa y aplicar (${e.ops.length})`]];
  return `<h2>Editor de competiciones</h2>${head}
  <div class="tabs">${tabs.map(([k, l]) => `<button class="btn sm" data-a="edTab" data-v="${k}" aria-current="${e.tab === k}">${l}</button>`).join('')}</div>
  ${locked && e.tab !== 'prev' ? '<div style="opacity:.55;pointer-events:none">' : '<div>'}${({ asis: edAsis, pyr: edPyr, div: edDivs, con: edCons, cop: edComps, prev: edPrev }[e.tab])(w)}</div>`;
}
/* ---------- Asistente de cambios ---------- */
const WZ_KINDS = [
  ['size', '📏', 'Cantidad de equipos', 'Agrandar o achicar una división, de golpe o de a poco.'],
  ['flow', '↕️', 'Ascensos y descensos', 'Cuántos suben, cuántos juegan el reducido, cuántos bajan.'],
  ['fmt', '🗓️', 'Formato', 'Zonas, ruedas, Apertura y Clausura, Campeón de Liga, fecha de clásicos.'],
  ['cop', '🏆', 'Copas', 'Crear, quitar o cambiar copas nacionales e internacionales.'],
  ['pyr', '🏛️', 'Pirámide completa', 'Rediseñar todas las divisiones, con zonas en el mapa.']];
const wzOpts = () => ({ cur: ST.ed.mode === 'queue' && P.save.phase !== 'end' ? true : ST.ed.mode === 'queue', pool: LOCAL && LOCAL.ok ? Object.values(DB.clubs) : null });
const wzY0 = () => ST.ed.mode === 'queue' ? P.save.season + 1 : (allScns()[ST.ed.scnId] || {}).season || 2026;
const stepper = (k, v, min, max) => `<span class="stp"><button class="btn sm" data-a="wzStep" data-k="${k}" data-d="-1" aria-label="Menos" ${v <= min ? 'disabled' : ''}>−</button><b>${v}</b><button class="btn sm" data-a="wzStep" data-k="${k}" data-d="1" aria-label="Más" ${v >= max ? 'disabled' : ''}>+</button></span>`;
function wzDivSel(w, z) { return `<select data-c="wzDiv" aria-label="División">${w.divs.filter(d => E.clubsOf(w, d.id).length).sort((a, b) => a.level - b.level).map(d => opt(d.id, d.name + ' (' + E.clubsOf(w, d.id).length + ')', z.div)).join('')}</select>`; }
function stripN(n, a, dn) { return `<ol class="strip sm">${Array.from({ length: n }, (_, i) => `<li class="${i < a ? 'up' : i >= n - dn ? 'dn' : ''}">${i + 1}</li>`).join('')}</ol>`; }
function edAsis(w) {
  const z = ST.wz = ST.wz || { k: null };
  const done = z.done ? `<p class="warn okb"><b>Listo:</b> ${esc(z.done)}. ${ST.ed.mode === 'queue' ? 'Lo ves en Partida → Historial → «Calendario de cambios».' : 'Quedó guardado en el escenario.'}</p>` : '';
  if (z.rej) return `${voteCard(z.rej.v, 'La Asamblea rechazó: ' + z.rej.b.msg)}
  <p>Podés retirarlo y probar otra versión (por ejemplo, gradual en más temporadas), o imponerlo por decreto: sale igual, pero los que votaron en contra se enojan mucho más.</p>
  <div class="row"><button class="btn" data-a="wzWithdraw">Retirar y cambiarlo</button><button class="btn p" data-a="wzDecree">Imponer por decreto</button></div>`;
  if (!z.k) return `${done}<h3>¿Qué querés cambiar?</h3><div class="grid g3 modes">${WZ_KINDS.map(([k, ic, t, d]) => `<button class="mode" data-a="wzKind" data-v="${k}"><span class="ic" aria-hidden="true">${ic}</span><b>${t}</b><span class="mut">${d}</span></button>`).join('')}</div>
  <p class="mut">${ST.ed.mode === 'queue' ? `Todo cambio arranca en la temporada ${P.save.season + 1}: nunca a mitad de un torneo.` : 'Estás editando un escenario: los cambios valen desde su primera temporada.'}</p>`;
  if (!z.div || !E.divOf(w, z.div)) z.div = (w.divs.slice().sort((a, b) => a.level - b.level)[0] || {}).id;
  const d = E.divOf(w, z.div), back = `<button class="btn sm" data-a="wzKind" data-v="">← Volver</button>`;
  if (z.k === 'size') return wzSize(w, z, d, back);
  if (z.k === 'flow') return wzFlow(w, z, d, back);
  return wzFmt(w, z, d, back);
}
function wzSize(w, z, d, back) {
  const N = E.clubsOf(w, d.id).length; if (z.to == null || z.dv !== d.id) { z.to = N; z.dv = d.id; } z.K = z.K || 1;
  const y0 = wzY0(), p = z.to !== N ? E.planSize(w, d.id, z.to, z.K, y0, wzOpts()) : null;
  if (p && p.wait) loadLocal();
  const other = r => r.recv ? `<div class="mut">${esc(r.recv.name)}: ${r.recv.size}</div>` : r.low ? `<div class="mut">${esc(r.low.name)}: ${r.low.size}</div>` : '';
  const tl = p && !p.err ? `<div class="tl">${p.rows.map(r => r.final ? `<div class="tlc fin"><b>${r.y}</b><div class="big">${r.size}</div><div class="mut">clubes ✔</div>${other(r)}</div>`
    : `<div class="tlc"><b>Temporada ${r.y}</b><div class="big">${r.size}</div><div class="mut">clubes</div>${stripN(r.size, r.strip.asc, r.strip.desc)}
      <div class="tln"><span class="tag ${r.extra < 0 ? 'w' : ''}">Bajan ${r.down}${r.extra < 0 ? ` (${-r.extra} extra)` : ''}</span>${r.ins && r.ins.length ? `<span class="tag g">Entran ${r.ins.length} de ligas locales</span>` : `<span class="tag ${r.extra > 0 ? 'g' : ''}">Suben desde abajo ${r.up}${r.extra > 0 ? ` (${r.extra} extra)` : ''}</span>`}</div>${r.liga ? '<div class="mut">Los que bajan vuelven a su liga local</div>' : ''}${r.ins && r.ins.length ? `<div class="mut">${esc(r.ins.slice(0, 6).join(', '))}${r.ins.length > 6 ? ` y ${r.ins.length - 6} más` : ''}</div>` : ''}${other(r)}</div>`).join('<div class="tla" aria-hidden="true">→</div>')}</div>` : '';
  return `${back}<h3>📏 Cantidad de equipos</h3>
  <p class="frase">Quiero que ${wzDivSel(w, z)} pase de <b>${N}</b> a ${stepper('to', z.to, 4, 60)} clubes.</p>
  <div class="grid g2 modes"><button class="mode" data-a="wzK" data-v="1" aria-pressed="${z.K === 1}"><span class="ic" aria-hidden="true">⚡</span><b>De golpe</b><span class="mut">Todo en la temporada ${y0}. Rápido, pero es un golpe fuerte para muchos clubes.</span></button>
  <button class="mode" data-a="wzK" data-v="${z.K > 1 ? z.K : 4}" aria-pressed="${z.K > 1}"><span class="ic" aria-hidden="true">🐢</span><b>Gradual</b><span class="mut">Repartido en varias temporadas: menos clubes afectados por año.</span></button></div>
  ${z.K > 1 ? `<p class="frase">En ${[2, 3, 4, 5].map(k => `<button class="btn sm" data-a="wzK" data-v="${k}" aria-pressed="${z.K === k}">${k}</button>`).join(' ')} temporadas.</p>` : ''}
  ${!p ? '<p class="mut">Elegí cuántos clubes querés con − y +.</p>' : p.err ? `<p class="warn">${esc(p.err)}</p>` : `<h3>Así quedaría</h3>${tl}${p.warn.map(x => `<p class="warn">${esc(x)}</p>`).join('')}
  <p class="mut">Verde: sube a la división de arriba · Rojo: baja. Al terminar el plan vuelven solas las reglas de siempre.</p>
  ${asamblea() ? voteCard(E.vote(P.save, w, [p.op])) : ''}
  <div class="row"><button class="btn p" data-a="wzGo">${asamblea() ? 'Llevar a la Asamblea' : 'Programar este cambio'}</button></div>`}`;
}
function wzFlow(w, z, d, back) {
  const r = d.rules, f = z.f && z.f.id === d.id ? z.f : (z.f = { id: d.id, asc: r.asc, red: r.red.n, desc: r.desc, prom: r.descProm || 0, up: r.up || '', to: (r.down || {}).to || '' });
  const n = E.clubsOf(w, d.id).length, dm = (r.down || {}).mode || 'fijo', G = r.descZona ? Math.max(1, ((w.regs[d.id] || {}).groups || []).length) : 1;
  return `${back}<h3>↕️ Ascensos y descensos</h3>
  <p class="frase">En ${wzDivSel(w, z)}:</p>
  <p class="frase">ascienden ${stepper('f.asc', f.asc, 0, 10)} directo a <select data-c="wzF" data-k="up" aria-label="Asciende a">${divOpts(w, f.up, 'ninguna')}</select>,</p>
  <p class="frase">${stepper('f.red', f.red, 0, 20)} juegan el reducido por un ascenso más,</p>
  <p class="frase">descienden ${stepper('f.desc', f.desc, 0, 10)} por tabla${r.descZona ? ' en cada zona' : ''} y ${stepper('f.prom', f.prom, 0, 5)} por promedio${dm === 'fijo' ? `, a <select data-c="wzF" data-k="to" aria-label="Desciende a">${divOpts(w, f.to, 'ninguna')}</select>` : ' (van según su camino o región)'}.</p>
  ${stripN(n, f.up ? f.asc : 0, f.desc * G + f.prom)}
  <p class="mut">Cambia las reglas desde ${wzY0()} en adelante. Para achicar o agrandar la división, usá «Cantidad de equipos».</p>
  ${wzPrev('flow')}<div class="row"><button class="btn p" data-a="wzSave" data-v="flow">${asamblea() ? 'Llevar a la Asamblea' : 'Guardar cambio'}</button></div>`;
}
function wzFmt(w, z, d, back) {
  const c = d.fmt.cortos, f = z.g && z.g.id === d.id ? z.g : (z.g = { id: d.id, groups: d.fmt.groups, rounds: d.fmt.rounds, ap: !!(c && c.ap !== false), cl: !!(c && c.cl !== false), liga: d.fmt.liga !== false, clas: !!d.fmt.clasicos });
  const yn = (k, a, b) => `<select data-c="wzG" data-k="${k}">${opts([['1', a], ['0', b]], f[k] ? '1' : '0')}</select>`;
  return `${back}<h3>🗓️ Formato</h3>
  <p class="frase">En ${wzDivSel(w, z)} se juega en ${stepper('g.groups', f.groups, 0, 12)} zona(s) <span class="mut">(0 = automático)</span>, a <select data-c="wzG" data-k="rounds">${opts([['1', 'una rueda'], ['2', 'ida y vuelta']], String(f.rounds))}</select>.</p>
  <p class="frase">Apertura: ${yn('ap', 'se juega', 'no se juega')} · Clausura: ${yn('cl', 'se juega', 'no se juega')}</p>
  <p class="frase">El primero de la tabla anual ${yn('liga', 'es Campeón de Liga', 'no da título')}.</p>
  <p class="frase">Fecha de clásicos: ${yn('clas', 'sí', 'no')} <span class="mut">(solo con zona única a una rueda)</span></p>
  ${wzPrev('fmt')}<div class="row"><button class="btn p" data-a="wzSave" data-v="fmt">${asamblea() ? 'Llevar a la Asamblea' : 'Guardar cambio'}</button></div>`;
}
function wzPrev(k) { if (!asamblea()) return ''; const b = wzBuild(k); return b ? voteCard(E.vote(P.save, W(), [b.op])) : '<p class="mut">Todavía no cambiaste nada.</p>'; }
function wzBuild(k) {
  const w = W(), z = ST.wz, dv = E.divOf(w, z.div); if (!dv) return null;
  if (k === 'size') { const p = E.planSize(w, z.div, z.to, z.K, wzY0(), wzOpts()); return !p || p.err ? null : { op: p.op, msg: p.title }; }
  let full;
  if (k === 'flow') { const f = z.f; full = { rules: { asc: f.asc, red: { n: f.red, legs: dv.rules.red.legs }, desc: f.desc, descProm: f.prom, up: f.up || null } }; if ((dv.rules.down || {}).mode === 'fijo' || !dv.rules.down) full.rules.down = Object.assign({}, dv.rules.down || {}, { mode: 'fijo', to: f.to || null }); }
  else { const g = z.g; full = { fmt: { groups: g.groups, rounds: +g.rounds, liga: g.liga, clasicos: g.clas } }; if (g.ap || g.cl || dv.fmt.cortos) full.fmt.cortos = Object.assign({ names: ['Apertura', 'Clausura'], top: 16 }, dv.fmt.cortos || {}, { ap: g.ap, cl: g.cl }); }
  const patch = diffPatch(dv, full); return Object.keys(patch).length ? { op: { op: 'div_set', id: dv.id, patch }, msg: `cambio en ${dv.name} desde ${wzY0()}` } : null;
}
// Lleva un cambio a la Asamblea (modo AFA o Chiqui Tapia) o lo programa directo
function wzSubmit(b) {
  if (!b) { ST.wz = { k: null }; render(); return; }
  (b.op.steps || []).flat().filter(o => o.op === 'club_in').forEach(o => o.clubs.forEach(c => { P.clubs[c.id] = c; }));
  if (!asamblea()) { wzCommit(b.op, b.msg); return; }
  const v = E.vote(P.save, W(), [b.op]);
  if (v.pass) { E.voteApply(P.save, v); wzCommit(b.op, `la Asamblea aprobó (${Math.round(v.pct * 100)}% a favor): ${b.msg}`); return; }
  ST.wz.rej = { b, v }; render(); scrollTo(0, 0);
}
function diffPatch(dv, full) {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), patch = {}, DEF = { liga: true, clasicos: false, descProm: 0, promY: 3 };
  ['fmt', 'rules'].forEach(g => { const o = {}; Object.keys(full[g] || {}).forEach(k => { const cur = (dv[g] || {})[k]; if (!same(full[g][k], cur === undefined ? DEF[k] : cur)) o[k] = full[g][k]; }); if (Object.keys(o).length) patch[g] = o; });
  return patch;
}
function wzCommit(op, msg) { op.ok = true; pushOp(op); A.edApply(); ST.ed.tab = 'asis'; ST.wz = { k: null, done: msg }; render(); scrollTo(0, 0); }
// Calendario de cambios (partida)
function calCard(s) {
  const w = s.world, q = s.queue || [], plans = w.plans || {}, ed = canEdit();
  const ys = Object.keys(w.sched || {}).map(Number).filter(y => y > s.season).sort((a, b) => a - b);
  const short = (o, pl) => esc(String(o.label || '').replace(pl.title + ' · ', '').replace(pl.title + ': ', '').replace(/^temporada (\d+) de (\d+): /, 'paso $1 de $2: '));
  const rows = [];
  q.forEach((o, i) => rows.push(`<li><b>${s.season + 1}</b> · ${esc(o.label || o.op)} ${ed ? `<button class="btn sm" data-a="qDel" data-i="${i}">Quitar</button>` : ''}</li>`));
  ys.forEach(y => w.sched[y].filter(o => !o.pid).forEach(o => rows.push(`<li><b>${y}</b> · ${esc(o.label)} <span class="tag">AFA</span></li>`)));
  const pids = [...new Set(ys.flatMap(y => w.sched[y].filter(o => o.pid).map(o => o.pid)))];
  pids.forEach(pid => { const pl = plans[pid] || { title: 'Plan' }, live = ys.some(y => w.sched[y].some(o => o.pid === pid && !o.restore));
    rows.push(`<li><b>${esc(pl.title)}</b><ul>${ys.flatMap(y => w.sched[y].filter(o => o.pid === pid).map(o => `<li>${y} · ${short(o, pl)}</li>`)).join('')}</ul>${live && ed ? `<button class="btn sm" data-a="planCancel" data-pid="${pid}">Cancelar plan</button>` : ''}</li>`); });
  return `<div class="card"><h3>Calendario de cambios</h3>${rows.length ? `<ul class="cal">${rows.join('')}</ul>` : '<p class="mut">No hay cambios programados.</p>'}
  ${pids.length && ed ? '<p class="mut">Si cancelás un plan, la temporada en curso sigue como está y las reglas de siempre vuelven la temporada que viene.</p>' : ''}
  ${ed ? '<button class="btn sm" data-a="edOpen">🪄 Programar un cambio</button>' : ''}</div>`;
}
/* ---------- Diseñador de pirámide ---------- */
const PZ = {
  z4: ['4 zonas', [['nor', 'Norte', '38 66 90 86 10 46 22 34 54 18'], ['cen', 'Centro', '14 82 30 74 70 50'], ['met', 'Metropolitana', '02 GBA'], ['sur', 'Sur', '06 42 58 62 26 78 94']]],
  z8: ['8 regiones', [['nor', 'Norte', '38 66 90'], ['lno', 'Litoral Norte', '22 34 54 18'], ['cen', 'Centro', '14 86 10 46'], ['lsu', 'Litoral Sur', '82 30'], ['cuy', 'Cuyo', '74 70 50'], ['met', 'Metropolitana', '02 GBA'], ['pam', 'Pampeana', '06 42'], ['pat', 'Patagonia', '58 62 26 78 94']]]
};
// Códigos INDEC de los 33 partidos del Gran Buenos Aires (lista GBA), para no depender de que cargue el mapa.
const GBA_KEYS = ['06028', '06035', '06091', '06098', '06245', '06252', '06260', '06270', '06274', '06364', '06371', '06408', '06410', '06412', '06427', '06441', '06434', '06490', '06515', '06525', '06539', '06560', '06568', '06638', '06648', '06658', '06749', '06756', '06760', '06778', '06805', '06840', '06861'];
function gbaKeys() { return GBA_KEYS.slice(); }
function zonePreset(k) { const [name, zs] = PZ[k]; return { name, zones: zs.map(([id, n, keys], i) => ({ id, name: n, color: LPAL[i % LPAL.length], keys: keys.split(' ').flatMap(x => x === 'GBA' ? gbaKeys() : [x]) })) }; }
function planExample() {
  return { zonesets: { z4: zonePreset('z4'), z8: zonePreset('z8') }, levels: [
    { name: 'Primera División', n: 20, groups: 1, rounds: 2, asc: 0, red: 0, prom: 0, desc: 2 },
    { name: 'Segunda División', n: 24, groups: 1, rounds: 2, asc: 1, red: 8, prom: 0, desc: 4 },
    { name: 'Tercera División', zs: 'z4', n: 16, groups: 1, rounds: 2, asc: 1, red: 0, prom: 0, desc: 2 },
    { name: 'Cuarta División', zs: 'z8', n: 20, groups: 1, rounds: 2, asc: 1, red: 0, prom: 0, desc: 2 },
    { name: 'Quinta División', zs: 'z8', all: true, n: 0, groups: 1, rounds: 2, asc: 2, red: 0, prom: 0, desc: 0 }] };
}
function planBlank() { return { zonesets: { z4: zonePreset('z4'), z8: zonePreset('z8') }, levels: [{ name: 'Primera División', n: 20, groups: 1, rounds: 2, asc: 0, red: 0, prom: 0, desc: 2 }, { name: 'Segunda División', all: true, n: 0, groups: 1, rounds: 2, asc: 2, red: 0, prom: 0, desc: 0 }] }; }
function planSave() { P.planDraft = ST.ed.plan; persist(); }
function pyrBase() { const e = ST.ed, w = edBase(); e.ops.filter(o => o.op !== 'restructure').forEach(o => E.applyOp(w, o)); return w; }
function pyrPreview() { const w = pyrBase(); E.applyOp(w, { op: 'restructure', plan: U.clone(ST.ed.plan) }); return w; }
function unitsOf(pl, i) { const L = pl.levels[i], zs = L.zs && pl.zonesets[L.zs]; return zs ? zs.zones.length : 1; }
function upsPer(L) { return (+L.asc || 0) + ((+L.red || 0) > 1 ? 1 : 0); }
function balance(pl, i, pv) {
  const A = pl.levels[i], B = pl.levels[i + 1], down = (+A.desc || 0) * unitsOf(pl, i), up = upsPer(B) * unitsOf(pl, i + 1);
  const nA = pv.divs.filter(d => d.tier === i).reduce((t, d) => t + E.clubsOf(pv, d.id).length, 0);
  if (down === up) return `<div class="bal ok">⇅ Bajan ${down} de ${esc(A.name)} y suben ${up} de ${esc(B.name)}: cuadra.</div>`;
  return `<div class="bal bad">⚠ Bajan ${down} de ${esc(A.name)} y suben ${up} de ${esc(B.name)}: ${esc(A.name)} pasará de ${nA} a ${nA + up - down} clubes la temporada siguiente.</div>`;
}
function strip(n, L, promOk) {
  const a = +L.asc || 0, y = (+L.red || 0) + (promOk ? +L.prom || 0 : 0), d = +L.desc || 0;
  return `<ol class="strip">${Array.from({ length: n }, (_, i) => { const c = i < a ? 'up' : i < a + y ? 'pr' : i >= n - d ? 'dn' : ''; return `<li class="${c}">${i + 1}</li>`; }).join('')}</ol>`;
}
function grpNote(pv, d) { const g = (pv.regs[d.id] || { groups: [] }).groups.length; return g > 1 ? `<p class="mut" style="margin:6px 0 0">${E.clubsOf(pv, d.id).length} clubes en ${g} grupos; los ganadores de grupo juegan la final.</p>` : ''; }
function levelCard(pl, i, pv) {
  const L = pl.levels[i], last = i === pl.levels.length - 1, first = i === 0, zs = L.zs && pl.zonesets[L.zs];
  const divs = pv.divs.filter(d => d.tier === i), upNat = !first && unitsOf(pl, i - 1) === 1, promOk = !zs && upNat;
  const f = (k, label, min, dis) => `<label class="f">${label}<input type="number" min="${min || 0}" value="${+L[k] || 0}" data-c="pl" data-i="${i}" data-k="${k}"${dis ? ' disabled' : ''}></label>`;
  const legend = [first ? '' : `<span class="tag g">${+L.asc || 0} asc. directo${zs ? ' por zona' : ''}</span>`, first || !(+L.red) ? '' : `<span class="tag y">reducido de ${L.red} (1 ascenso)</span>`, promOk && +L.prom ? `<span class="tag y">${L.prom} a promoción</span>` : '', last ? '' : `<span class="tag w">${+L.desc || 0} desc.${zs ? ' por zona' : ''}</span>`].join(' ');
  return `<div class="card lvl"><div class="row"><b class="lvn">${i + 1}</b><input value="${esc(L.name)}" data-c="pl" data-i="${i}" data-k="name" aria-label="Nombre del nivel" style="flex:1;font:700 18px Outfit">
    ${!first ? `<button class="btn sm" data-a="plMove" data-i="${i}" data-v="-1" aria-label="Subir">↑</button>` : ''}${!last ? `<button class="btn sm" data-a="plMove" data-i="${i}" data-v="1" aria-label="Bajar">↓</button>` : ''}${pl.levels.length > 1 ? `<button class="btn sm" data-a="plDel" data-i="${i}">Quitar</button>` : ''}</div>
  <div class="fl" style="margin-top:8px">
    <label class="f">Alcance<select data-c="pl" data-i="${i}" data-k="zs">${opt('', 'Nacional (una sola división)', L.zs || '')}${Object.entries(pl.zonesets).map(([k, z]) => opt(k, 'Por zonas: ' + z.name + ' (' + z.zones.length + ')', L.zs || '')).join('')}</select></label>
    ${last ? `<label class="f">Clubes${zs ? ' por zona' : ''}<select data-c="pl" data-i="${i}" data-k="all">${opt('1', 'Todos los que quedan', L.all ? '1' : '')}${opt('', 'Un número fijo', L.all ? '1' : '')}</select></label>` : ''}
    ${!(last && L.all) ? f('n', `Clubes${zs ? ' por zona' : ''}`, 2) : ''}
    <label class="f">Formato<select data-c="pl" data-i="${i}" data-k="groups">${opt(1, 'Todos contra todos', L.groups)}${opt(2, '2 grupos y final', L.groups)}</select></label>
    ${!first ? f('asc', 'Ascensos directos' + (zs ? ' por zona' : '')) + f('red', 'Reducido (cuántos juegan)') + (promOk ? f('prom', 'Promoción con el de arriba') : '') : ''}
    ${!last ? f('desc', 'Descensos' + (zs ? ' por zona' : '')) : ''}
  </div>
  <div class="row" style="margin-top:8px">${legend}</div>
  ${zs ? `<div class="grid g3" style="margin-top:8px">${divs.map(d => { const n = E.clubsOf(pv, d.id).length, g = (pv.regs[d.id] || { groups: [] }).groups.length; return `<div><div class="row" style="gap:6px"><span class="sw" style="background:${esc((zs.zones.find(z => d.id.endsWith('_' + z.id)) || {}).color || '#999')}"></span><b style="font-size:14px">${esc(d.name.split(' · ')[1] || d.name)}</b><span class="mut">${n} clubes${g > 1 ? ` en ${g} grupos` : ''}</span></div>${n ? (g > 1 ? strip(Math.ceil(n / g), { asc: 0, red: 0, desc: 0 }, false) + `<p class="mut" style="margin:4px 0 0">Cada grupo; los ${g} ganadores juegan la final (${+L.asc || 0} suben).</p>` : strip(n, L, false)) : '<p class="warn">Zona sin clubes: pintala en el mapa o quitala.</p>'}</div>`; }).join('')}</div>`
    : divs.map(d => grpNote(pv, d) + strip(E.clubsOf(pv, d.id).length, L, promOk)).join('')}
  ${!first && L.groups > 1 ? '<p class="mut">Con 2 grupos, los ganadores de cada grupo juegan la final; si hay ascensos directos, el ganador de la final sube.</p>' : ''}</div>`;
}
function zoneMap(pl) {
  const e = ST.ed, k = e.zs, zs = pl.zonesets[k]; if (!zs) return '';
  loadMap(); if (!MAPD || MAPD === 'cargando') return '<p>Cargando el mapa…</p>'; if (MAPD.err) return `<p>No se pudo cargar el mapa (${esc(MAPD.err)}).</p>`;
  const brush = e.brush && zs.zones.find(z => z.id === e.brush) ? e.brush : (zs.zones[0] || {}).id;
  const zOfKey = key => zs.zones.find(z => z.keys.includes(key));
  const w = pyrBase(), idx = clubIndex(w), ids = Object.keys(idx);
  const cnt = {}; ids.forEach(id => { const z = E.zoneOf(zs, DB.clubs[id]); const kk = z ? z.id : '-'; cnt[kk] = (cnt[kk] || 0) + 1; });
  let svg;
  if (e.zview === 'sub') {
    const all = Object.values(MAPD.deps).flatMap(D => D.list);
    svg = `<svg viewBox="${ARG_VB()}" style="width:100%;max-height:78vh" role="group" aria-label="Departamentos y partidos de Argentina">${all.map(d => { const z = zOfKey(d[0]) || zOfKey(d[0].slice(0, 2)); return `<path d="${d[2]}" fill="${z ? z.color : 'var(--map0)'}" stroke="#3a3a3a" stroke-width="0.25" data-a="zPaint" data-k="${d[0]}" tabindex="0" role="button" aria-label="${esc(d[1])}" style="cursor:pointer"><title>${esc(d[1])}: ${z ? esc(z.name) : 'sin zona'}</title></path>`; }).join('')}${provOutlines(1.1)}</svg>`;
  } else if (e.zprov) {
    const D = MAPD.deps[e.zprov], pz = zOfKey(e.zprov);
    svg = `<svg viewBox="${D.vb}" style="width:100%;max-height:70vh" role="group" aria-label="Departamentos">${D.list.map(d => { const z = zOfKey(d[0]) || pz; return `<path d="${d[2]}" fill="${z ? z.color : 'var(--map0)'}" stroke="#1a1a1a" stroke-width="${+D.vb.split(' ')[2] / 500}" data-a="zPaint" data-k="${d[0]}" tabindex="0" role="button" aria-label="${esc(d[1])}" style="cursor:pointer"><title>${esc(d[1])}: ${z ? esc(z.name) : 'sin zona'}</title></path>`; }).join('')}</svg>`;
  } else {
    const b = Object.values(MAPD.bb).reduce((a, x) => [Math.min(a[0], x[0]), Math.min(a[1], x[1]), Math.max(a[2], x[2]), Math.max(a[3], x[3])], [1e9, 1e9, -1e9, -1e9]);
    svg = `<svg viewBox="${b[0] - 5} ${b[1] - 5} ${b[2] - b[0] + 10} ${b[3] - b[1] + 10}" style="width:100%;max-height:70vh" role="group" aria-label="Provincias">${MAPD.provs.map(p => { const z = zOfKey(p[0]), split = zs.zones.some(zz => zz.keys.some(x => x.length > 2 && x.slice(0, 2) === p[0])); return `<path d="${p[2]}" fill="${z ? z.color : 'var(--map0)'}" stroke="#1a1a1a" stroke-width="${split ? 2.4 : 0.9}" ${split ? 'stroke-dasharray="4 2"' : ''} data-a="zPaint" data-k="${p[0]}" tabindex="0" role="button" aria-label="${esc(p[1])}" style="cursor:pointer"><title>${esc(p[1])}: ${z ? esc(z.name) : 'sin zona'}${split ? ' (partida por departamentos)' : ''}</title></path>`; }).join('')}</svg>`;
  }
  const free = MAPD.provs.filter(p => !zOfKey(p[0]) && !zs.zones.some(z => z.keys.some(x => x.slice(0, 2) === p[0])));
  return `<div class="card" style="margin-top:12px"><div class="row"><h3 style="margin:0;flex:1">Mapa de zonas: <input value="${esc(zs.name)}" data-c="zsName" aria-label="Nombre del mapa de zonas" style="font:700 17px Outfit;max-width:240px"></h3><button class="btn sm" data-a="zsClose">Listo</button></div>
  <p class="mut">1) Elegí una zona como pincel. 2) Tocá las provincias para pintarlas enteras. 3) Para pintar partidos o departamentos sueltos (por ejemplo, el conurbano aparte del interior bonaerense), pasá a «Mapa Argentina · subdivisiones».</p>
  <div class="row" style="margin:6px 0">${zs.zones.map(z => `<button class="btn sm brush" data-a="zBrush" data-v="${esc(z.id)}" aria-pressed="${z.id === brush}" style="--zc:${esc(z.color)}"><span class="sw" style="background:${esc(z.color)}"></span>${esc(z.name)} · ${cnt[z.id] || 0}</button>`).join('')}<button class="btn sm" data-a="zAdd">+ Zona</button></div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));align-items:start">
  <div><div class="tabs" style="margin-top:0"><button class="btn sm" data-a="zView" data-v="" aria-current="${e.zview !== 'sub'}">Pintar por provincia</button><button class="btn sm" data-a="zView" data-v="sub" aria-current="${e.zview === 'sub'}">Mapa Argentina · subdivisiones</button></div>${e.zview !== 'sub' && e.zprov ? `<div class="row" style="margin-bottom:6px"><button class="btn sm" data-a="zProv" data-v="">← Toda Argentina</button><b>${esc(PNAME[e.zprov])}: tocá partidos o departamentos</b></div>` : ''}${svg}</div>
  <div><table><tr><th>Zona</th><th class="n">Clubes hoy</th><th></th></tr>${zs.zones.map(z => `<tr><td><span class="sw" style="background:${esc(z.color)}"></span> <input value="${esc(z.name)}" data-c="zName" data-v="${esc(z.id)}" aria-label="Nombre de la zona" style="max-width:170px;min-height:36px;padding:4px 8px"></td><td class="n">${cnt[z.id] || 0}</td><td>${zs.zones.length > 1 ? `<button class="btn sm" data-a="zDel" data-v="${esc(z.id)}">Quitar</button>` : ''}</td></tr>`).join('')}${cnt['-'] ? `<tr><td>Sin zona</td><td class="n">${cnt['-']}</td><td></td></tr>` : ''}</table>
  ${free.length ? `<p class="warn">Provincias sin zona: ${free.map(p => esc(p[1])).join(', ')}. Sus clubes van a la zona más chica.</p>` : ''}
  <label class="f" style="margin-top:8px">Partir una provincia por departamentos<select data-c="zProvSel">${opt('', 'Elegí una provincia…', e.zprov || '')}${MAPD.provs.slice().sort((a, b) => a[1].localeCompare(b[1])).map(p => opt(p[0], p[1], e.zprov || '')).join('')}</select></label></div></div></div>`;
}
function edPyr() {
  const e = ST.ed;
  if (!e.plan && P.planDraft) e.plan = U.clone(P.planDraft);
  const when = e.mode === 'queue' ? `al cerrar la temporada ${P.save.season}: los clubes se reparten según cómo terminaron` : 'al escenario: los clubes se reparten según su división actual y su nivel';
  if (!e.plan) return `<div class="card"><h3>Diseñá la pirámide entera</h3><p>Armás los niveles de arriba hacia abajo: cuántos clubes tiene cada uno, si es nacional o por zonas, y cuántos suben y bajan. Ves la tabla coloreada de cada nivel y si los ascensos y descensos cuadran. Se aplica ${when}.</p>
    <p class="mut">Reemplaza las divisiones actuales, incluidos los dos caminos (metropolitano e interior), por una sola pirámide. Las copas se mantienen y sus cupos se ajustan solos.</p>
    <div class="row"><button class="btn p" data-a="plNew" data-v="ej">Empezar con un ejemplo: 20 · 24 · Tercera por 4 zonas · Cuarta y Quinta por 8 regiones</button><button class="btn" data-a="plNew" data-v="blank">Empezar en blanco</button></div></div>`;
  if (e.zs === undefined) { const used = pl0 => pl0.levels.find(L => L.zs && pl0.zonesets[L.zs]); const u = used(e.plan); e.zs = u ? u.zs : null; }
  const pl = e.plan, pv = pyrPreview(), notes = pv.lastPlanNotes || [], er = E.validateWorld(pv).filter(x => x.lvl === 'error');
  const inDraft = e.ops.some(o => o.op === 'restructure');
  return `<div class="row" style="margin-bottom:8px"><p class="mut" style="flex:1;margin:0">Se aplica ${when}. Verde: asciende · Amarillo: reducido o promoción · Rojo: desciende.</p><button class="btn sm" data-a="plReset">Descartar diseño</button></div>
  ${pl.levels.map((L, i) => levelCard(pl, i, pv) + (i < pl.levels.length - 1 ? balance(pl, i, pv) : '')).join('')}
  <div class="row" style="margin:10px 0"><button class="btn" data-a="plAdd">+ Agregar nivel abajo</button></div>
  <div class="card"><h3>Mapas de zonas</h3><p class="mut">Cada nivel por zonas usa uno de estos mapas. Podés usar el mismo en varios niveles.</p><div class="row">${Object.entries(pl.zonesets).map(([k, z]) => `<button class="btn sm" data-a="zsEdit" data-v="${esc(k)}" aria-pressed="${e.zs === k}">${esc(z.name)} (${z.zones.length}) · editar en el mapa</button>`).join('')}<button class="btn sm" data-a="zsNew">+ Nuevo mapa de zonas</button></div></div>
  ${e.zs ? zoneMap(pl) : ''}
  <div class="card" style="margin-top:12px"><h3>Cómo queda</h3><p>${pv.divs.length} divisiones · ${pv.divs.reduce((t, d) => t + E.clubsOf(pv, d.id).length, 0)} clubes</p>
  ${notes.length ? notes.map(n => `<div class="warn">${esc(n)}</div>`).join('') : ''}${er.map(x => `<div class="warn err">${esc(x.msg)}</div>`).join('')}
  <details><summary>Ver los clubes de cada división</summary>${pv.divs.map(d => `<details><summary>${esc(d.name)} · ${E.clubsOf(pv, d.id).length}</summary><p class="mut">${E.clubsOf(pv, d.id).map(cn).map(esc).join(', ')}</p></details>`).join('')}</details>
  <div class="row" style="margin-top:10px"><button class="btn p" data-a="plToDraft" ${er.length ? 'disabled' : ''}>${inDraft ? 'Actualizar en el borrador' : 'Agregar al borrador'}</button><span class="mut">Después lo confirmás en «Vista previa y aplicar».</span></div></div>`;
}
function edDivs(w) {
  const o = ST.ed.open;
  return `<div class="row" style="margin-bottom:10px"><button class="btn s" data-a="edOpenP" data-k="newdiv">Nueva división</button></div>${o && o.k === 'newdiv' ? pNewDiv(w) : ''}
  <div class="grid g2">${w.divs.slice().sort((a, b) => a.level - b.level).map(d => { const ids = E.clubsOf(w, d.id); return `<div class="card"><div class="row"><h3 style="flex:1;margin:0">${esc(d.name)}</h3><span class="tag">Nivel ${d.level}</span></div>
    <p class="mut">${E.rulesText(w, d).map(esc).join('<br>')}</p>${d.merged ? `<p class="mut">Incluye: ${d.merged.map(m => esc(m.name)).join(', ')}</p>` : ''}
    <div class="row">${['rules:Reglas', 'clubs:Clubes (' + ids.length + ')', 'merge:Fusionar', 'del:Suprimir'].map(x => { const [k, l] = x.split(':'); return `<button class="btn sm" data-a="edOpenP" data-k="${k}" data-id="${esc(d.id)}">${l}</button>`; }).join('')}</div>
    ${o && o.id === d.id ? ({ rules: pRules, clubs: pClubs, merge: pMerge, del: pDel }[o.k])(w, d) : ''}</div>`; }).join('')}</div>`;
}
function pNewDiv(w) { return `<div class="card" id="pn"><h3>Nueva división</h3><div class="fl"><label class="f">Nombre<input id="nd_name" value="Nueva división"></label><label class="f">Nivel<input id="nd_lvl" type="number" value="4" min="1"></label><label class="f">Asciende a<select id="nd_up">${divOpts(w, '', 'Sin ascenso')}</select></label><label class="f">Zonas (0 = automático)<input id="nd_g" type="number" value="1" min="0"></label></div><div class="row" style="margin-top:10px"><button class="btn p" data-a="newDiv">Agregar al borrador</button><button class="btn" data-a="edClose">Cancelar</button></div></div>`; }
const cOn = (d, k) => d.fmt.cortos && d.fmt.cortos[k] !== false ? '1' : '0';
function pRules(w, d) {
  const r = d.rules, dn = r.down || {};
  return `<div class="card" style="margin-top:10px" id="pr"><div class="fl">
  <label class="f">Nombre<input id="r_name" value="${esc(d.name)}"></label><label class="f">Nivel<input id="r_level" type="number" min="1" value="${d.level}"></label>
  <label class="f">Zonas (0 = automático)<input id="r_groups" type="number" min="0" value="${d.fmt.groups}"></label><label class="f">Ruedas<select id="r_rounds">${opts([[1, 'Una rueda'], [2, 'Ida y vuelta']], d.fmt.rounds)}</select></label>
  <label class="f">Asciende a<select id="r_up">${divOpts(w, r.up || '', 'Sin ascenso')}</select></label><label class="f">Ascensos directos<input id="r_asc" type="number" min="0" value="${r.asc}"></label>
  <label class="f">Ascenso directo por<select id="r_ascMode">${opts([['tabla', 'Tabla'], ['finalZonas', 'Final entre ganadores de zona']], r.ascMode)}</select></label>
  <label class="f">Reducido (plazas)<input id="r_red" type="number" min="0" value="${r.red.n}"></label><label class="f">Reducido<select id="r_redl">${opts([[1, 'Partido único'], [2, 'Ida y vuelta']], r.red.legs)}</select></label>
  <label class="f">Promoción (plazas)<input id="r_prom" type="number" min="0" value="${r.prom.n}"></label><label class="f">Promoción<select id="r_proml">${opts([[1, 'Partido único'], [2, 'Ida y vuelta']], r.prom.legs)}</select></label>
  <label class="f">Descensos directos<input id="r_desc" type="number" min="0" value="${r.desc}"></label><label class="f">Descensos por promedio<input id="r_dprom" type="number" min="0" value="${r.descProm || 0}"></label><label class="f">Temporadas del promedio<input id="r_promY" type="number" min="1" max="5" value="${r.promY || 3}"></label>
  <label class="f">Apertura<select id="r_ap">${opts([['1', 'Se juega'], ['0', 'Eliminado']], cOn(d, 'ap'))}</select></label><label class="f">Clausura<select id="r_cl">${opts([['1', 'Se juega'], ['0', 'Eliminado']], cOn(d, 'cl'))}</select></label>
  <label class="f">Campeón de Liga (tabla anual)<select id="r_liga">${opts([['1', 'Da título'], ['0', 'Sin título']], d.fmt.liga === false ? '0' : '1')}</select></label><label class="f">Fecha de clásicos (tabla única a una rueda)<select id="r_clas">${opts([['0', 'No'], ['1', 'Sí']], d.fmt.clasicos ? '1' : '0')}</select></label>
  <label class="f">Descensos por zona<select id="r_descZ">${opts([['0', 'No, tabla general'], ['1', 'Sí, en cada zona']], r.descZona ? '1' : '0')}</select></label>
  <label class="f">Destino del descenso<select id="r_dmode">${opts([['fijo', 'Una división'], ['afil', 'Según camino (metropolitano / interior)'], ['region', 'Región del club']], dn.mode || 'fijo')}</select></label>
  <label class="f">División destino<select id="r_dto">${divOpts(w, dn.to || '', 'Sin destino')}</select></label>
  <label class="f">Camino metropolitano (directos) a<select id="r_ddir">${divOpts(w, dn.directa || '', '—')}</select></label><label class="f">Camino del interior (indirectos) a<select id="r_dind">${divOpts(w, dn.indirecta || '', '—')}</select></label>
  <label class="f">Región (Regional)<select id="r_reg">${opt('', 'Ninguna', d.regionKey || '')}${opts(DATA.REGIONS, d.regionKey || '')}</select></label></div>
  ${d.note ? `<p class="mut">${esc(d.note)}</p>` : ''}<div class="row" style="margin-top:10px"><button class="btn p" data-a="saveRules" data-id="${esc(d.id)}">Guardar en borrador</button><button class="btn" data-a="edClose">Cerrar</button></div></div>`;
}
function pClubs(w, d) {
  const ids = E.clubsOf(w, d.id), inAny = new Set([].concat(...w.divs.map(x => E.clubsOf(w, x.id))));
  return `<div class="card" style="margin-top:10px"><div class="row" style="margin-bottom:8px">${clubSelect(`data-c="addClub" data-id="${esc(d.id)}" aria-label="Sumar club"`, '', c => !inAny.has(c.id) && c.country === 'ARG')}<span class="mut">Sumar un club sin división</span></div>
  <div class="scroll"><table>${ids.map(id => `<tr><td><span class="row" style="gap:6px;flex-wrap:nowrap">${crest(id, 22)}<span class="cl">${esc(cn(id))}</span></span></td><td><select data-c="moveClub" data-club="${esc(id)}" aria-label="Mover a">${opt('', 'Mover a…', '')}${w.divs.filter(x => x.id !== d.id).map(x => opt(x.id, x.name, '')).join('')}</select></td></tr>`).join('')}</table></div><button class="btn" data-a="edClose">Cerrar</button></div>`;
}
function pMerge(w, d) {
  return `<div class="card" style="margin-top:10px"><p>Los clubes y el historial de la otra división pasan a <b>${esc(d.name)}</b>; las conexiones que apuntaban a ella se redirigen.</p><div class="fl"><label class="f">Fusionar con<select id="m_b">${w.divs.filter(x => x.id !== d.id).map(x => opt(x.id, x.name + ' (' + E.clubsOf(w, x.id).length + ')', (w.divs.find(y => y.rules.up === d.id) || {}).id)).join('')}</select></label><label class="f">Nombre resultante<input id="m_name" value="${esc(d.name)}"></label><label class="f">Zonas<input id="m_g" type="number" min="0" value="${d.fmt.groups}"></label></div><div class="row" style="margin-top:10px"><button class="btn p" data-a="merge" data-id="${esc(d.id)}">Fusionar en el borrador</button><button class="btn" data-a="edClose">Cancelar</button></div></div>`;
}
function pDel(w, d) {
  const ups = w.divs.filter(x => x.rules.up === d.id), cross = (w.crosses || []).filter(x => x.from.includes(d.id) || x.to === d.id), cps = w.comps.filter(c => c.slots.some(s => s.src.div === d.id));
  return `<div class="card" style="margin-top:10px"><p>Elegí adónde van los ${E.clubsOf(w, d.id).length} clubes de <b>${esc(d.name)}</b> y cómo se ajustan las conexiones.</p><div class="fl"><label class="f">Destino de los clubes<select id="x_dest">${w.divs.filter(x => x.id !== d.id).map(x => opt(x.id, x.name, d.rules.up || '')).join('')}</select></label>
  ${ups.map(u => `<label class="f">${esc(u.name)} ascendía acá. Ahora asciende a<select data-up="${esc(u.id)}">${opt('', 'Sin ascenso', '')}${w.divs.filter(x => x.id !== d.id && x.id !== u.id).map(x => opt(x.id, x.name, d.rules.up || '')).join('')}</select></label>`).join('')}</div>
  ${cross.length || cps.length ? `<p class="mut">También se redirigen al destino: ${cross.map(x => esc(x.name)).concat(cps.map(c => 'cupos de ' + esc(c.name))).join(', ')}.</p>` : ''}
  <div class="row" style="margin-top:10px"><button class="btn p" data-a="delDiv" data-id="${esc(d.id)}">Suprimir en el borrador</button><button class="btn" data-a="edClose">Cancelar</button></div></div>`;
}
function edCons(w) {
  const o = ST.ed.open;
  return `<p class="mut">Repechajes entre divisiones: los mejores de varias divisiones se cruzan por ascensos a otra (por ejemplo, las finales interregionales del Regional).</p><button class="btn s" data-a="edOpenP" data-k="cross" data-id="">Nuevo repechaje</button>
  ${o && o.k === 'cross' && !o.id ? pCross(w, null) : ''}
  <div class="grid g2" style="margin-top:10px">${(w.crosses || []).map(x => `<div class="card"><h3>${esc(x.name)}</h3><p class="mut">${x.from.map(id => esc((E.divOf(w, id) || {}).name || id)).join(', ')} → ${x.n} ascenso(s) a ${esc((E.divOf(w, x.to) || {}).name || '?')} · ${x.legs === 2 ? 'ida y vuelta' : 'partido único'}${x.neutral ? ', cancha neutral' : ''}</p><div class="row"><button class="btn sm" data-a="edOpenP" data-k="cross" data-id="${esc(x.id)}">Editar</button><button class="btn sm" data-a="crossDel" data-id="${esc(x.id)}">Quitar</button></div>${o && o.k === 'cross' && o.id === x.id ? pCross(w, x) : ''}</div>`).join('')}</div>`;
}
function pCross(w, x) {
  x = x || { id: '', name: 'Nuevo repechaje', from: [], per: 1, to: '', n: 1, legs: 1, neutral: true };
  return `<div class="card" style="margin-top:10px" id="pc"><div class="fl"><label class="f">Nombre<input id="c_name" value="${esc(x.name)}"></label><label class="f">Clasifican por división<input id="c_per" type="number" min="1" value="${x.per}"></label><label class="f">Ascienden a<select id="c_to">${divOpts(w, x.to)}</select></label><label class="f">Ascensos<input id="c_n" type="number" min="1" value="${x.n}"></label><label class="f">Partidos<select id="c_legs">${opts([[1, 'Único'], [2, 'Ida y vuelta']], x.legs)}</select></label><label class="f">Cancha neutral<select id="c_neu">${opts([['1', 'Sí'], ['0', 'No']], x.neutral ? '1' : '0')}</select></label></div>
  <p class="mut">Divisiones que participan:</p><div class="row">${w.divs.map(d => `<label class="row" style="gap:4px"><input type="checkbox" class="c_from" value="${esc(d.id)}" ${x.from.includes(d.id) ? 'checked' : ''} style="min-height:auto">${esc(d.name)}</label>`).join('')}</div>
  <div class="row" style="margin-top:10px"><button class="btn p" data-a="crossSave" data-id="${esc(x.id)}">Guardar en borrador</button><button class="btn" data-a="edClose">Cancelar</button></div></div>`;
}
function edComps(w) {
  const e = ST.ed, T = E.templates();
  if (e.cmp) return pComp(w);
  const season = e.mode === 'queue' ? P.save.season + 1 : (allScns()[e.scnId] || BASE).season;
  return `<div class="row" style="margin-bottom:10px"><label class="f">Nueva desde plantilla<select id="tplSel">${Object.entries(T).map(([k, t]) => opt(k, t.tplName || t.name, '')).join('')}${opt('vacia', 'Copa vacía', '')}</select></label><button class="btn s" data-a="compNew">Crear</button></div>
  <div class="grid g2">${w.comps.map(c => { const v = E.validateComp(w, c), er = v.filter(x => x.lvl === 'error').length; return `<div class="card"><div class="row"><h3 style="flex:1;margin:0">${esc(c.name)}</h3><span class="tag">${esc(c.scope)}</span>${er ? `<span class="tag w">${er} error(es)</span>` : '<span class="tag g">Válida</span>'}</div><p class="mut">${c.every > 1 ? 'Cada ' + c.every + ' años' : 'Anual'} · próxima edición ${E.nextEdition(c, season)} · ${c.slots.length} cupos · ${c.stages.map(s => esc(s.name) + ' (' + s.size + ')').join(' → ')}</p><div class="row"><button class="btn sm" data-a="compEdit" data-id="${esc(c.id)}">Editar</button><button class="btn sm" data-a="compDup" data-id="${esc(c.id)}">Duplicar</button><button class="btn sm" data-a="compDel" data-id="${esc(c.id)}">Quitar</button></div></div>`; }).join('')}</div>`;
}
function srcParams(w, s, i) {
  const p = `data-c="cmp" data-p="slots.${i}.src.`, sc = s.src, comps = w.comps.map(c => [c.id, c.name]);
  const div = `<select ${p}div" aria-label="División">${divOpts(w, sc.div || '')}</select>`;
  const ctys = [...new Set(Object.values(DB.clubs).filter(c => c.country !== 'ARG').map(c => c.country))].sort();
  switch (sc.t) {
    case 'div_all': case 'div_rand': case 'div_champ': return div;
    case 'div_pos': return div + `<input ${p}from" type="number" min="1" value="${sc.from || 1}" aria-label="Desde puesto" style="width:80px">`;
    case 'cup_champ': return `<select ${p}comp">${opts(comps, sc.comp)}</select><select ${p}when">${opts([['prev', 'Edición anterior'], ['actual', 'Misma temporada']], sc.when)}</select>`;
    case 'cycle': return `<select ${p}comp">${opts(comps, sc.comp)}</select>`;
    case 'ext_league': return `<select ${p}country">${opts(ctys, sc.country)}</select><input ${p}from" type="number" min="1" value="${sc.from || 1}" aria-label="Desde puesto" style="width:80px">`;
    case 'ext_champ': case 'cycle_ext': return `<select ${p}key">${opts(Object.entries(EXTKEYS), sc.key)}</select>`;
    case 'ranking': return `<select ${p}scope">${opts([['conf', 'Confederación'], ['country', 'País']], sc.scope)}</select><input ${p}key" value="${esc(sc.key || 'CONMEBOL')}" aria-label="Confederación o país" style="width:120px"><input ${p}seasons" type="number" min="1" value="${sc.seasons || 4}" aria-label="Temporadas" style="width:70px">`;
    case 'host': return clubSelect(`${p}club" aria-label="Anfitrión"`, sc.club);
    case 'inv': case 'manual': return `${(sc.clubs || []).map((id, k) => `<span class="tag">${esc(cn(id))} <button class="btn sm" data-a="slotClubDel" data-i="${i}" data-k="${k}" aria-label="Quitar">×</button></span>`).join(' ')}${clubSelect(`data-c="slotClubAdd" data-i="${i}" aria-label="Agregar club"`, '')}`;
  }
  return '';
}
function pComp(w) {
  const c = ST.ed.cmp.c, wt = U.clone(w); const k = wt.comps.findIndex(x => x.id === (ST.ed.cmp.orig || c.id)); if (k >= 0) wt.comps[k] = c; else wt.comps.push(c);
  const v = E.validateComp(wt, c), stOpts = c.stages.map(s => [s.id, s.name]);
  const destOpts = [['fuera', 'Afuera']].concat(stOpts.map(([id, n]) => ['stage:' + id, 'Fase: ' + n])).concat(...wt.comps.filter(x => x.id !== c.id).map(x => x.stages.map(s => ['comp:' + x.id + ':' + s.id, x.name + ' · ' + s.name])));
  const dv = d => !d || d.t === 'fuera' ? 'fuera' : d.t === 'stage' ? 'stage:' + d.id : 'comp:' + d.comp + ':' + d.stage;
  const pr = ST.prev;
  return `<div class="card"><div class="row"><h3 style="flex:1;margin:0">${ST.ed.cmp.orig ? 'Editar' : 'Nueva'}: ${esc(c.name)}</h3><button class="btn" data-a="compCancel">Volver</button></div>
  <div class="fl" style="margin-top:10px"><label class="f">Nombre<input data-c="cmp" data-p="name" value="${esc(c.name)}"></label><label class="f">Trofeo<input data-c="cmp" data-p="trophy" value="${esc(c.trophy || c.name)}"></label>
  <label class="f">Ámbito<select data-c="cmp" data-p="scope">${opts(SCOPES, c.scope)}</select></label><label class="f">Periodicidad (años)<input data-c="cmp" data-p="every" type="number" min="1" value="${c.every || 1}"></label><label class="f">Primera edición<input data-c="cmp" data-p="first" type="number" value="${c.first}"></label>
  <label class="f">Ventana: desde (% temporada)<input data-c="cmp" data-p="window.0" data-pct="1" type="number" min="0" max="100" value="${Math.round((c.window || [.1, .9])[0] * 100)}"></label><label class="f">Ventana: hasta (%)<input data-c="cmp" data-p="window.1" data-pct="1" type="number" min="0" max="100" value="${Math.round((c.window || [.1, .9])[1] * 100)}"></label>
  <label class="f">Máximo de clubes por país (0 = sin límite)<input data-c="cmp" data-p="maxPerCountry" type="number" min="0" value="${c.maxPerCountry || 0}"></label></div>
  <p class="mut" style="margin-top:8px">No pueden jugarla los clubes ya clasificados a: ${w.comps.filter(x => x.id !== c.id).map(x => `<label class="row" style="display:inline-flex;gap:4px;margin-right:10px"><input type="checkbox" data-c="cmpExcl" value="${esc(x.id)}" ${(c.excl || []).includes(x.id) ? 'checked' : ''} style="min-height:auto">${esc(x.name)}</label>`).join('')}</p>
  <h3 style="margin-top:14px">Cupos (el orden es la prioridad si un club obtiene dos plazas)</h3>
  <div class="scroll"><table><tr><th>Prioridad</th><th>Nombre</th><th>Criterio</th><th>Parámetros</th><th class="n">Plazas</th><th>Entra en</th><th>Si queda vacante</th><th></th></tr>${c.slots.map((s, i) => `<tr><td><button class="btn sm" data-a="slotUp" data-i="${i}" aria-label="Subir prioridad">↑</button></td><td><input data-c="cmp" data-p="slots.${i}.label" value="${esc(s.label)}" style="width:150px"></td><td><select data-c="slotType" data-i="${i}">${opts(Object.entries(SRC_T), s.src.t)}</select></td><td><div class="row" style="flex-wrap:nowrap">${srcParams(w, s, i)}</div></td><td><input data-c="cmp" data-p="slots.${i}.n" type="number" min="0" value="${s.n}" style="width:70px"></td><td><select data-c="cmp" data-p="slots.${i}.stage">${opts(stOpts, s.stage)}</select></td><td><select data-c="cmp" data-p="slots.${i}.vac">${opts([['siguiente', 'Siguiente de la misma tabla'], ['ranking', 'Mejor del ranking'], ['ninguna', 'Queda vacante']], s.vac)}</select>${s.alt ? '<div class="mut">o tabla anual</div>' : ''}</td><td><button class="btn sm" data-a="slotDel" data-i="${i}" aria-label="Quitar cupo">×</button></td></tr>`).join('')}</table></div>
  <button class="btn sm" data-a="slotAdd">Agregar cupo</button>
  <h3 style="margin-top:14px">Fases</h3>
  ${c.stages.map((st, i) => `<div class="card" style="margin:8px 0;background:var(--bg)"><div class="fl">
    <label class="f">Nombre<input data-c="cmp" data-p="stages.${i}.name" value="${esc(st.name)}"></label>
    <label class="f">Formato<select data-c="stType" data-i="${i}">${opts([['ko', 'Eliminación directa / ronda previa / playoff'], ['groups', 'Grupos'], ['league', 'Fase liga (tabla única)']], st.type)}</select></label>
    <label class="f">Equipos<input data-c="cmp" data-p="stages.${i}.size" type="number" min="2" value="${st.size}"></label>
    ${st.type === 'groups' ? `<label class="f">Grupos (bombos = tamaño del grupo)<input data-c="cmp" data-p="stages.${i}.groups" type="number" min="1" value="${st.groups}"></label><label class="f">Partidos<select data-c="cmp" data-p="stages.${i}.legs">${opts([[1, 'Una rueda'], [2, 'Ida y vuelta']], st.legs)}</select></label><label class="f">Evitar mismo país en grupo<select data-c="cmp" data-p="stages.${i}.avoid">${opts([['country', 'Sí'], ['', 'No']], st.avoid || '')}</select></label>` : ''}
    ${st.type === 'league' ? `<label class="f">Rivales por club (mitad local)<input data-c="cmp" data-p="stages.${i}.rivals" type="number" min="2" step="2" value="${st.rivals}"></label>` : ''}
    ${st.type !== 'ko' ? `<label class="f">Desempate<select data-c="cmp" data-p="stages.${i}.tb" data-arr="1">${opts([['pts,dg,gf,gv', 'Pts, dif. de gol, goles, goles de visitante'], ['pts,dg,gf', 'Pts, dif. de gol, goles'], ['pts,gf,dg', 'Pts, goles, dif. de gol'], ['pts,g,dg', 'Pts, victorias, dif. de gol']], (st.tb || []).join(','))}</select></label>` : ''}
    ${st.type === 'ko' ? `<label class="f">Avanzan<input data-c="cmp" data-p="stages.${i}.until" type="number" min="1" value="${st.until}"></label><label class="f">Partidos por cruce<select data-c="cmp" data-p="stages.${i}.legs">${opts([[1, 'Único'], [2, 'Ida y vuelta']], st.legs)}</select></label><label class="f">Final<select data-c="cmp" data-p="stages.${i}.finalLegs">${opts([[1, 'Final única'], [2, 'Final ida y vuelta']], st.finalLegs)}</select></label>
    <label class="f">Cruces<select data-c="cmp" data-p="stages.${i}.pairing">${opts([['seed', 'Por ranking (1 vs último)'], ['random', 'Sorteo'], ['fixed', 'Fijos por orden']], st.pairing)}</select></label><label class="f">Localía<select data-c="cmp" data-p="stages.${i}.home">${opts([['normal', 'Ida y vuelta / mejor ubicado'], ['better', 'Mejor ubicado'], ['neutral', 'Neutral']], st.home)}</select></label>
    <label class="f">Empate en el global<select data-c="cmp" data-p="stages.${i}.kotb">${opts([['penales', 'Penales'], ['visitante', 'Gol de visitante y penales'], ['mejor', 'Avanza el mejor ubicado']], st.kotb)}</select></label><label class="f">Trofeo de la fase (opcional)<input data-c="cmp" data-p="stages.${i}.trophy" value="${esc(st.trophy || '')}"></label>` : ''}
  </div>
  <p class="mut" style="margin:8px 0 4px">Salidas de la fase</p>${(st.out || []).map((o, k) => `<div class="row" style="margin-bottom:6px"><select data-c="cmp" data-p="stages.${i}.out.${k}.sel">${opts(st.type === 'ko' ? [['ganadores', 'Ganadores'], ['perdedores', 'Perdedores']] : [['pos', 'Posiciones']], o.sel)}</select>${o.sel === 'pos' ? `<input data-c="cmp" data-p="stages.${i}.out.${k}.from" type="number" min="1" value="${o.from}" style="width:70px" aria-label="Desde"><input data-c="cmp" data-p="stages.${i}.out.${k}.to" type="number" min="1" value="${o.to}" style="width:70px" aria-label="Hasta">` : ''}<span>→</span><select data-c="outDest" data-i="${i}" data-k="${k}">${opts(destOpts, dv(o.dest))}</select><button class="btn sm" data-a="outDel" data-i="${i}" data-k="${k}" aria-label="Quitar salida">×</button></div>`).join('')}
  <div class="row"><button class="btn sm" data-a="outAdd" data-i="${i}">Agregar salida</button><button class="btn sm" data-a="stUp" data-i="${i}">Subir fase</button><button class="btn sm" data-a="stDel" data-i="${i}">Quitar fase</button></div></div>`).join('')}
  <div class="row"><button class="btn sm" data-a="stAdd" data-v="ko">Agregar ronda / eliminación</button><button class="btn sm" data-a="stAdd" data-v="groups">Agregar grupos</button><button class="btn sm" data-a="stAdd" data-v="league">Agregar fase liga</button></div>
  <h3 style="margin-top:14px">Validación</h3>${v.length ? v.map(x => `<div class="warn ${x.lvl === 'error' ? 'err' : ''}">${x.lvl === 'error' ? 'Error' : 'Aviso'}: ${esc(x.msg)}</div>`).join('') : '<p class="tag g">Cupos, cuadro y fixture consistentes</p>'}
  <div class="row" style="margin-top:10px"><button class="btn" data-a="compPrev">Ver clasificados y motivos</button><button class="btn p" data-a="compSave">Guardar en borrador</button></div>
  ${pr ? `<h3 style="margin-top:14px">Clasificados ${pr.y} (vista previa)</h3>${pr.notes.length ? `<details><summary>Reasignaciones (${pr.notes.length})</summary><ul>${pr.notes.map(n => `<li class="mut">${esc(n)}</li>`).join('')}</ul></details>` : ''}<div class="scroll"><table><tr><th>Club</th><th>Motivo</th><th>Cupo</th><th>Fase</th></tr>${pr.list.map(x => `<tr><td>${esc(cn(x.club))}</td><td class="mut">${esc(x.why)}</td><td>${esc((c.slots.find(s => s.id === x.slot) || {}).label || '')}</td><td>${esc((c.stages.find(s => s.id === x.stage) || {}).name || '')}</td></tr>`).join('')}</table></div><p class="mut">Los participantes se pueden reemplazar en la pantalla de revisión, antes de generar el fixture.</p>` : ''}</div>`;
}
function edUnvoted() { const e = ST.ed, w = edBase(); e.ops.filter(o => o.ok).forEach(o => E.applyOp(w, o)); return { w, ops: e.ops.filter(o => !o.ok) }; }
function edVoteBox() {
  const e = ST.ed; if (!asamblea()) return '';
  if (e.rej) return voteCard(e.rej, 'La Asamblea rechazó estos cambios') + '<div class="row"><button class="btn" data-a="edWithdraw">Seguir editando</button><button class="btn p" data-a="edDecree">Imponer por decreto</button></div>';
  const u = edUnvoted(); return u.ops.length ? voteCard(E.vote(P.save, u.w, u.ops)) : '';
}
function edPrev(w) {
  const e = ST.ed, v = E.validateWorld(w), er = v.filter(x => x.lvl === 'error');
  return `<div class="grid g2"><div class="card"><h3>Cambios en el borrador</h3>${e.ops.length ? `<ol>${e.ops.map((o, i) => `<li>${esc(o.label || o.op)} <button class="btn sm" data-a="opDel" data-i="${i}">Deshacer</button></li>`).join('')}</ol>` : '<p class="mut">Sin cambios.</p>'}
  <h3>Validación</h3>${er.length ? er.map(x => `<div class="warn err">${esc(x.msg)}</div>`).join('') : '<p class="tag g">Sin errores</p>'}${v.filter(x => x.lvl === 'warn').length ? `<details><summary>Avisos (${v.filter(x => x.lvl === 'warn').length})</summary>${v.filter(x => x.lvl === 'warn').map(x => `<div class="warn">${esc(x.msg)}</div>`).join('')}</details>` : ''}
  ${edVoteBox()}<div class="row" style="margin-top:10px"><button class="btn p" data-a="edApply" ${er.length || !e.ops.length ? 'disabled' : ''}>${e.mode === 'queue' ? (asamblea() && e.ops.some(o => !o.ok) ? 'Llevar a la Asamblea' : `Programar para la temporada ${P.save.season + 1}`) : 'Aplicar al escenario'}</button></div>${e.mode === 'queue' ? '<p class="mut">La ubicación final de los clubes se calcula después de ascensos y descensos.</p>' : ''}</div>
  <div class="card"><h3>Participantes y reglas</h3>${w.divs.slice().sort((a, b) => a.level - b.level).map(d => `<details><summary>${esc(d.name)} · ${E.clubsOf(w, d.id).length} clubes</summary><p class="mut">${E.rulesText(w, d).map(esc).join('<br>')}</p><p>${E.clubsOf(w, d.id).map(cn).map(esc).join(', ')}</p></details>`).join('')}
  ${w.comps.map(c => `<details><summary>${esc(c.name)}</summary><p class="mut">${c.stages.map(s => `${esc(s.name)}: ${s.size} (${{ ko: 'eliminación', groups: s.groups + ' grupos', league: 'fase liga, ' + s.rivals + ' rivales' }[s.type]})`).join(' → ')}</p><p class="mut">${c.slots.map(s => `${esc(s.label)}: ${s.n}`).join(' · ')}</p></details>`).join('')}</div></div>`;
}

/* ---------- 4. Base de datos ---------- */
function vDb() {
  const tabs = [['ver', 'Cobertura y fuentes'], ['ligas', 'Ligas locales'], ['clubs', 'Clubes'], ['csv', 'Importar CSV'], ['json', 'Partida JSON'], ['scn', 'Escenarios'], ['man', 'Campeones y clasificados']];
  return `<h2>Base de datos</h2><div class="tabs">${tabs.map(([k, l]) => `<button class="btn sm" data-a="dbTab" data-v="${k}" aria-current="${ST.dbtab === k}">${l}</button>`).join('')}</div>${({ ver: dbVer, ligas: dbLigas, clubs: dbClubs, csv: dbCsv, json: dbJson, scn: dbScn, man: dbMan }[ST.dbtab])()}`;
}
function dbVer() {
  const w = BASE, C2 = DATA2.COUNTS, st = (k) => `<span class="tag ${k === 'Listo' ? 'g' : k === 'Pendiente' ? 'w' : 'o'}">${k}</span>`, lnk = k => { const x = DATA.SRC[k]; return x ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.label)}</a>` : ''; };
  const RULES = { lpf: 'Parcial (promedios pendientes)', pn: 'Listo (Boletín 6823)', b: 'Pendiente (simplificado)', c: 'Pendiente (simplificado)', prom: 'Parcial (Boletín 6896 sin cargar)', fa: 'Parcial (zona campeonato simplificada)' };
  const rows = w.divs.map(d => { const ids = E.clubsOf(w, d.id), ver = ids.filter(id => DB.clubs[id] && DB.clubs[id].ver).length, ex = EXPECT[d.id] || (d.regionKey ? (C2.regPorRegion[d.regionKey] || 0) : 0); const part = !ids.length ? 'Pendiente' : ids.length === ex && ver === ids.length ? 'Listo' : 'Parcial'; const known = d.regionKey ? (w.regs[d.id].groups.filter(g => g.some(id => ['r_psur', 'r_pat'].includes(d.id))).length) : 0; const zonas = !d.regionKey ? 'Listo' : d.id === 'r_psur' ? 'Listo (7 zonas publicadas)' : d.id === 'r_pat' ? 'Parcial (2 zonas publicadas, resto generadas)' : 'Generadas (fixture pendiente)'; return `<tr><td>${esc(d.name)}</td><td class="n">${ids.length}</td><td class="n">${ver}</td><td class="n">${ex || '–'}</td><td>${st(part)}</td><td>${esc(zonas)}</td><td>${esc(RULES[d.id] || 'Pendiente (simplificado)')}</td><td>${lnk(d.src)}</td></tr>`; });
  const ARGc = Object.values(DB.clubs).filter(c => c.country === 'ARG'), af = k => ARGc.filter(c => c.afil === k).length;
  const dupMsgs = E.validateWorld(w).filter(x => /duplicada/.test(x.msg));
  const files = [['clubes_regional_amateur_2026.csv', C2.reg, C2.reg, 'Inscripciones 2026 del Regional, 8 regiones', 'Listo'], ['clubes_afiliados_directos_afa.csv', C2.directos, DATA2.AF.filter(a => a.id).length, 'Afiliaciones directas (1 ambigua sin fusionar)', 'Parcial'], ['clubes_mundial_de_clubes_2025.csv', C2.cwc, DATA2.CW.length, 'Inscripciones 2025 con grupo (edición histórica)', 'Listo'], ['ligas_regionales_consejo_federal.csv', C2.ligas, C2.ligas, `Ligas de origen (${C2.ligasPend} con región por confirmar, ${C2.ligasHomol} homologadas al 29/07)`, 'Parcial'], ['clubes_ligas_regionales_argentinas.csv', C2.vinculos, C2.vinculos, `${C2.clubesDistintos} fichas distintas + ${C2.sinId} sin ID a conciliar`, 'Parcial']];
  return `<div class="card"><h3>Cobertura de la base</h3><p class="mut">Afiliación, liga de origen e inscripción por temporada se guardan por separado. Cada club tiene una sola identidad con sus alias e IDs externos.</p>
  <h3 style="margin-top:12px">Archivos importados (conteo de origen)</h3><div class="scroll"><table><tr><th>Archivo</th><th class="n">Filas</th><th class="n">Importadas</th><th>Uso</th><th>Estado</th></tr>${files.map(f => `<tr><td><code>${esc(f[0])}</code></td><td class="n">${f[1]}</td><td class="n">${f[2]}</td><td>${esc(f[3])}</td><td>${st(f[4])}</td></tr>`).join('')}</table></div>
  <h3 style="margin-top:12px">Divisiones 2026</h3><div class="scroll"><table><tr><th>Competición</th><th class="n">Cargados</th><th class="n">Verificados</th><th class="n">Según fuente</th><th>Participantes</th><th>Zonas</th><th>Reglamento</th><th>Fuente</th></tr>${rows.join('')}</table></div>
  <div class="warn">Regional 2026: el listado final de Ascenso del Interior trae ${C2.reg} clubes y el lanzamiento de AFA informó ${C2.regAfa}. El juego usa los ${C2.reg} del listado final; la diferencia queda registrada. ${lnk('adi_lista')} · ${lnk('afa_reg')}. Las zonas oficiales salen del fixture (${lnk('adi_fixture')}), todavía no cargado salvo Pampeana Sur y parte de Patagónica.</div>
  <h3 style="margin-top:12px">Afiliación de clubes argentinos</h3><p class="mut">Solo la Liga Profesional y la Primera Nacional mezclan los dos caminos; ahí la afiliación sale del padrón. En B, C y Promocional es directa por definición, y en Federal A y Regional, indirecta.</p><table><tr><th>Camino</th><th>Cómo se obtuvo</th><th class="n">Clubes</th></tr>${[['directa', 'Directa (camino metropolitano)'], ['indirecta', 'Indirecta (camino del interior)'], ['pendiente', 'Pendiente']].map(([k, l]) => { const g = {}; ARGc.filter(c => c.afil === k).forEach(c => { const h = /^Deducida/.test(c.afilSt || '') ? 'Deducida por división' : /^Padrón/.test(c.afilSt || '') ? 'Padrón de Fútbol Interior' : /liga/i.test(c.afilSt || '') ? 'Por liga de origen' : 'Por región (a verificar)'; g[h] = (g[h] || 0) + 1; }); const e = Object.entries(g); return e.length ? e.map(([h, n]) => `<tr><td>${l}</td><td>${h}</td><td class="n">${n}</td></tr>`).join('') : `<tr><td>${l}</td><td>—</td><td class="n">0</td></tr>`; }).join('')}</table>
  <p class="mut">${DATA2.AF.filter(a => a.note).map(a => `<b>${esc(a.n)}</b>: ${esc(a.note)}`).join('<br>')}</p>
  <h3 style="margin-top:12px">Identidades para revisar</h3><table><tr><th>Registro A</th><th>Registro B</th><th>Estado</th></tr>${DATA2.FUS.concat(DATA2.HOM).map(x => `<tr><td>${esc(x.a)}</td><td>${esc(x.b)}</td><td>${esc(x.estado)}</td></tr>`).join('')}</table>
  <p class="mut">Inscripciones duplicadas en el escenario base: ${dupMsgs.length ? dupMsgs.map(x => esc(x.msg)).join('; ') : 'ninguna'}.</p>
  <h3 style="margin-top:12px">Torneos y ediciones internacionales</h3><table><tr><th>Dato</th><th>Estado</th><th>Fuente</th></tr>
  <tr><td>Argentinos en Libertadores 2026 (7)</td><td>${st('Listo')}</td><td>${lnk('espn_lib')}</td></tr>
  <tr><td>Resto de clasificados Libertadores y Sudamericana 2026</td><td>${st('Pendiente')}</td><td>Simulados hasta cargar el manual CONMEBOL</td></tr>
  <tr><td>Mundial de Clubes 2025: 32 clubes y grupos</td><td>${st('Listo')}</td><td>${lnk('fifa_cwc')}</td></tr>
  <tr><td>Campeones 2025 y finalistas Intercontinental 2026</td><td>${st('Listo')}</td><td>${lnk('fifa_ic')} · ${lnk('ic26')}</td></tr>
  <tr><td>Ligas extranjeras (UEFA, CAF, AFC, OFC, Concacaf)</td><td>${st('Pendiente')}</td><td>Catálogo de rivales, simulado</td></tr>
  <tr><td>Torneo Argentino del Interior 2027</td><td>${st('Pendiente')}</td><td>${lnk('tai')}</td></tr></table></div>`;
}
let LOCAL = null, LIGL = [], LIGM = {};
function loadLocal() {
  if (LOCAL) return; LOCAL = 'cargando';
  Promise.all(['ligas.json', 'clubes_locales.json'].map(f => fetch(f).then(r => { if (!r.ok) throw new Error(f); return r.json(); }))).then(([l, c]) => {
    LIGL = l;
    c.clubs.forEach(([id, name, loc, prov, region, fi, dept, how, ligas, raw]) => {
      if (DB.clubs[id]) return; const cl = E.colorsFor(name);
      DB.clubs[id] = { id, name, short: E.initials(name), city: loc, prov, region: region || 'Pampeana Norte', country: 'ARG', conf: 'CONMEBOL', afil: 'indirecta', afilSt: 'Inferida por liga de origen (verificar)', liga: ligas.map(i => l[i][1]).join(' · '), ligas, xid: fi ? { fi } : {}, alias: [raw], r: Math.round(32 + (U.hrand(id) - 0.5) * 8), c1: cl[0], c2: cl[1], crest: null, src: 'fi_ligas', ver: false, local: true, dept, deptHow: how };
    });
    c.links.forEach(([id, ligas, fi]) => { const k = DB.clubs[id]; if (!k) return; k.ligas = [...new Set((k.ligas || []).concat(ligas))]; if (fi) k.xid = Object.assign(k.xid || {}, { fi }); if (!k.liga) k.liga = ligas.map(i => l[i][1]).join(' · '); });
    Object.values(DB.clubs).forEach(k => (k.ligas || []).forEach(i => (LIGM[i] = LIGM[i] || []).push(k.id)));
    LOCAL = { ok: true }; render();
  }).catch(e => { LOCAL = { err: e.message }; render(); });
}
let LIGS = { reg: '', q: '', sel: null };
function dbLigas() {
  if (!LOCAL || LOCAL === 'cargando') return '<div class="card"><p>Cargando 271 ligas y sus clubes…</p></div>';
  if (LOCAL.err) return `<div class="card"><p>No se pudieron cargar las ligas (${esc(LOCAL.err)}).</p></div>`;
  const q = U.slug(LIGS.q), C2 = DATA2.COUNTS;
  const ls = LIGL.map((l, i) => ({ l, i })).filter(x => (!LIGS.reg || x.l[4] === (LIGS.reg === 'pend' ? '' : LIGS.reg)) && (!q || U.slug(x.l[1] + ' ' + x.l[2]).includes(q) || (LIGM[x.i] || []).some(id => U.slug(DB.clubs[id].name).includes(q))));
  const sel = LIGS.sel != null ? LIGL[LIGS.sel] : null, cl = sel ? (LIGM[LIGS.sel] || []).map(id => DB.clubs[id]) : [];
  return `<div class="card"><h3>Ligas locales del Consejo Federal</h3><p class="mut">${C2.ligas} ligas y ${C2.vinculos} vínculos club–liga, todos cargados en el catálogo (un club que figura en varias ligas es una sola identidad). Pertenecer a una liga no indica división ni temporada. Fuente: <a href="${esc(DATA.SRC.fi_ligas.url)}" target="_blank" rel="noopener">${esc(DATA.SRC.fi_ligas.label)}</a>.</p>
  <div class="row"><label class="f">Región<select data-c="ligReg">${opt('', 'Todas', LIGS.reg)}${DATA.REGIONS.map(r => opt(r, r + ' (' + (C2.ligasPorRegion[r] || 0) + ')', LIGS.reg)).join('')}${opt('pend', 'Región por confirmar (' + C2.ligasPend + ')', LIGS.reg)}</select></label><label class="f">Buscar liga, sede o club<input type="search" id="ligq" value="${esc(LIGS.q)}" placeholder="Ej: Laboulaye"></label><button class="btn" data-a="ligSearch">Buscar</button></div>
  <div class="grid g2" style="margin-top:10px"><div class="scroll" style="max-height:520px;overflow-y:auto"><table><tr><th>Liga</th><th>Sede</th><th class="n">Clubes</th></tr>${ls.map(x => `<tr${LIGS.sel === x.i ? ' class="rd"' : ''}><td><button class="btn sm" data-a="ligSel" data-i="${x.i}" style="text-align:left">${esc(x.l[1])}</button>${x.l[6] ? ' <span class="tag g">homologada</span>' : ''}${!x.l[4] ? ' <span class="tag w">región por confirmar</span>' : ''}</td><td>${esc(x.l[2])}, ${esc(x.l[3])}</td><td class="n">${x.l[8]}</td></tr>`).join('')}</table></div>
  <div>${sel ? `<h3>${esc(sel[1])}</h3><p class="mut">${esc(sel[2])}, ${esc(sel[3])} · Región ${esc(sel[4] || 'por confirmar')} · <a href="${esc(sel[9])}" target="_blank" rel="noopener">ficha de la liga</a> · <button class="btn sm s" data-a="mapLiga" data-i="${LIGS.sel}">Ver en el mapa</button></p><table>${cl.map(c => `<tr><td>${crest(c.id, 26)}</td><td>${esc(c.name)}<div class="mut">${esc(c.city || 'localidad sin dato')} · ${esc(depName(c.dept) || 'departamento pendiente')}</div></td><td>${c.xid && c.xid.fi ? `<a href="https://www.futbolinterior.com.ar/escudos/ppal/ampesc.php?cod=${esc(c.xid.fi)}" target="_blank" rel="noopener">ficha</a>` : '<span class="tag o">sin ID</span>'}</td></tr>`).join('')}</table>` : '<p class="mut">Elegí una liga para ver sus clubes.</p>'}</div></div></div>`;
}
function dbClubs() {
  const q = U.slug(ST.cq), list = Object.values(DB.clubs).filter(c => !q || U.slug(c.name).includes(q)).sort((a, b) => a.name.localeCompare(b.name)).slice(0, 60), ce = ST.ce;
  return `<div class="row" style="margin-bottom:10px"><input type="search" data-i="cq" value="${esc(ST.cq)}" placeholder="Buscar club" aria-label="Buscar club"><button class="btn s" data-a="clubNew">Crear club</button></div>${ce ? pClub(ce) : ''}
  <div id="dblist" class="grid g3">${list.map(c => `<button class="club" data-a="clubEdit" data-id="${esc(c.id)}">${crest(c.id, 36)}<span style="min-width:0"><b class="cl" style="display:block">${esc(c.name)}</b><span class="mut">${esc(c.country)} · ${c.ver ? 'verificado' : 'sin verificar'}</span></span></button>`).join('')}</div>`;
}
function pClub(c) {
  const custom = Object.values(P.scns);
  return `<div class="card" style="margin-bottom:12px" id="pce"><h3>${c.isNew ? 'Nuevo club' : esc(c.name)}</h3><div class="row" style="margin-bottom:8px">${crest(c.id, 64)}<label class="f">Escudo (imagen)<input type="file" accept="image/*" data-c="crestFile"></label>${c.crest ? '<button class="btn sm" data-a="crestDel">Quitar escudo</button>' : ''}</div>
  <div class="fl">${[['name', 'Nombre'], ['short', 'Iniciales'], ['city', 'Ciudad'], ['prov', 'Provincia'], ['country', 'País (código)']].map(([k, l]) => `<label class="f">${l}<input id="ce_${k}" value="${esc(c[k] || '')}"></label>`).join('')}
  <label class="f">Región<select id="ce_region">${opts(['AMBA', 'Exterior'].concat(DATA.REGIONS), c.region)}</select></label><label class="f">Afiliación<select id="ce_afil">${opts([['directa', 'Directa a AFA (camino metropolitano)'], ['indirecta', 'Por liga local (camino del interior)'], ['pendiente', 'Pendiente'], ['-', 'No aplica']], c.afil)}</select></label><label class="f">Nivel (30-95)<input id="ce_r" type="number" min="30" max="95" value="${c.r}"></label><label class="f">Color 1<input id="ce_c1" type="color" value="${/^#/.test(c.c1) ? esc(c.c1) : '#2f6fa8'}"></label><label class="f">Color 2<input id="ce_c2" type="color" value="${/^#/.test(c.c2) ? esc(c.c2) : '#ffffff'}"></label>
  ${custom.length ? `<label class="f">Inscribir en escenario editable<select id="ce_scn">${opt('', 'No inscribir', '')}${custom.map(s => s.divs.map(d => opt(s.id + '|' + d.id, s.name + ' · ' + d.name, '')).join('')).join('')}</select></label>` : ''}</div>
  <p class="mut">${c.src ? 'Fuente de la inscripción: ' + esc((DATA.SRC[c.src] || {}).label || c.src) : 'Sin fuente: dato pendiente de verificar'}<br>Departamento: ${esc(depName(c.dept) || 'pendiente')}${c.deptHow ? ' (' + esc(c.deptHow) + ')' : ''}<br>Afiliación: ${esc(c.afil)}${c.afilSt ? ' · ' + esc(c.afilSt) : ''}${c.liga ? '<br>Liga de origen: ' + esc(c.liga) : ''}${c.alias && c.alias.length ? '<br>Alias: ' + c.alias.map(esc).join(', ') : ''}${c.xid && c.xid.fi ? `<br>Fútbol Interior: <a href="https://www.futbolinterior.com.ar/escudos/ppal/ampesc.php?cod=${esc(c.xid.fi)}" target="_blank" rel="noopener">ficha ${esc(c.xid.fi)}</a>` : ''}${c.cwc25 ? '<br>Mundial de Clubes 2025: grupo ' + esc(c.cwc25) : ''}${c.obs ? '<br>' + esc(c.obs) : ''}</p>
  <div class="row"><button class="btn p" data-a="clubSave">Guardar club</button><button class="btn" data-a="clubClose">Cerrar</button></div></div>`;
}
const CSV_TPL = 'nombre;corto;ciudad;provincia;region;pais;afiliacion;nivel;division;zona;fuente\nClub Atlético Ejemplo;CAE;Villa María;Córdoba;Centro;ARG;indirecta;45;r_cen;1;Liga Villamariense';
function dbCsv() {
  const custom = Object.values(P.scns);
  return `<div class="card"><h3>Importar catálogo en CSV</h3><p class="mut">Separador punto y coma o coma. Columnas: ${esc(CSV_TPL.split('\n')[0])}. La columna división usa el código de la división (lpf, pn, b, c, prom, fa, r_cen, r_cuy, r_lnor, r_lsur, r_nor, r_pnor, r_psur, r_pat) y solo inscribe en escenarios editables.</p>
  <div class="row"><label class="f">Archivo<input type="file" accept=".csv,text/csv,text/plain" data-c="csvFile"></label><label class="f">Inscribir en<select id="csv_scn">${opt('', 'Solo catálogo', '')}${custom.map(s => opt(s.id, s.name, '')).join('')}</select></label></div>
  <textarea id="csv_txt" aria-label="CSV">${esc(CSV_TPL)}</textarea><div class="row" style="margin-top:8px"><button class="btn p" data-a="csvImport">Importar</button><button class="btn" data-a="copy" data-t="csv_txt">Copiar plantilla</button></div>${ST.csvMsg ? `<p class="warn">${esc(ST.csvMsg)}</p>` : ''}${!custom.length ? '<p class="mut">Para inscribir clubes en divisiones, duplicá antes el escenario base.</p>' : ''}</div>`;
}
function dbJson() {
  const out = P.save ? JSON.stringify({ tipo: 'fa26-partida', v: 1, save: P.save, clubes: P.clubs }) : '';
  return `<div class="grid g2"><div class="card"><h3>Exportar partida</h3>${P.save ? `<p class="mut">${(out.length / 1024).toFixed(0)} KB. Copialo y guardalo en un archivo .json.</p><textarea id="json_out" readonly aria-label="Partida exportada">${esc(out)}</textarea><button class="btn p" data-a="copy" data-t="json_out">Copiar JSON</button>` : '<p class="mut">No hay carrera en curso.</p>'}</div>
  <div class="card"><h3>Importar partida</h3><label class="f">Archivo .json<input type="file" accept=".json,application/json" data-c="jsonFile"></label><textarea id="json_in" aria-label="Pegar partida" placeholder="Pegá acá el JSON de una partida"></textarea><button class="btn p" data-a="jsonImport">Cargar partida</button>${ST.jsonMsg ? `<p class="warn">${esc(ST.jsonMsg)}</p>` : ''}</div></div>`;
}
function dbScn() {
  return `<div class="grid g2">${Object.values(allScns()).map(s => `<div class="card"><h3>${esc(s.name)}</h3><p class="mut">${s.base ? 'Base, solo lectura' : 'Editable'} · temporada inicial ${s.season} · ${s.divs.length} divisiones · ${s.divs.reduce((a, d) => a + E.clubsOf(s, d.id).length, 0)} clubes · ${s.comps.length} copas</p>
  ${!s.base ? `<label class="f">Nombre<input data-c="scnName" data-id="${esc(s.id)}" value="${esc(s.name)}"></label>` : ''}<div class="row" style="margin-top:8px"><button class="btn sm" data-a="dupScn" data-id="${esc(s.id)}">Duplicar</button>${!s.base ? `<button class="btn sm" data-a="scnEdit" data-id="${esc(s.id)}">Editar</button><button class="btn sm" data-a="scnDel" data-id="${esc(s.id)}">${ST.del === s.id ? 'Confirmar borrado' : 'Borrar'}</button>` : ''}</div></div>`).join('')}</div>`;
}
function dbMan() {
  const ents = [];
  Object.entries(P.manual.ext).forEach(([k, v]) => Object.entries(v).forEach(([y, id]) => ents.push({ g: 'ext', k, y, id })));
  Object.entries(P.manual.comp).forEach(([k, v]) => Object.entries(v).forEach(([y, id]) => ents.push({ g: 'comp', k, y, id })));
  const ctys = [...new Set(Object.values(DB.clubs).filter(c => c.country !== 'ARG').map(c => c.country))].sort();
  const keys = Object.entries(EXTKEYS).map(([k, l]) => ['ext:' + k, l]).concat([['comp:lib', 'Copa Libertadores'], ['comp:sud', 'Copa Sudamericana'], ['comp:ca', 'Copa Argentina'], ['comp:ic', 'Copa Intercontinental']]);
  return `<div class="grid g2"><div class="card"><h3>Cargar campeón manual</h3><p class="mut">Reemplaza la simulación en segundo plano. Sirve para cupos de Recopa, Intercontinental y ciclos del Mundial de Clubes.</p><div class="fl"><label class="f">Competición<select id="mn_k">${opts(keys, '')}</select></label><label class="f">Temporada<input id="mn_y" type="number" value="${P.save ? P.save.season : 2026}"></label><label class="f">Club${clubSelect('id="mn_c"', '')}</label></div><button class="btn p" data-a="manSave" style="margin-top:8px">Guardar</button>
  ${ents.length ? `<table style="margin-top:10px">${ents.map(x => `<tr><td>${esc(x.g === 'ext' ? EXTKEYS[x.k] : x.k)}</td><td>${x.y}</td><td>${esc(cn(x.id))}</td><td><button class="btn sm" data-a="manDel" data-g="${x.g}" data-k="${esc(x.k)}" data-y="${x.y}">Quitar</button></td></tr>`).join('')}</table>` : ''}</div>
  <div class="card"><h3>Clasificación de una liga extranjera</h3><p class="mut">Un club por línea, en orden. Los nombres que no existan se crean como clubes nuevos de ese país.</p><div class="fl"><label class="f">País<select id="mq_c">${opts(ctys, 'BRA')}</select></label><label class="f">Temporada<input id="mq_y" type="number" value="${P.save ? P.save.season : 2025}"></label></div><textarea id="mq_t" aria-label="Clasificación"></textarea><button class="btn p" data-a="qualSave">Guardar clasificación</button></div></div>`;
}

/* ---------- Mapa ---------- */
let MAPD = null; const MV = { prov: null, mode: 'dept', sel: null, liga: null, q: '', gba: false };
const depName = id => id && DATA2.DEPN[id] || '';
const PNAME = Object.fromEntries(Object.entries(DATA2.PCODE).map(([k, v]) => [v, k]));
const GBA = ['Avellaneda', 'Lanús', 'Lomas de Zamora', 'Almirante Brown', 'Quilmes', 'Berazategui', 'Florencio Varela', 'Esteban Echeverría', 'Ezeiza', 'La Matanza', 'Morón', 'Tres de Febrero', 'General San Martín', 'Vicente López', 'San Isidro', 'San Fernando', 'Tigre', 'Malvinas Argentinas', 'San Miguel', 'José C. Paz', 'Hurlingham', 'Ituzaingó', 'Merlo', 'Moreno', 'Escobar', 'Pilar', 'Presidente Perón', 'San Vicente', 'Marcos Paz', 'General Rodríguez', 'La Plata', 'Berisso', 'Ensenada'];
const LPAL = ['#2f8fc6', '#ff7a1a', '#2f9e5b', '#8e5bd1', '#d94f6a', '#c79a00', '#1aa3a3', '#7a8c2a', '#b85c2e', '#4a63d6', '#d13fb0', '#5b8a6b'];
function loadMap() { if (MAPD) return; MAPD = 'cargando'; fetch('mapa.json').then(r => { if (!r.ok) throw new Error('mapa.json'); return r.json(); }).then(m => { m.bb = {}; m.provs.forEach(p => { m.bb[p[0]] = bbox(p[2]); }); MAPD = m; render(); }).catch(e => { MAPD = { err: e.message }; render(); }); }
function bbox(d) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const re = /(-?[\d.]+) (-?[\d.]+)/g; let m; while ((m = re.exec(d))) { const x = +m[1], y = +m[2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [x0, y0, x1, y1]; }
function provOf(c) { return c.dept ? c.dept.slice(0, 2) : (DATA2.PCODE[c.prov] || (c.prov === 'CABA' ? '02' : null)); }
function mapWorld() { return P.save ? P.save.world : (allScns()[ST.scn] || BASE); }
function clubsByProv() { const o = {}; Object.values(DB.clubs).forEach(c => { if (c.country !== 'ARG') return; const p = provOf(c); if (p) (o[p] = o[p] || []).push(c); }); return o; }
function scale(n, max) { if (!n) return 'var(--map0)'; const t = Math.min(1, Math.log(1 + n) / Math.log(1 + max)); return `hsl(${Math.round(50 - t * 44)},${Math.round(92 - t * 12)}%,${Math.round(72 - t * 36)}%)`; }
function legend(max) { return `<div class="row mleg" aria-hidden="true"><span>Sin clubes</span><i style="background:var(--map0)"></i>${[1, 3, 10, 30, max].filter((x, i, a) => x <= max && a.indexOf(x) === i).map(x => `<i style="background:${scale(x, max)}"></i>`).join('')}<span>Muchos clubes</span></div>`; }
function provOutlines(sw) { return MAPD.provs.map(p => `<path d="${p[2]}" fill="none" stroke="#1a1a1a" stroke-width="${sw}" pointer-events="none"/>`).join(''); }
const ARG_VB = () => { const b = Object.values(MAPD.bb).reduce((a, x) => [Math.min(a[0], x[0]), Math.min(a[1], x[1]), Math.max(a[2], x[2]), Math.max(a[3], x[3])], [1e9, 1e9, -1e9, -1e9]); return `${b[0] - 5} ${b[1] - 5} ${b[2] - b[0] + 10} ${b[3] - b[1] + 10}`; };
function vMapSub(idx, search) {
  const byD = {}; Object.values(DB.clubs).forEach(c => { if (c.country === 'ARG' && c.dept) (byD[c.dept] = byD[c.dept] || []).push(c); });
  const all = Object.entries(MAPD.deps).flatMap(([pc, D]) => D.list.map(d => [pc, ...d]));
  const max = Math.max(1, ...all.map(d => (byD[d[1]] || []).length)), sel = MV.sdep && all.find(d => d[1] === MV.sdep);
  const svg = `<svg viewBox="${ARG_VB()}" style="width:100%;max-height:82vh" role="group" aria-label="Mapa de Argentina por departamentos y partidos">${all.map(d => `<path d="${d[3]}" fill="${d[1] === MV.sdep ? '#1f6fd1' : scale((byD[d[1]] || []).length, max)}" stroke="#3a3a3a" stroke-width="0.25" data-a="mapSdep" data-d="${d[1]}" tabindex="0" role="button" aria-label="${esc(d[2])}, ${esc(PNAME[d[0]])}" style="cursor:pointer"><title>${esc(d[2])} (${esc(PNAME[d[0]])}): ${(byD[d[1]] || []).length} clubes</title></path>`).join('')}${provOutlines(1.1)}</svg>`;
  const row = c => { const dv = idx[c.id]; return `<tr><td>${crest(c.id, 26)}</td><td><b>${esc(c.name)}</b><div class="mut">${esc(c.city || 'localidad sin dato')}${c.liga ? ' · ' + esc(c.liga) : ''}</div></td><td>${dv ? `<span class="tag o">${esc(dv.name)}</span>` : '<span class="tag">Liga local</span>'}</td><td>${dv && !P.save ? `<button class="btn sm p" data-a="mapPick" data-id="${esc(c.id)}">Elegir</button>` : ''}</td></tr>`; };
  const top = all.slice().sort((a, b) => (byD[b[1]] || []).length - (byD[a[1]] || []).length).slice(0, 15);
  const panel = sel ? `<h3>${esc(sel[2])}</h3><p class="mut">${esc(PNAME[sel[0]])} · ${(byD[sel[1]] || []).length} clubes · ${(byD[sel[1]] || []).filter(c => idx[c.id]).length} en divisiones 2026 <button class="btn sm" data-a="mapProv" data-p="${sel[0]}">Ver la provincia</button></p><div class="scroll" style="max-height:62vh;overflow-y:auto"><table>${(byD[sel[1]] || []).slice().sort((a, b) => (idx[b.id] ? 1 : 0) - (idx[a.id] ? 1 : 0) || a.name.localeCompare(b.name)).map(row).join('') || '<tr><td>Sin clubes cargados.</td></tr>'}</table></div>`
    : `<h3>Los que más clubes tienen</h3><p class="mut">Tocá cualquier departamento o partido del mapa para ver sus clubes.</p><table>${top.map(d => `<tr><td><button class="btn sm" data-a="mapSdep" data-d="${d[1]}">${esc(d[2])}</button><div class="mut">${esc(PNAME[d[0]])}</div></td><td class="n">${(byD[d[1]] || []).length}</td></tr>`).join('')}</table>`;
  return `<h2>Mapa Argentina · subdivisiones</h2><p class="mut">Los ${all.length} departamentos y partidos del país, coloreados según cuántos clubes tienen. Las líneas gruesas son los límites provinciales.</p>${mapTabs()}${search}${legend(max)}
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));align-items:start">${svg}<div class="card">${panel}</div></div>`;
}
function mapTabs() { return `<div class="tabs"><button class="btn sm" data-a="mapSub" data-v="" aria-current="${!MV.sub}">Provincias</button><button class="btn sm" data-a="mapSub" data-v="1" aria-current="${!!MV.sub}">Mapa Argentina · subdivisiones</button></div>`; }
function vMap() {
  loadMap();
  if (!MAPD || MAPD === 'cargando' || !LOCAL || LOCAL === 'cargando') return '<h2>Mapa de clubes</h2><p>Cargando límites del IGN y clubes…</p>';
  if (MAPD.err || LOCAL.err) return `<h2>Mapa de clubes</h2><p>No se pudo cargar el mapa (${esc(MAPD.err || LOCAL.err)}).</p>`;
  const byP = clubsByProv(), w = mapWorld(), idx = clubIndex(w);
  const search = `<div class="row" style="margin:8px 0"><input type="search" id="mapq" value="${esc(MV.q)}" placeholder="Buscar un club o una localidad" aria-label="Buscar club"><button class="btn" data-a="mapSearch">Buscar</button></div>${MV.q ? mapResults(idx) : ''}`;
  if (MV.sub) return vMapSub(idx, search);
  if (!MV.prov) {
    const max = Math.max(...Object.values(byP).map(l => l.length)), b = Object.values(MAPD.bb).reduce((a, x) => [Math.min(a[0], x[0]), Math.min(a[1], x[1]), Math.max(a[2], x[2]), Math.max(a[3], x[3])], [1e9, 1e9, -1e9, -1e9]);
    const vb = `${b[0] - 5} ${b[1] - 5} ${b[2] - b[0] + 10} ${b[3] - b[1] + 10}`;
    const list = MAPD.provs.slice().sort((a, b) => a[1].localeCompare(b[1]));
    return `<h2>Mapa de clubes</h2>${mapTabs()}<p class="mut">Tocá una provincia para ver sus clubes por departamento o por liga regional. Límites: Instituto Geográfico Nacional, vía argentina-map-react (MIT). Localidades censales: INDEC/Georef, vía argentina-utils (MIT). Cada club se ubica por su localidad; si falta, por la sede de su liga, y queda indicado en su ficha.</p>${search}
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));align-items:start">
    ${legend(max)}<svg viewBox="${vb}" style="width:100%;max-height:78vh" role="group" aria-label="Mapa de Argentina">${MAPD.provs.map(p => `<path d="${p[2]}" fill="${scale((byP[p[0]] || []).length, max)}" stroke="#1a1a1a" stroke-width="0.9" data-a="mapProv" data-p="${p[0]}" tabindex="0" role="button" aria-label="${esc(p[1])}" style="cursor:pointer"><title>${esc(p[1])}: ${(byP[p[0]] || []).length} clubes</title></path>`).join('')}</svg>
    <div class="card"><h3>Provincias</h3><table><tr><th>Provincia</th><th class="n">En divisiones 2026</th><th class="n">Clubes</th></tr>${list.map(p => { const L = byP[p[0]] || []; return `<tr><td><button class="btn sm" data-a="mapProv" data-p="${p[0]}">${esc(p[1])}</button></td><td class="n">${L.filter(c => idx[c.id]).length}</td><td class="n">${L.length}</td></tr>`; }).join('')}</table></div></div>`;
  }
  const pc = MV.prov, D = MAPD.deps[pc], L = byP[pc] || [], byD = {};
  L.forEach(c => { (byD[c.dept || 'x'] = byD[c.dept || 'x'] || []).push(c); });
  let vb = D.vb;
  if (pc === '06' && MV.gba) { const ids = new Set(GBA.map(n => U.slug(n))); const bs = D.list.filter(d => ids.has(U.slug(d[1]))).map(d => bbox(d[2])); const b = bs.reduce((a, x) => [Math.min(a[0], x[0]), Math.min(a[1], x[1]), Math.max(a[2], x[2]), Math.max(a[3], x[3])], [1e9, 1e9, -1e9, -1e9]); vb = `${b[0]} ${b[1]} ${b[2] - b[0]} ${b[3] - b[1]}`; }
  const vw = +vb.split(' ')[2], sw = vw / 400;
  const ligas = [...new Set(L.flatMap(c => c.ligas || []))].sort((a, b) => (LIGM[b] || []).length - (LIGM[a] || []).length);
  const lcol = {}; ligas.forEach((li, i) => { lcol[li] = LPAL[i % LPAL.length]; });
  const dom = id => { const cnt = {}; (byD[id] || []).forEach(c => (c.ligas || []).forEach(li => { cnt[li] = (cnt[li] || 0) + 1; })); const e = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]; return e ? +e[0] : null; };
  const max = Math.max(1, ...D.list.map(d => (byD[d[0]] || []).length));
  const fill = d => { const n = (byD[d[0]] || []).length; if (MV.mode === 'dept') return MV.sel === d[0] ? 'var(--org)' : scale(n, max); if (MV.liga != null) return (byD[d[0]] || []).some(c => (c.ligas || []).includes(MV.liga)) ? lcol[MV.liga] : 'var(--card)'; const li = dom(d[0]); return li != null ? lcol[li] : 'var(--card)'; };
  const sede = MV.liga != null ? DATA2.LIGADEPT[MV.liga] : null;
  const dots = D.list.filter(d => (byD[d[0]] || []).some(c => idx[c.id])).map(d => `<circle cx="${d[3]}" cy="${d[4]}" r="${sw * 3.2}" fill="#fff" stroke="#0b2236" stroke-width="${sw}" pointer-events="none"/>`).join('');
  const svg = `<svg viewBox="${vb}" style="width:100%;max-height:78vh" role="group" aria-label="Mapa de ${esc(PNAME[pc])}">${D.list.map(d => `<path d="${d[2]}" fill="${fill(d)}" stroke="#0b2236" stroke-width="${d[0] === sede ? sw * 3 : sw * 0.8}" data-a="mapDept" data-d="${d[0]}" tabindex="0" role="button" aria-label="${esc(d[1])}" style="cursor:pointer"><title>${esc(d[1])}: ${(byD[d[0]] || []).length} clubes</title></path>`).join('')}${dots}${MV.sel ? (() => { const d = D.list.find(x => x[0] === MV.sel); return d ? `<text x="${d[3]}" y="${d[4]}" font-size="${sw * 13}" text-anchor="middle" font-weight="700" paint-order="stroke" stroke="#fff" stroke-width="${sw * 3}" fill="#0b2236" pointer-events="none">${esc(d[1])}</text>` : ''; })() : ''}</svg>`;
  const row = c => { const dv = idx[c.id]; return `<tr${P.save && c.id === P.save.club ? ' class="me"' : ''}><td>${crest(c.id, 26)}</td><td><b>${esc(c.name)}</b><div class="mut">${esc(c.city || 'localidad sin dato')}${c.liga ? ' · ' + esc(c.liga) : ''}</div></td><td>${dv ? `<span class="tag o">${esc(dv.name)}</span>` : '<span class="tag">Liga local</span>'}</td><td>${dv && !P.save ? `<button class="btn sm p" data-a="mapPick" data-id="${esc(c.id)}">Elegir</button>` : ''}</td></tr>`; };
  const sortC = a => a.slice().sort((x, y) => (idx[y.id] ? 1 : 0) - (idx[x.id] ? 1 : 0) || (idx[x.id] && idx[y.id] ? idx[x.id].level - idx[y.id].level : 0) || x.name.localeCompare(y.name));
  let panel;
  if (MV.mode === 'dept') {
    const sel = MV.sel && D.list.find(x => x[0] === MV.sel);
    panel = sel ? `<h3>${esc(sel[1])}</h3><p class="mut">${(byD[sel[0]] || []).length} clubes · ${(byD[sel[0]] || []).filter(c => idx[c.id]).length} en divisiones 2026</p><div class="scroll" style="max-height:60vh;overflow-y:auto"><table>${sortC(byD[sel[0]] || []).map(row).join('') || '<tr><td>Sin clubes cargados.</td></tr>'}</table></div>`
      : `<h3>Departamentos</h3><p class="mut">Tocá un departamento. El punto blanco marca departamentos con clubes en divisiones 2026.</p><div class="scroll" style="max-height:60vh;overflow-y:auto"><table>${D.list.slice().sort((a, b) => (byD[b[0]] || []).length - (byD[a[0]] || []).length).map(d => `<tr><td><button class="btn sm" data-a="mapDept" data-d="${d[0]}">${esc(d[1])}</button></td><td class="n">${(byD[d[0]] || []).filter(c => idx[c.id]).length}</td><td class="n">${(byD[d[0]] || []).length}</td></tr>`).join('')}</table></div>`;
  } else {
    if (MV.liga != null) {
      const lc = (LIGM[MV.liga] || []).map(id => DB.clubs[id]), g = {}; lc.forEach(c => { (g[depName(c.dept) || 'Departamento pendiente'] = g[depName(c.dept) || 'Departamento pendiente'] || []).push(c); });
      const l = LIGL[MV.liga];
      panel = `<h3><span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:${lcol[MV.liga] || '#999'}"></span> ${esc(l[1])}</h3><p class="mut">Sede: ${esc(l[2])} (${esc(depName(sede) || '?')}, borde grueso) · ${lc.length} clubes${l[6] ? ' · homologada al 29/07/2026' : ''} <button class="btn sm" data-a="mapLiga" data-i="">Todas las ligas</button></p><div class="scroll" style="max-height:60vh;overflow-y:auto">${Object.entries(g).sort().map(([dn, cs]) => `<h3 style="font-size:15px;margin-top:8px">${esc(dn)}</h3><table>${sortC(cs).map(row).join('')}</table>`).join('')}</div>`;
    } else panel = `<h3>Ligas regionales</h3><p class="mut">Cada departamento toma el color de la liga con más clubes en él. Tocá una liga para ver sus clubes.</p><div class="scroll" style="max-height:60vh;overflow-y:auto"><table>${ligas.map(li => `<tr><td><span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:${lcol[li]}"></span></td><td><button class="btn sm" data-a="mapLiga" data-i="${li}" style="text-align:left">${esc(LIGL[li][1])}</button><div class="mut">${esc(LIGL[li][2])}${LIGL[li][3] !== PNAME[pc] ? ', ' + esc(LIGL[li][3]) : ''}</div></td><td class="n">${(LIGM[li] || []).length}</td></tr>`).join('') || '<tr><td>Sin ligas del Consejo Federal: los clubes de esta jurisdicción están afiliados directamente a AFA.</td></tr>'}</table></div>`;
  }
  const pend = (byD.x || []).length;
  return `<div class="row"><button class="btn" data-a="mapBack">← Argentina</button><h2 style="margin:0;flex:1">${esc(PNAME[pc])}</h2></div>
  <p class="mut">${L.length} clubes · ${L.filter(c => idx[c.id]).length} en divisiones 2026 · ${ligas.length} ligas${pend ? ` · ${pend} sin departamento` : ''}</p>
  <div class="row"><button class="btn sm" data-a="mapMode" data-v="dept" aria-current="${MV.mode === 'dept'}" style="${MV.mode === 'dept' ? 'background:var(--ink);color:var(--bg)' : ''}">Por departamento</button><button class="btn sm" data-a="mapMode" data-v="liga" style="${MV.mode === 'liga' ? 'background:var(--ink);color:var(--bg)' : ''}">Por liga regional</button>${pc === '06' ? `<button class="btn sm" data-a="mapGba">${MV.gba ? 'Ver toda la provincia' : 'Acercar al Gran Buenos Aires'}</button>` : ''}</div>${search}
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));align-items:start;margin-top:8px">${svg}<div class="card">${panel}</div></div>`;
}
function mapResults(idx) {
  const q = U.slug(MV.q); const r = Object.values(DB.clubs).filter(c => c.country === 'ARG' && (U.slug(c.name).includes(q) || U.slug(c.city).includes(q))).slice(0, 25);
  return `<div class="card" style="margin-bottom:8px"><table>${r.map(c => `<tr><td>${crest(c.id, 22)}</td><td>${esc(c.name)}<div class="mut">${esc(c.city || '')} · ${esc(depName(c.dept) || 'sin departamento')}, ${esc(PNAME[provOf(c)] || c.prov)}</div></td><td><button class="btn sm" data-a="mapGo" data-id="${esc(c.id)}">Ver en el mapa</button></td></tr>`).join('') || '<tr><td>Sin resultados.</td></tr>'}</table></div>`;
}
/* ---------- Acciones ---------- */
function runSim(stop) { const s = P.save; let n = 0, last = []; while (s.phase !== 'end' && n++ < 600) { last = E.playFecha(s, {}); if (stop && stop()) break; } ST.last = { type: 'fecha', items: last.map(x => ({ m: x.m, label: x.label })) }; persist(); render(); }
const A = {
  go(d) { ST.view = d.v; if (d.v === 'ed') ST.ed = null; render(); scrollTo(0, 0); },
  sub(d) { ST.sub = d.v; render(); },
  pick(d) { ST.pick = d.id; ST.confirmNew = false; render(); },
  mode(d) { ST.mode = d.v; ST.confirmNew = false; render(); },
  fdivPick(d) { ST.f.div = d.v; ST.f.q = ''; render(); scrollTo(0, 0); },
  pyrBack() { ST.f = { q: '', prov: '', div: '', reg: '' }; render(); },
  start() {
    if (P.save && !ST.confirmNew) { ST.confirmNew = true; render(); return; }
    const scn = allScns()[ST.scn] || BASE;
    if (ST.mode !== 'afa' && !ST.pick) return;
    const L = ST.mode !== 'afa' && !clubIndex(scn)[ST.pick] ? ligaOf(scn, ST.pick) : null;
    if (L) L.clubs.forEach(c => { P.clubs[c.id] = c; });
    DB.hist = hist(); P.save = E.newCareer(scn, ST.mode === 'afa' ? null : ST.pick, L ? E.ligaOps(scn, L) : null); P.save.mode = ST.mode;
    Object.entries(P.manual.qual).forEach(([c, v]) => { P.save.manualQual[c] = Object.assign({}, v); });
    ST.view = 'car'; ST.sub = 'fecha'; ST.last = null; ST.pick = null; ST.confirmNew = false; persist(); render(); scrollTo(0, 0);
  },
  play() { const s = P.save, list = E.collect(s), mine = list.filter(x => x.m.h === s.club || x.m.a === s.club); if (!mine.length) { finishFecha({}); return; } mgStart(mine); },
  simF() { finishFecha({}); },
  simNext() { const s = P.save; runSim(() => E.collect(s, true).some(x => x.m.h === s.club || x.m.a === s.club)); },
  simAll() { runSim(); },
  endSeason() { const y = P.save.season, mv = E.endSeason(P.save); ST.last = { type: 'season', y, moves: mv }; ST.sub = 'fecha'; ST.cup = null; persist(); render(); },
  mgShot(d) { mgShot(+d.z); }, mgAuto() { mgAuto(); }, mgNext() { miniStop(); MG.i++; mgNext(); },
  cupOpen(d) { ST.cup = d.id; ST.sub = 'copas'; render(); },
  cupConfirm(d) { E.confirmEdition(P.save, P.save.eds[d.id]); persist(); render(); },
  edOpen() { ST.view = 'ed'; ST.ed = null; render(); },
  edMode(d) { edInit(d.v); render(); },
  edTab(d) { ST.ed.tab = d.v; ST.ed.open = null; ST.prev = null; render(); },
  wzKind(d) { if (d.v === 'cop' || d.v === 'pyr') { ST.ed.tab = d.v; render(); return; } ST.wz = Object.assign(ST.wz || {}, { k: d.v || null, done: null, to: null, f: null, g: null }); render(); },
  wzK(d) { ST.wz.K = +d.v; render(); },
  wzStep(d) { const z = ST.wz, [a, b] = d.k.split('.'); if (b) z[a][b] = Math.max(0, (+z[a][b] || 0) + +d.d); else z[a] = Math.max(0, (+z[a] || 0) + +d.d); render(); },
  wzGo() { wzSubmit(wzBuild('size')); },
  wzWithdraw() { ST.wz.rej = null; render(); },
  edWithdraw() { ST.ed.rej = null; render(); },
  edDecree() { const e = ST.ed, v = e.rej; E.voteApply(P.save, v, true); P.save.log.push({ s: P.save.season, t: 'Decreto: ' + e.ops.filter(o => !o.ok).map(o => o.label || o.op).join(', ') }); e.ops.forEach(o => { o.ok = true; }); e.rej = null; A.edApply({ force: true }); },
  wzDecree() { const r = ST.wz.rej; ST.wz.rej = null; E.voteApply(P.save, r.v, true); P.save.log.push({ s: P.save.season, t: 'Decreto: ' + r.b.msg }); wzCommit(r.b.op, `impusiste por decreto: ${r.b.msg}`); },
  confianza() { const r = E.confianza(P.save); ST.flash = r.ok ? `Ganaste el voto de confianza con ${Math.round(r.pct * 100)}%.` : `Perdiste el voto de confianza (${Math.round(r.pct * 100)}%).`; persist(); render(); },
  wzSave(d) { wzSubmit(wzBuild(d.v)); },
  qDel(d) { P.save.queue.splice(+d.i, 1); if (ST.ed && ST.ed.mode === 'queue') ST.ed.ops = U.clone(P.save.queue); persist(); render(); },
  planCancel(d) { E.cancelPlan(P.save.world, d.pid, P.save.season + 1); P.save.log.push({ s: P.save.season, t: 'Plan cancelado: ' + ((P.save.world.plans || {})[d.pid] || {}).title }); persist(); render(); },
  edOpenP(d) { ST.ed.open = { k: d.k, id: d.id }; render(); },
  edClose() { ST.ed.open = null; render(); },
  newDiv() { const name = $('#nd_name').value.trim() || 'Nueva división'; let id = 'd_' + U.slug(name); while (W().divs.some(x => x.id === id)) id += '2'; pushOp({ op: 'div_add', div: { id, name, level: +$('#nd_lvl').value || 4, fmt: { groups: +$('#nd_g').value || 0, rounds: 2 }, rules: { up: $('#nd_up').value || null, asc: $('#nd_up').value ? 1 : 0, ascMode: 'tabla', red: { n: 0, legs: 1 }, prom: { n: 0, legs: 2 }, desc: 0, descZona: false, down: { mode: 'fijo', to: null } } } }); },
  saveRules(d) { const g = id => $('#' + id).value, dv = W().divs.find(x => x.id === d.id) || { fmt: {} }; const full = { name: g('r_name'), level: +g('r_level'), regionKey: g('r_reg') || null, fmt: { groups: +g('r_groups'), rounds: +g('r_rounds'), liga: g('r_liga') !== '0', clasicos: g('r_clas') === '1', cortos: (g('r_ap') === '1' || g('r_cl') === '1' || dv.fmt.cortos) ? Object.assign({ names: ['Apertura', 'Clausura'], top: 16 }, dv.fmt.cortos || {}, { ap: g('r_ap') === '1', cl: g('r_cl') === '1' }) : undefined }, rules: { descProm: +g('r_dprom'), promY: +g('r_promY') || 3, up: g('r_up') || null, asc: +g('r_asc'), ascMode: g('r_ascMode'), red: { n: +g('r_red'), legs: +g('r_redl') }, prom: { n: +g('r_prom'), legs: +g('r_proml') }, desc: +g('r_desc'), descZona: g('r_descZ') === '1', down: { mode: g('r_dmode'), to: g('r_dto') || null, directa: g('r_ddir') || null, indirecta: g('r_dind') || null } } };
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), patch = {};
    ['name', 'level', 'regionKey'].forEach(k => { if (!same(full[k], dv[k] == null ? null : dv[k])) patch[k] = full[k]; });
    const fm = {}; Object.keys(full.fmt).forEach(k => { const cur = dv.fmt[k], nv = full.fmt[k]; const def = { liga: true, clasicos: false }[k]; if (!same(nv, cur === undefined ? def : cur)) fm[k] = nv; }); if (Object.keys(fm).length) patch.fmt = fm;
    const ru = {}; Object.keys(full.rules).forEach(k => { const cur = (dv.rules || {})[k], def = { descProm: 0, promY: 3 }[k]; if (!same(full.rules[k], cur === undefined ? def : cur)) ru[k] = full.rules[k]; }); if (Object.keys(ru).length) patch.rules = ru;
    if (!Object.keys(patch).length) { ST.ed.open = null; render(); return; }
    pushOp({ op: 'div_set', id: d.id, patch }); },
  merge(d) { pushOp({ op: 'div_merge', a: d.id, b: $('#m_b').value, name: $('#m_name').value, groups: +$('#m_g').value }); },
  delDiv(d) { const up = {}; document.querySelectorAll('[data-up]').forEach(s => { up[s.dataset.up] = s.value || null; }); pushOp({ op: 'div_del', id: d.id, dest: $('#x_dest').value, upRepl: up }); },
  crossSave(d) { const x = { id: d.id || U.uid('x_'), name: $('#c_name').value, per: +$('#c_per').value, to: $('#c_to').value, n: +$('#c_n').value, legs: +$('#c_legs').value, neutral: $('#c_neu').value === '1', from: [...document.querySelectorAll('.c_from:checked')].map(i => i.value) }; pushOp(d.id ? { op: 'cross_set', id: d.id, cross: x } : { op: 'cross_add', cross: x }); },
  crossDel(d) { pushOp({ op: 'cross_del', id: d.id }); },
  compNew() { const k = $('#tplSel').value, T = E.templates(); let c = k === 'vacia' ? { id: 'c', name: 'Nueva copa', scope: 'nacional', every: 1, first: 2027, window: [.1, .9], trophy: 'Nueva copa', slots: [], stages: [] } : U.clone(T[k]); delete c.tpl; const w = W(); if (k === 'tpl_lib_liga' && w.comps.some(x => x.id === 'lib')) { ST.ed.cmp = { orig: 'lib', c }; ST.prev = null; render(); return; } let id = c.id; while (w.comps.some(x => x.id === id)) id = c.id + '_' + Math.random().toString(36).slice(2, 5); c.id = id; ST.ed.cmp = { orig: null, c }; ST.prev = null; render(); },
  compEdit(d) { ST.ed.cmp = { orig: d.id, c: U.clone(W().comps.find(c => c.id === d.id)) }; ST.prev = null; render(); },
  compDup(d) { const c = U.clone(W().comps.find(c => c.id === d.id)); c.id = c.id + '_' + Math.random().toString(36).slice(2, 5); c.name = c.name + ' (versión propia)'; c.trophy = c.name; delete c.manual; ST.ed.cmp = { orig: null, c }; ST.prev = null; render(); },
  compDel(d) { pushOp({ op: 'comp_del', id: d.id }); },
  compCancel() { ST.ed.cmp = null; ST.prev = null; render(); },
  compSave() { const m = ST.ed.cmp; ST.ed.cmp = null; ST.prev = null; pushOp(m.orig ? { op: 'comp_set', id: m.orig, comp: m.c } : { op: 'comp_add', comp: m.c }); },
  compPrev() {
    const c = ST.ed.cmp.c, w = W(); const k = w.comps.findIndex(x => x.id === (ST.ed.cmp.orig || c.id)); if (k >= 0) w.comps[k] = c; else w.comps.push(c);
    const base = ST.ed.mode === 'queue' ? P.save.season + 1 : (allScns()[ST.ed.scnId] || BASE).season, y = E.nextEdition(c, base);
    DB.hist = hist(); const ctx = E.previewCtx(w, y, ST.ed.mode === 'queue' ? P.save : null); ctx.season = y;
    const r = E.resolveSlots(ctx, c, y, { preview: true }); ST.prev = { y, list: r.entrants, notes: r.notes }; render();
  },
  slotAdd() { const c = ST.ed.cmp.c; c.slots.push({ id: U.uid('s'), label: 'Nuevo cupo', src: { t: 'div_pos', div: 'lpf', from: 1 }, n: 1, stage: (c.stages[0] || {}).id, vac: 'siguiente' }); render(); },
  slotDel(d) { ST.ed.cmp.c.slots.splice(+d.i, 1); render(); },
  slotUp(d) { const a = ST.ed.cmp.c.slots, i = +d.i; if (i > 0) { [a[i - 1], a[i]] = [a[i], a[i - 1]]; ST.ed.cmp.c.prio = a.map(s => s.id); } render(); },
  slotClubDel(d) { ST.ed.cmp.c.slots[+d.i].src.clubs.splice(+d.k, 1); render(); },
  stAdd(d) { const c = ST.ed.cmp.c, id = d.v + (c.stages.length + 1); c.stages.push(d.v === 'ko' ? { id, name: 'Eliminación directa', type: 'ko', size: 16, legs: 2, finalLegs: 1, until: 1, pairing: 'seed', home: 'normal', finalNeutral: true, kotb: 'penales', out: [] } : d.v === 'groups' ? { id, name: 'Grupos', type: 'groups', size: 16, groups: 4, legs: 2, tb: ['pts', 'dg', 'gf', 'gv'], avoid: 'country', out: [] } : { id, name: 'Fase liga', type: 'league', size: 36, rivals: 8, tb: ['pts', 'dg', 'gf', 'gv'], out: [] }); render(); },
  stDel(d) { ST.ed.cmp.c.stages.splice(+d.i, 1); render(); },
  stUp(d) { const a = ST.ed.cmp.c.stages, i = +d.i; if (i > 0) [a[i - 1], a[i]] = [a[i], a[i - 1]]; render(); },
  outAdd(d) { const st = ST.ed.cmp.c.stages[+d.i]; (st.out = st.out || []).push(st.type === 'ko' ? { sel: 'ganadores', dest: { t: 'fuera' } } : { sel: 'pos', from: 1, to: 1, dest: { t: 'fuera' } }); render(); },
  outDel(d) { ST.ed.cmp.c.stages[+d.i].out.splice(+d.k, 1); render(); },
  plNew(d) { ST.ed.zs = undefined; ST.ed.plan = d.v === 'ej' ? planExample() : planBlank(); planSave(); render(); },
  plReset() { ST.ed.plan = null; ST.ed.zs = null; P.planDraft = null; ST.ed.ops = ST.ed.ops.filter(o => o.op !== 'restructure'); persist(); render(); },
  plAdd() { const pl = ST.ed.plan, L = pl.levels[pl.levels.length - 1]; if (L.all) { L.all = false; L.n = L.n || 20; } L.desc = L.desc || 2; pl.levels.push({ name: 'Nivel ' + (pl.levels.length + 1), zs: L.zs || '', all: true, n: 0, groups: 1, rounds: 2, asc: (+L.desc || 2), red: 0, prom: 0, desc: 0 }); planSave(); render(); },
  plDel(d) { const pl = ST.ed.plan; pl.levels.splice(+d.i, 1); const L = pl.levels[pl.levels.length - 1]; L.desc = 0; planSave(); render(); },
  plMove(d) { const pl = ST.ed.plan, i = +d.i, j = i + +d.v; [pl.levels[i], pl.levels[j]] = [pl.levels[j], pl.levels[i]]; planSave(); render(); },
  plToDraft() { const e = ST.ed; e.ops = e.ops.filter(o => o.op !== 'restructure'); const op = { op: 'restructure', plan: U.clone(e.plan) }; op.label = E.opLabel(W(), op); e.ops.unshift(op); e.tab = 'prev'; render(); scrollTo(0, 0); },
  zsEdit(d) { ST.ed.zs = ST.ed.zs === d.v ? null : d.v; ST.ed.zprov = null; ST.ed.brush = null; render(); },
  zsNew() { const pl = ST.ed.plan; let k = 'zs' + (Object.keys(pl.zonesets).length + 1); while (pl.zonesets[k]) k += 'x'; pl.zonesets[k] = { name: 'Mis zonas', zones: [{ id: 'a', name: 'Zona A', color: LPAL[0], keys: [] }, { id: 'b', name: 'Zona B', color: LPAL[1], keys: [] }] }; ST.ed.zs = k; planSave(); render(); },
  zsClose() { ST.ed.zs = null; ST.ed.zprov = null; render(); },
  zView(d) { ST.ed.zview = d.v; ST.ed.zprov = null; render(); },
  zBrush(d) { ST.ed.brush = d.v; render(); },
  zAdd() { const zs = ST.ed.plan.zonesets[ST.ed.zs]; let n = zs.zones.length, id = 'z' + n; while (zs.zones.some(z => z.id === id)) id += 'x'; zs.zones.push({ id, name: 'Zona ' + String.fromCharCode(65 + n), color: LPAL[n % LPAL.length], keys: [] }); ST.ed.brush = id; planSave(); render(); },
  zDel(d) { const zs = ST.ed.plan.zonesets[ST.ed.zs]; zs.zones = zs.zones.filter(z => z.id !== d.v); planSave(); render(); },
  zProv(d) { ST.ed.zprov = d.v || null; render(); },
  zPaint(d) {
    const e = ST.ed, zs = e.plan.zonesets[e.zs], b = zs.zones.find(z => z.id === e.brush) || zs.zones[0]; if (!b) return; const k = d.k;
    if (k.length === 2) zs.zones.forEach(z => { z.keys = z.keys.filter(x => x !== k && x.slice(0, 2) !== k); });
    else zs.zones.forEach(z => { z.keys = z.keys.filter(x => x !== k); });
    b.keys.push(k);
    if (k.length > 2) { const pz = zs.zones.find(z => z.keys.includes(k.slice(0, 2))); if (pz === b) b.keys = b.keys.filter(x => x !== k); }
    planSave(); render();
  },
  opDel(d) { ST.ed.ops.splice(+d.i, 1); render(); },
  edApply(d) {
    const e = ST.ed, w = W();
    if (asamblea() && !(d && d.force)) { const u = edUnvoted(); if (u.ops.length) { const v = E.vote(P.save, u.w, u.ops); if (!v.pass) { e.rej = v; render(); return; } E.voteApply(P.save, v); u.ops.forEach(o => { o.ok = true; }); } }
    e.rej = null;
    if (e.mode === 'queue') { P.save.queue = U.clone(e.ops); }
    else { const s = P.scns[e.scnId]; if (!s) return; Object.assign(s, { divs: w.divs, comps: w.comps, crosses: w.crosses, regs: w.regs, sched: w.sched || {}, plans: w.plans || {} }); e.ops = []; }
    persist(); e.tab = 'asis'; render();
  },
  dupScn(d) { const s = U.clone(allScns()[d.id]); s.id = U.uid('esc'); s.base = false; s.name = 'Copia de ' + s.name; P.scns[s.id] = s; persist(); ST.scn = s.id; if (ST.view === 'ed') { ST.ed = { mode: 'scn', scnId: s.id, ops: [], tab: 'asis', open: null, cmp: null }; } render(); },
  scnEdit(d) { ST.view = 'ed'; ST.ed = { mode: 'scn', scnId: d.id, ops: [], tab: 'asis', open: null, cmp: null }; render(); },
  scnDel(d) { if (ST.del !== d.id) { ST.del = d.id; render(); return; } delete P.scns[d.id]; ST.del = null; if (ST.scn === d.id) ST.scn = 'base'; persist(); render(); },
  dbTab(d) { ST.dbtab = d.v; render(); },
  mapProv(d) { MV.sub = false; MV.prov = d.p; MV.sel = null; MV.liga = null; MV.gba = false; render(); scrollTo(0, 0); },
  mapBack() { MV.prov = null; MV.sel = null; MV.liga = null; render(); },
  mapDept(d) { if (MV.mode === 'liga') { const id = d.d, cs = Object.values(DB.clubs).filter(c => c.dept === id); const cnt = {}; cs.forEach(c => (c.ligas || []).forEach(li => { cnt[li] = (cnt[li] || 0) + 1; })); const e = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]; if (e) MV.liga = +e[0]; } else MV.sel = d.d; render(); },
  mapMode(d) { MV.mode = d.v; render(); },
  mapGba() { MV.gba = !MV.gba; render(); },
  mapLiga(d) { if (d.i === '') { MV.liga = null; render(); return; } const li = +d.i; MV.liga = li; MV.mode = 'liga'; const sd = DATA2.LIGADEPT[li]; MV.prov = sd ? sd.slice(0, 2) : (DATA2.PCODE[LIGL[li][3]] || MV.prov); ST.view = 'map'; render(); },
  mapSearch() { MV.q = $('#mapq').value; render(); },
  mapGo(d) { const c = DB.clubs[d.id]; MV.prov = provOf(c); MV.mode = 'dept'; MV.sel = c.dept; MV.q = ''; MV.gba = MV.prov === '06' && GBA.some(n => U.slug(n) === U.slug(depName(c.dept))); render(); },
  mapSub(d) { MV.sub = !!d.v; MV.prov = null; render(); },
  mapSdep(d) { MV.sdep = MV.sdep === d.d ? null : d.d; render(); },
  mapPick(d) { const w = mapWorld(); ST.pick = d.id; if (ST.mode === 'afa') ST.mode = 'club'; ST.confirmNew = false; if (!P.save) ST.scn = w.id || 'base'; ST.view = 'club'; render(); scrollTo(0, document.body.scrollHeight); },
  ligSearch() { LIGS.q = $('#ligq').value; LIGS.sel = null; render(); },
  ligSel(d) { LIGS.sel = +d.i; render(); },
  _ligAddOld(d) {
    const c = LIG.c[+d.k], l = LIG.l[c[0]], name = c[2].split(' ').map(w => w.length > 3 || /^[a-z]/i.test(w) ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w).join(' ').replace(/\b(De|Del|La|Las|Los|Y|El)\b/g, m => m.toLowerCase());
    let disp = name; if (Object.values(DB.clubs).some(k => U.slug(k.name) === U.slug(name))) disp = name + ' (' + (c[3] || l[2]) + ')';
    let id = U.slug(disp); while (DB.clubs[id]) id += '-2';
    const cl = E.colorsFor(disp), region = l[4] || 'Pampeana Norte';
    const club = { id, name: disp, short: E.initials(disp), city: c[3] || '', prov: l[3], region, country: 'ARG', conf: 'CONMEBOL', afil: 'indirecta', afilSt: 'Inferida por liga de origen (verificar)', liga: l[1], xid: c[1] ? { fi: c[1] } : {}, alias: [c[2]], r: 38, c1: cl[0], c2: cl[1], crest: null, src: null, ver: false, ext: false };
    DB.clubs[id] = club; P.clubs[id] = club; LIGS.msg = disp + ' quedó en el catálogo. Para que juegue, inscribilo en una división desde el editor de un escenario propio.'; persist(); render();
  },
  clubEdit(d) { ST.ce = U.clone(DB.clubs[d.id]); render(); },
  clubNew() { ST.ce = { isNew: true, id: U.uid('club-'), name: '', short: '', city: '', prov: '', region: 'AMBA', country: 'ARG', conf: 'CONMEBOL', afil: 'directa', r: 45, c1: '#2f6fa8', c2: '#ffffff', crest: null, ver: false, src: null }; render(); },
  clubClose() { ST.ce = null; render(); },
  crestDel() { ST.ce.crest = null; render(); },
  clubSave() {
    const c = ST.ce, g = k => ($('#ce_' + k) || {}).value; ['name', 'short', 'city', 'prov', 'country', 'region', 'afil', 'c1', 'c2'].forEach(k => { if (g(k) != null) c[k] = g(k).trim(); }); c.r = +g('r') || 45;
    if (!c.name) return;
    if (c.isNew) { let id = U.slug(c.name) || c.id; while (DB.clubs[id]) id += '-2'; c.id = id; delete c.isNew; }
    c.short = c.short || E.initials(c.name); c.country = (c.country || 'ARG').toUpperCase(); c.conf = DATA.CONF[c.country] || 'CONMEBOL'; c.ext = c.country !== 'ARG';
    const ins = g('scn'); if (ins) { const [sid, did] = ins.split('|'); const s = P.scns[sid]; if (s) E.applyOp(s, { op: 'club_move', club: c.id, to: did }); }
    DB.clubs[c.id] = c; P.clubs[c.id] = c; ST.ce = null; persist(); render();
  },
  csvImport() {
    const txt = $('#csv_txt').value.trim(), sid = $('#csv_scn').value, scn = P.scns[sid];
    const lines = txt.split(/\r?\n/).filter(l => l.trim()); if (lines.length < 2) { ST.csvMsg = 'El CSV necesita encabezado y al menos una fila.'; render(); return; }
    const sep = lines[0].includes(';') ? ';' : ',', head = lines[0].split(sep).map(h => U.slug(h));
    let nNew = 0, nUp = 0, nReg = 0; const errs = [];
    lines.slice(1).forEach((l, i) => {
      const v = l.split(sep), row = {}; head.forEach((h, k) => { row[h] = (v[k] || '').trim(); });
      if (!row.nombre) { errs.push('fila ' + (i + 2) + ' sin nombre'); return; }
      const id = U.slug(row.nombre), old = DB.clubs[id], cty = (row.pais || 'ARG').toUpperCase(), cl = colorsFor(row.nombre);
      const c = Object.assign({ id, crest: null, c1: cl[0], c2: cl[1] }, old || {}, { name: row.nombre, short: row.corto || (old && old.short) || E.initials(row.nombre), city: row.ciudad || (old && old.city) || '', prov: row.provincia || (old && old.prov) || '', region: row.region || (old && old.region) || 'AMBA', country: cty, conf: DATA.CONF[cty] || 'CONMEBOL', afil: row.afiliacion || (old && old.afil) || 'indirecta', r: +row.nivel || (old && old.r) || 45, ver: !!row.fuente, src: row.fuente || (old && old.src) || null, ext: cty !== 'ARG' });
      old ? nUp++ : nNew++; DB.clubs[id] = c; P.clubs[id] = c;
      if (scn && row.division) { if (!scn.regs[row.division]) { errs.push('fila ' + (i + 2) + ': división ' + row.division + ' inexistente'); return; } E.applyOp(scn, { op: 'club_move', club: id, to: row.division }); const z = parseInt(row.zona, 10); if (z > 0) { const gs = scn.regs[row.division].groups; gs.forEach(g => { const k = g.indexOf(id); if (k >= 0) g.splice(k, 1); }); while (gs.length < z) gs.push([]); gs[z - 1].push(id); } nReg++; }
    });
    ST.csvMsg = `${nNew} clubes nuevos, ${nUp} actualizados, ${nReg} inscriptos.${errs.length ? ' Avisos: ' + errs.join('; ') : ''}`; persist(); render();
  },
  copy(d) { const t = $('#' + d.t); t.select(); try { navigator.clipboard.writeText(t.value).catch(() => { }); } catch (e) { } },
  jsonImport() { try { const o = JSON.parse($('#json_in').value); if (o.tipo !== 'fa26-partida' || !o.save || !o.save.world) throw new Error('no es una partida de este juego'); Object.assign(P.clubs, o.clubes || {}); Object.assign(DB.clubs, o.clubes || {}); P.save = o.save; ST.jsonMsg = 'Partida cargada: ' + cn(o.save.club) + ', temporada ' + o.save.season + '.'; ST.last = null; persist(); } catch (e) { ST.jsonMsg = 'No se pudo cargar: ' + e.message; } render(); },
  manSave() { const [g, k] = $('#mn_k').value.split(':'), y = +$('#mn_y').value, id = $('#mn_c').value; if (!id || !y) return; (P.manual[g][k] = P.manual[g][k] || {})[y] = id; if (P.save) { if (g === 'ext') (P.save.ext[k] = P.save.ext[k] || {})[y] = id; else (P.save.champs[k] = P.save.champs[k] || {})[y] = { c: id }; } DB.hist = hist(); persist(); render(); },
  manDel(d) { delete P.manual[d.g][d.k][d.y]; DB.hist = hist(); persist(); render(); },
  qualSave() { const cty = $('#mq_c').value, y = +$('#mq_y').value, ids = $('#mq_t').value.split(/\n/).map(x => x.trim()).filter(Boolean).map(n => { const id = U.slug(n); if (!DB.clubs[id]) { const cl = colorsFor(n); DB.clubs[id] = P.clubs[id] = { id, name: n, short: E.initials(n), city: '', prov: '', region: 'Exterior', country: cty, conf: DATA.CONF[cty] || 'CONMEBOL', afil: '-', r: DATA.BASE_R[cty] || 60, c1: cl[0], c2: cl[1], crest: null, ver: false, src: null, ext: true }; } return id; }); (P.manual.qual[cty] = P.manual.qual[cty] || {})[y] = ids; if (P.save) (P.save.manualQual[cty] = P.save.manualQual[cty] || {})[y] = ids; persist(); render(); }
};
const colorsFor = n => E.colorsFor(n);
function setPath(o, p, v) { const k = p.split('.'); let x = o; for (let i = 0; i < k.length - 1; i++) x = x[k[i]] = x[k[i]] == null ? {} : x[k[i]]; x[k[k.length - 1]] = v; }
function readFile(f, cb, asUrl) { const r = new FileReader(); r.onload = () => cb(r.result); asUrl ? r.readAsDataURL(f) : r.readAsText(f); }
const C = {
  wzDiv(t) { ST.wz.div = t.value; render(); },
  wzF(t) { ST.wz.f[t.dataset.k] = t.value; render(); },
  wzG(t) { ST.wz.g[t.dataset.k] = t.dataset.k === 'rounds' ? +t.value : t.value === '1'; render(); },
  ligReg(t) { LIGS.reg = t.value; LIGS.sel = null; render(); },
  scn(t) { ST.scn = t.value; ST.pick = null; render(); }, fprov(t) { ST.f.prov = t.value; render(); }, fdiv(t) { ST.f.div = t.value; render(); }, freg(t) { ST.f.reg = t.value; render(); },
  tdiv(t) { ST.tdiv = t.value; render(); },
  repl(t) { if (!t.value) return; E.replaceEntrant(P.save, P.save.eds[t.dataset.ed], +t.dataset.i2, t.value); persist(); render(); },
  edScn(t) { ST.ed = { mode: 'scn', scnId: t.value, ops: [], tab: ST.ed.tab, open: null, cmp: null }; render(); },
  moveClub(t) { if (t.value) pushOp({ op: 'club_move', club: t.dataset.club, to: t.value }); },
  addClub(t) { if (t.value) pushOp({ op: 'club_move', club: t.value, to: t.dataset.id }); },
  cmp(t) { let v = t.type === 'number' ? +t.value : t.value; if (t.dataset.pct) v = v / 100; if (t.dataset.arr) v = v.split(','); if (/\.(legs|finalLegs|rounds)$/.test(t.dataset.p)) v = +v; if (/avoid$/.test(t.dataset.p) && !v) v = null; setPath(ST.ed.cmp.c, t.dataset.p, v); if (/\.sel$/.test(t.dataset.p) && v === 'pos') { const o = U.clone(ST.ed.cmp.c); setPath(ST.ed.cmp.c, t.dataset.p.replace(/sel$/, 'from'), 1); setPath(ST.ed.cmp.c, t.dataset.p.replace(/sel$/, 'to'), 1); } ST.prev = null; render(); },
  cmpExcl(t) { const c = ST.ed.cmp.c; c.excl = [...document.querySelectorAll('[data-c=cmpExcl]:checked')].map(i => i.value); render(); },
  slotType(t) { const s = ST.ed.cmp.c.slots[+t.dataset.i]; const ty = t.value; s.src = { t: ty }; if (/^div/.test(ty)) { s.src.div = 'lpf'; s.src.from = 1; } if (/cup_champ|cycle$/.test(ty)) { s.src.comp = 'lib'; s.src.when = 'prev'; } if (ty === 'ext_league') { s.src.country = 'BRA'; s.src.from = 1; } if (/ext/.test(ty) && ty !== 'ext_league') s.src.key = 'UCL'; if (ty === 'ranking') Object.assign(s.src, { scope: 'conf', key: 'CONMEBOL', seasons: 4 }); if (ty === 'inv' || ty === 'manual') s.src.clubs = []; delete s.alt; render(); },
  slotClubAdd(t) { if (!t.value) return; const s = ST.ed.cmp.c.slots[+t.dataset.i]; (s.src.clubs = s.src.clubs || []).push(t.value); render(); },
  stType(t) { const st = ST.ed.cmp.c.stages[+t.dataset.i]; st.type = t.value; if (t.value === 'groups') { st.groups = st.groups || Math.max(1, st.size / 4); st.legs = st.legs || 2; st.tb = st.tb || ['pts', 'dg', 'gf', 'gv']; st.out = (st.out || []).filter(o => o.sel === 'pos'); } if (t.value === 'league') { st.rivals = st.rivals || 8; st.tb = st.tb || ['pts', 'dg', 'gf', 'gv']; st.out = (st.out || []).filter(o => o.sel === 'pos'); } if (t.value === 'ko') { Object.assign(st, { legs: st.legs || 2, finalLegs: 1, until: 1, pairing: 'seed', home: 'normal', finalNeutral: true, kotb: 'penales' }); st.out = (st.out || []).filter(o => o.sel !== 'pos'); } render(); },
  outDest(t) { const st = ST.ed.cmp.c.stages[+t.dataset.i], o = st.out[+t.dataset.k], v = t.value.split(':'); o.dest = v[0] === 'fuera' ? { t: 'fuera' } : v[0] === 'stage' ? { t: 'stage', id: v[1] } : { t: 'comp', comp: v[1], stage: v[2] }; render(); },
  pl(t) { const L = ST.ed.plan.levels[+t.dataset.i], k = t.dataset.k; L[k] = k === 'name' || k === 'zs' ? t.value : k === 'all' ? !!t.value : Math.max(0, +t.value || 0); if (k === 'all' && !L.all && !L.n) L.n = 20; planSave(); render(); },
  zsName(t) { ST.ed.plan.zonesets[ST.ed.zs].name = t.value; planSave(); render(); },
  zName(t) { const z = ST.ed.plan.zonesets[ST.ed.zs].zones.find(z => z.id === t.dataset.v); if (z) z.name = t.value; planSave(); render(); },
  zProvSel(t) { ST.ed.zprov = t.value || null; render(); },
  scnName(t) { P.scns[t.dataset.id].name = t.value; persist(); },
  crestFile(t) { const f = t.files[0]; if (!f) return; readFile(f, url => { const img = new Image(); img.onload = () => { const cv = document.createElement('canvas'); cv.width = cv.height = 96; const x = cv.getContext('2d'), k = Math.max(96 / img.width, 96 / img.height); x.drawImage(img, (96 - img.width * k) / 2, (96 - img.height * k) / 2, img.width * k, img.height * k); ST.ce.crest = cv.toDataURL('image/png'); render(); }; img.src = url; }, true); },
  csvFile(t) { const f = t.files[0]; if (f) readFile(f, txt => { $('#csv_txt').value = txt; }); },
  jsonFile(t) { const f = t.files[0]; if (f) readFile(f, txt => { $('#json_in').value = txt; }); }
};
const I = {
  q(t) { ST.f.q = t.value; const scn = allScns()[ST.scn] || BASE; $('#clist').innerHTML = clubList(scn, clubIndex(scn)); },
  cq(t) { ST.cq = t.value; const q = U.slug(t.value); const list = Object.values(DB.clubs).filter(c => !q || U.slug(c.name).includes(q)).sort((a, b) => a.name.localeCompare(b.name)).slice(0, 60); $('#dblist').innerHTML = list.map(c => `<button class="club" data-a="clubEdit" data-id="${esc(c.id)}">${crest(c.id, 36)}<span style="min-width:0"><b class="cl" style="display:block">${esc(c.name)}</b><span class="mut">${esc(c.country)} · ${c.ver ? 'verificado' : 'sin verificar'}</span></span></button>`).join(''); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const f = A[b.dataset.a]; if (f) { e.preventDefault(); f(b.dataset, b); } });
document.addEventListener('change', e => { const t = e.target; if (t.dataset && t.dataset.c && C[t.dataset.c]) C[t.dataset.c](t); });
document.addEventListener('input', e => { const t = e.target; if (t.dataset && t.dataset.i && I[t.dataset.i]) I[t.dataset.i](t); });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('path[data-a]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); return; } if (e.key === 'Enter' && e.target.id === 'mapq') { A.mapSearch(); return; } if (!MG.cur || !$('#ov').innerHTML) return; const k = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2 }[e.key]; if (k != null) { e.preventDefault(); mgShot(k); } });
addEventListener('claude:export', e => { if (P.save && e.detail && e.detail.setRows) { const s = P.save, d = E.userDiv(s); if (d && s.lg[d.id]) e.detail.setRows('#app table', E.divRanking(s, d.id).rank.map((r, i) => ({ Pos: i + 1, Club: cn(r.id), Pts: r.pts, DG: r.dg }))); } });
/*@@MINI@@*/
window.claude && window.claude.hot && window.claude.hot.ready ? window.claude.hot.ready(start) : start((window.claude && window.claude.hot && window.claude.hot.data) || {});
}
