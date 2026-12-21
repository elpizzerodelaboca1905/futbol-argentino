/* ===== Minijuegos rápidos para definir tus partidos =====
   Cada juego termina con miniEnd(mis goles, goles del rival). Si el partido necesita penales,
   se pasa a la tanda del juego clásico (mgDraw). Usa MG, pr, mgDraw, mgAfter y mgAuto de ui.js. */
const MINI = {
  ttt: { name: 'TaTeTi', how: 'Tres partidas. Cada una que ganás es un gol tuyo; cada una que perdés, un gol de ellos.' },
  c4: { name: '4 en línea', how: 'Una partida. El que gana hace un gol, y dos si gana usando 8 fichas o menos.' },
  bar: { name: 'Justo a tiempo', how: 'Frená la marca en la zona verde: tres remates y tres atajadas.' },
  ppt: { name: 'Piedra, papel o tijera', how: 'Tres manos. Cada mano que ganás es un gol; el empate no suma.' },
  memo: { name: 'Memotest', how: 'Encontrá los pares de escudos antes de que se acabe el tiempo. Los errores le dan goles al rival.' },
  triv: { name: 'Preguntas', how: 'Tres preguntas, 10 segundos cada una. Cuanto más rápido acertás, mejor: con 10 o 9 segundos ganás 2-0; 8 o 7, 1-0; de 6 a 4, 1-1; 3 o 2, 0-1; con 1 segundo o si errás, 0-2.' },
  pen: { name: 'Penales y atajadas', how: 'Cinco ataques y cinco atajadas: elegí dónde patear y hacia dónde tirarte.' }
};
const rnd = n => Math.floor(Math.random() * n), clamp = (a, b, x) => Math.max(a, Math.min(b, x));
// dificultad: ventaja del rival entre 0,28 y 0,8 (0,5 = parejos)
const dif = c => pr(c.op, c.me);

function miniBegin() {
  const c = MG.cur, pref = P.mgPref || 'azar', keys = Object.keys(MINI);
  miniPlay(pref === 'azar' ? keys[rnd(keys.length)] : pref);
}
function miniPlay(k) {
  const c = MG.cur; miniStop(); c.my = 0; c.th = 0; c.t = 0; c.A = []; c.D = []; c.pm = []; c.po = []; c.ph = 'juego'; c.msg = ''; c.busy = false;
  if (k === 'pen' || !MINI[k]) { c.g = null; mgDraw(); return; }
  c.g = k; c.st = INIT[k](c); miniDraw();
}
function miniStop() { const c = MG.cur; if (!c) return; if (c.tm) clearInterval(c.tm); c.tm = null; if (c.st) c.st.run = false; }
function miniEnd(my, th) {
  const c = MG.cur; miniStop(); c.my = my; c.th = th; c.t = 10; c.ph = 'juego'; mgAfter();
  if (c.ph === 'pen') { c.g = null; c.msg = 'Empate: se define por penales'; mgDraw(); return; }
  c.done = true; miniDraw();
}
function miniSim() { const c = MG.cur; miniStop(); c.g = null; c.t = 0; c.my = 0; c.th = 0; c.A = []; c.D = []; c.ph = 'juego'; mgAuto(); }
function miniDraw() {
  const c = MG.cur, x = c.x, m = MINI[c.g], hs = c.home ? c.my : c.th, as = c.home ? c.th : c.my;
  const live = c.done ? [hs, as] : c.st && c.st.score ? (c.home ? c.st.score : [c.st.score[1], c.st.score[0]]) : null;
  $('#ov').innerHTML = `<div class="ov" role="dialog" aria-modal="true" aria-label="Minijuego ${esc(m.name)}"><div class="mg mini">
    <div class="mut" style="text-align:center">${esc(x.label)}${MG.q.length > 1 ? ` · partido ${MG.i + 1} de ${MG.q.length}` : ''}</div>
    <div class="vs">${crest(x.m.h, 44)}<span class="big">${live ? live[0] + '-' + live[1] : 'vs'}</span>${crest(x.m.a, 44)}<span class="cl">${esc(cn(x.m.h))}</span><span></span><span class="cl">${esc(cn(x.m.a))}</span></div>
    <h3 class="mgt">${esc(m.name)}</h3>
    ${c.done ? `<p class="mres">${c.my > c.th ? '¡Ganaste' : c.my < c.th ? 'Perdiste' : 'Empataste'} ${c.my}-${c.th}!</p>` : `<p class="mut" style="text-align:center;margin:0 0 8px">${esc(m.how)}</p>${DRAW[c.g](c)}`}
    <div class="row" style="justify-content:center;margin-top:12px">${c.done ? `<button class="btn p" data-a="mgNext">Continuar</button>` : `<button class="btn" data-a="mgSim">Simular este partido</button>`}</div>
    ${c.done ? '' : mgPicker(c.g)}
  </div></div>`;
}
function mgPicker(cur) { const v = P.mgPref || 'azar'; return `<div class="row mgpick"><label class="f">Minijuego<select data-c="mgPick">${opt('azar', 'Al azar', v)}${Object.entries(MINI).map(([k, m]) => opt(k, m.name, v)).join('')}</select></label><button class="btn sm" data-a="mgOther" data-k="${esc(cur)}">Cambiar a otro</button></div>`; }
Object.assign(A, {
  mgSim() { miniSim(); },
  mgOther(d) { const ks = Object.keys(MINI).filter(k => k !== d.k); miniPlay(ks[rnd(ks.length)]); },
  tttGo(d) { TTT.user(+d.i); }, c4Go(d) { C4.user(+d.col); }, barGo() { BAR.press(); },
  pptGo(d) { PPT.user(+d.v); }, memoGo(d) { MEMO.flip(+d.i); }, trivGo(d) { TRIV.answer(+d.v); }
});
C.mgPick = t => { P.mgPref = t.value; persist(); miniPlay(t.value === 'azar' ? MG.cur.g || 'ttt' : t.value); };
document.addEventListener('keydown', e => { const c = MG.cur; if (!c || c.g !== 'bar' || c.done || !$('#ov').innerHTML) return; if (e.key === ' ' || e.key === 'Enter') { if (e.target.matches && e.target.matches('select,button')) return; e.preventDefault(); BAR.press(); } });
const later = (f, ms) => setTimeout(() => { if (MG.cur && !MG.cur.done && MG.cur.g) f(); }, ms);

/* ---------- TaTeTi: tres partidas ---------- */
const LINES3 = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const win3 = b => { for (const [a, x, y] of LINES3) if (b[a] && b[a] === b[x] && b[a] === b[y]) return b[a]; return b.every(Boolean) ? 'E' : null; };
function mm3(b, me) { const w = win3(b); if (w) return { s: w === 'O' ? 1 : w === 'X' ? -1 : 0 }; let best = null;
  b.forEach((v, i) => { if (v) return; b[i] = me; const r = mm3(b, me === 'O' ? 'X' : 'O'); b[i] = null; if (!best || (me === 'O' ? r.s > best.s : r.s < best.s)) best = { s: r.s, i }; }); return best; }
const TTT = {
  init: c => ({ b: Array(9).fill(null), n: 0, score: [0, 0], turn: 'X', msg: '', lock: false, smart: clamp(0.2, 0.92, 0.5 + (dif(c) - 0.5) * 1.6) }),
  user(i) { const c = MG.cur, s = c.st; if (s.lock || s.turn !== 'X' || s.b[i]) return; s.b[i] = 'X'; this.next(); },
  cpu() { const c = MG.cur, s = c.st, free = s.b.map((v, i) => v ? -1 : i).filter(i => i >= 0); let i;
    if (Math.random() < s.smart) i = mm3(s.b.slice(), 'O').i;
    else { const w = free.find(j => { const b = s.b.slice(); b[j] = 'O'; return win3(b) === 'O'; }); i = w != null ? w : free[rnd(free.length)]; }
    s.b[i] = 'O'; this.next(); },
  next() { const c = MG.cur, s = c.st, w = win3(s.b);
    if (w) { if (w === 'X') s.score[0]++; if (w === 'O') s.score[1]++; s.msg = w === 'X' ? '¡Ganaste la partida! Gol tuyo' : w === 'O' ? 'Ganó la compu: gol de ellos' : 'Empate: no suma'; s.lock = true; s.win = w; miniDraw();
      return later(() => { s.n++; if (s.n >= 3) return miniEnd(s.score[0], s.score[1]); s.b = Array(9).fill(null); s.msg = ''; s.lock = false; s.win = null; s.turn = s.n === 1 ? 'O' : 'X'; miniDraw(); if (s.turn === 'O') { s.lock = true; later(() => { s.lock = false; this.cpu(); }, 500); } }, 1100); }
    s.turn = s.turn === 'X' ? 'O' : 'X'; miniDraw();
    if (s.turn === 'O') { s.lock = true; later(() => { s.lock = false; this.cpu(); }, 450); } }
};

/* ---------- 4 en línea ---------- */
const C4R = 6, C4C = 7;
function c4Win(b) { const at = (r, k) => r >= 0 && r < C4R && k >= 0 && k < C4C ? b[r * C4C + k] : null;
  for (let r = 0; r < C4R; r++) for (let k = 0; k < C4C; k++) { const v = at(r, k); if (!v) continue;
    for (const [dr, dk] of [[0, 1], [1, 0], [1, 1], [1, -1]]) if ([1, 2, 3].every(n => at(r + dr * n, k + dk * n) === v)) return { v, cells: [0, 1, 2, 3].map(n => (r + dr * n) * C4C + k + dk * n) }; }
  return b.every(Boolean) ? { v: 'E', cells: [] } : null; }
const c4Drop = (b, k) => { for (let r = C4R - 1; r >= 0; r--) if (!b[r * C4C + k]) return r * C4C + k; return -1; };
const C4 = {
  init: c => ({ b: Array(C4R * C4C).fill(null), turn: 'X', lock: false, n: [0, 0], msg: '', smart: clamp(0.25, 0.95, 0.55 + (dif(c) - 0.5) * 1.5) }),
  user(k) { const s = MG.cur.st; if (s.lock || s.turn !== 'X') return; const i = c4Drop(s.b, k); if (i < 0) return; s.b[i] = 'X'; s.n[0]++; this.next(); },
  cpu() { const s = MG.cur.st, cols = [...Array(C4C).keys()].filter(k => c4Drop(s.b, k) >= 0);
    const tryW = (v, k) => { const b = s.b.slice(); b[c4Drop(b, k)] = v; const w = c4Win(b); return w && w.v === v; };
    let k = cols.find(x => tryW('O', x));
    if (k == null && Math.random() < s.smart) k = cols.find(x => tryW('X', x));
    if (k == null) { const safe = cols.filter(x => { const b = s.b.slice(); b[c4Drop(b, x)] = 'O'; return !cols.some(y => c4Drop(b, y) >= 0 && (() => { const b2 = b.slice(); b2[c4Drop(b2, y)] = 'X'; const w = c4Win(b2); return w && w.v === 'X'; })()); });
      const pool = Math.random() < s.smart && safe.length ? safe : cols; k = pool.sort((a, b) => Math.abs(a - 3) - Math.abs(b - 3) + (Math.random() - 0.5) * 3)[0]; }
    s.b[c4Drop(s.b, k)] = 'O'; s.n[1]++; this.next(); },
  next() { const s = MG.cur.st, w = c4Win(s.b);
    if (w) { s.lock = true; s.win = w; const g = w.v === 'E' ? [0, 0] : w.v === 'X' ? [s.n[0] <= 8 ? 2 : 1, 0] : [0, s.n[1] <= 8 ? 2 : 1];
      s.msg = w.v === 'X' ? `¡Cuatro en línea! ${g[0] === 2 ? 'Con 8 fichas o menos: 2-0' : '1-0'}` : w.v === 'O' ? `Ganó la compu: ${g[1] === 2 ? '0-2' : '0-1'}` : 'Tablero lleno: 0-0'; s.score = g; miniDraw(); return later(() => miniEnd(g[0], g[1]), 1400); }
    s.turn = s.turn === 'X' ? 'O' : 'X'; miniDraw(); if (s.turn === 'O') { s.lock = true; later(() => { s.lock = false; this.cpu(); }, 420); } }
};

/* ---------- Justo a tiempo ---------- */
const BAR = {
  init(c) { const s = { r: 0, res: [], score: [0, 0], msg: '', run: false, lock: false }; this.round(s, c); return s; },
  round(s, c) { const w = clamp(9, 22, 16 - (dif(c) - 0.5) * 22); s.g = [0, 0]; s.g[0] = 12 + Math.random() * (76 - w); s.g[1] = s.g[0] + w; s.y = 7; s.per = clamp(1000, 1700, 1450 - (dif(c) - 0.5) * 900); s.t0 = performance.now(); s.run = true; s.pos = 0; requestAnimationFrame(BAR.tick); },
  pos(s) { const t = ((performance.now() - s.t0) / s.per) % 2; return (t < 1 ? t : 2 - t) * 100; },
  tick() { const c = MG.cur; if (!c || c.g !== 'bar' || !c.st || !c.st.run) return; const el = $('#bmk'); if (el) el.style.left = BAR.pos(c.st) + '%'; requestAnimationFrame(BAR.tick); },
  press() { const c = MG.cur, s = c.st; if (!s || !s.run || s.lock) return; s.run = false; s.lock = true; const p = BAR.pos(s); s.pos = p;
    const zone = p >= s.g[0] && p <= s.g[1] ? 'v' : p >= s.g[0] - s.y && p <= s.g[1] + s.y ? 'a' : 'r', shoot = s.r % 2 === 0;
    let goal; if (shoot) goal = zone === 'v' || (zone === 'a' && Math.random() < 0.5); else goal = zone === 'r' ? Math.random() < dif(c) + 0.2 : zone === 'a' && Math.random() < 0.5;
    if (goal) s.score[shoot ? 0 : 1]++; s.res.push({ shoot, goal });
    s.msg = shoot ? (goal ? '¡Gol!' : zone === 'r' ? 'Afuera' : 'Atajó el arquero') : (goal ? 'Gol de ellos' : '¡Atajaste!'); miniDraw();
    const el = $('#bmk'); if (el) el.style.left = p + '%';
    later(() => { s.r++; s.msg = ''; s.lock = false; if (s.r >= 6) return miniEnd(s.score[0], s.score[1]); BAR.round(s, c); miniDraw(); }, 1000); }
};

/* ---------- Piedra, papel o tijera ---------- */
const PPTN = ['Piedra', 'Papel', 'Tijera'], PPTI = ['✊', '✋', '✌️'];
const PPT = {
  init: () => ({ n: 0, score: [0, 0], last: null, msg: '', lock: false }),
  user(v) { const s = MG.cur.st; if (s.lock) return; const o = rnd(3), r = (v - o + 3) % 3; s.last = [v, o]; s.lock = true;
    if (r === 1) s.score[0]++; if (r === 2) s.score[1]++;
    s.msg = r === 0 ? 'Empate: no suma' : r === 1 ? `${PPTN[v]} le gana a ${PPTN[o].toLowerCase()}: ¡gol tuyo!` : `${PPTN[o]} le gana a ${PPTN[v].toLowerCase()}: gol de ellos`; s.n++; miniDraw();
    later(() => { s.lock = false; s.msg = ''; s.last = null; if (s.n >= 3) return miniEnd(s.score[0], s.score[1]); miniDraw(); }, 1100); }
};

/* ---------- Memotest de escudos ---------- */
const MEMO = {
  init(c) { const w = P.save.world, d = E.userDiv(P.save), pool = U.shuffle((d ? E.clubsOf(w, d.id) : []).filter(id => id !== c.me && id !== c.op && DB.clubs[id]));
    const ids = [c.me, c.op].concat(pool).slice(0, 6); while (ids.length < 6) { const any = Object.keys(DB.clubs)[rnd(400)]; if (any && !ids.includes(any)) ids.push(any); }
    const s = { cards: U.shuffle(ids.concat(ids)).map(id => ({ id, ok: false })), open: [], pairs: 0, err: 0, lock: false, T: Math.round(clamp(25, 50, 40 - (dif(c) - 0.5) * 40)), t0: Date.now(), score: [0, 0] };
    c.tm = setInterval(() => { const el = $('#mtime'); const left = MEMO.left(s); if (el) el.textContent = left; if (left <= 0) MEMO.fin(s, true); }, 250); return s; },
  left: s => Math.max(0, Math.ceil(s.T - (Date.now() - s.t0) / 1000)),
  flip(i) { const s = MG.cur.st, k = s.cards[i]; if (s.lock || k.ok || s.open.includes(i) || s.end) return; s.open.push(i);
    if (s.open.length === 2) { const [a, b] = s.open.map(j => s.cards[j]);
      if (a.id === b.id) { a.ok = b.ok = true; s.pairs++; s.open = []; if (s.pairs === 6) return MEMO.fin(s, false); }
      else { s.err++; s.lock = true; later(() => { s.open = []; s.lock = false; miniDraw(); }, 650); } }
    s.score = MEMO.goals(s, false); miniDraw(); },
  goals: (s, out) => [[0, 0, 1, 1, 2, 2, 3][s.pairs], (s.err >= 9 ? 2 : s.err >= 5 ? 1 : 0) + (out && s.pairs < 4 ? 1 : 0)],
  fin(s, out) { if (s.end) return; s.end = true; const g = MEMO.goals(s, out); s.score = g; s.msg = out ? `Se acabó el tiempo: ${s.pairs} pares` : `¡Completo en ${Math.round((Date.now() - s.t0) / 1000)} segundos!`; miniDraw(); later(() => miniEnd(g[0], g[1]), 1000); }
};

/* ---------- Preguntas de fútbol ---------- */
// Datos conocidos y estables del fútbol argentino. Cada pregunta: [texto, correcta, incorrecta, incorrecta, incorrecta]
const TRIV_FIJAS = [
  ['¿En qué año ganó Argentina su primer Mundial?', '1978', '1986', '1930', '1974'],
  ['¿Contra quién jugó Argentina la final del Mundial 2022?', 'Francia', 'Croacia', 'Alemania', 'Brasil'],
  ['¿Quién era el DT de Argentina campeona del mundo en 2022?', 'Lionel Scaloni', 'Jorge Sampaoli', 'Alejandro Sabella', 'Gerardo Martino'],
  ['¿Quién era el DT de Argentina en el Mundial 1986?', 'Carlos Bilardo', 'César Luis Menotti', 'Alfio Basile', 'Marcelo Bielsa'],
  ['¿Quién era el DT de Argentina campeona del mundo en 1978?', 'César Luis Menotti', 'Carlos Bilardo', 'Juan Carlos Lorenzo', 'Alfio Basile'],
  ['¿En qué país se jugó el Mundial 1986?', 'México', 'España', 'Italia', 'Estados Unidos'],
  ['¿Contra quién jugó Argentina la final del Mundial 1986?', 'Alemania Federal', 'Italia', 'Brasil', 'Países Bajos'],
  ['¿Contra quién jugó Argentina la final del Mundial 1978?', 'Países Bajos', 'Alemania Federal', 'Brasil', 'Italia'],
  ['¿Contra quién perdió Argentina la final del primer Mundial, en 1930?', 'Uruguay', 'Brasil', 'Italia', 'Francia'],
  ['¿A qué selección le hizo Maradona «la mano de Dios»?', 'Inglaterra', 'Bélgica', 'Alemania Federal', 'Italia'],
  ['¿En qué país se jugó el Mundial 2022?', 'Catar', 'Rusia', 'Brasil', 'Sudáfrica'],
  ['¿Quién es el máximo goleador de la historia de la Selección?', 'Lionel Messi', 'Gabriel Batistuta', 'Sergio Agüero', 'Diego Maradona'],
  ['¿En qué ciudad nació Lionel Messi?', 'Rosario', 'Córdoba', 'Buenos Aires', 'Santa Fe'],
  ['¿Qué club argentino ganó más Copas Libertadores?', 'Independiente', 'Boca Juniors', 'River Plate', 'Estudiantes de La Plata'],
  ['¿Cuántas Copas Libertadores ganó Independiente?', '7', '6', '5', '4'],
  ['¿Dónde se jugó la final de la Libertadores 2018 entre River y Boca?', 'En Madrid', 'En el Monumental', 'En la Bombonera', 'En Asunción'],
  ['¿En qué año ganó San Lorenzo la Copa Libertadores?', '2014', '2010', '2016', '2008'],
  ['¿Qué club argentino ganó la Copa Libertadores 1985?', 'Argentinos Juniors', 'Vélez Sarsfield', 'Estudiantes de La Plata', 'Racing Club'],
  ['¿Qué club argentino ganó la Copa Libertadores 1994?', 'Vélez Sarsfield', 'River Plate', 'Boca Juniors', 'Independiente'],
  ['¿En qué año ganó Estudiantes su cuarta Copa Libertadores?', '2009', '2006', '2010', '2012'],
  ['¿Qué club argentino ganó la Copa Sudamericana 2024?', 'Racing Club', 'Lanús', 'Defensa y Justicia', 'Independiente'],
  ['¿Qué club argentino ganó la Copa Sudamericana 2020?', 'Defensa y Justicia', 'Lanús', 'Vélez Sarsfield', 'Talleres'],
  ['¿Qué club argentino ganó la Copa Sudamericana 2007?', 'Arsenal de Sarandí', 'Lanús', 'Estudiantes de La Plata', 'Banfield'],
  ['¿Qué club argentino fue el primero en ganar la Copa Intercontinental?', 'Racing Club', 'Estudiantes de La Plata', 'Independiente', 'Boca Juniors'],
  ['¿Dónde se jugó la final de la Copa América 2021?', 'En el Maracaná', 'En el Monumental', 'En el Centenario', 'En Miami'],
  ['¿Contra quién ganó Argentina la final de la Copa América 2024?', 'Colombia', 'Brasil', 'Uruguay', 'Chile'],
  ['¿En qué año se fundó la AFA?', '1893', '1901', '1931', '1912'],
  ['¿En qué año empezó el profesionalismo en el fútbol argentino?', '1931', '1925', '1940', '1919']
];
const APODOS = [['Boca Juniors', 'Xeneize'], ['River Plate', 'Millonario'], ['Racing Club', 'La Academia'], ['Independiente', 'El Rojo'], ['San Lorenzo', 'El Ciclón'], ['Vélez Sarsfield', 'El Fortín'], ['Estudiantes de La Plata', 'El Pincha'], ['Gimnasia y Esgrima La Plata', 'El Lobo'], ['Rosario Central', 'El Canalla'], ["Newell's Old Boys", 'La Lepra'], ['Belgrano', 'El Pirata'], ['Lanús', 'El Granate'], ['Banfield', 'El Taladro'], ['Huracán', 'El Globo'], ['Platense', 'El Calamar'], ['Unión de Santa Fe', 'El Tatengue'], ['Colón de Santa Fe', 'El Sabalero'], ['Godoy Cruz', 'El Tomba'], ['Defensa y Justicia', 'El Halcón'], ['Chacarita Juniors', 'El Funebrero'], ['Argentinos Juniors', 'El Bicho']];
const CLASICOS = [['Racing Club', 'Independiente'], ['Rosario Central', "Newell's Old Boys"], ['Estudiantes de La Plata', 'Gimnasia y Esgrima La Plata'], ['Belgrano', 'Talleres'], ['Colón de Santa Fe', 'Unión de Santa Fe'], ['Boca Juniors', 'River Plate'], ['San Lorenzo', 'Huracán'], ['Banfield', 'Lanús'], ['Atlético Tucumán', 'San Martín de Tucumán']];
const ESTADIOS = [['La Bombonera', 'Boca Juniors'], ['El Monumental', 'River Plate'], ['El Cilindro', 'Racing Club'], ['El Gigante de Arroyito', 'Rosario Central'], ['El José Amalfitani', 'Vélez Sarsfield'], ['El Nuevo Gasómetro', 'San Lorenzo'], ['El Tomás Adolfo Ducó', 'Huracán'], ['El Marcelo Bielsa', "Newell's Old Boys"], ['El Libertadores de América', 'Independiente']];
const TROFEO = { ca: 'la Copa Argentina', tdc: 'el Trofeo de Campeones', ac1_lpf: 'el Torneo Apertura', ac2_lpf: 'el Torneo Clausura', anual_lpf: 'la tabla anual de la Liga Profesional', sud: 'la Copa Sudamericana' };
const otros = (list, no, n) => U.shuffle(list.filter(x => !no.includes(x))).slice(0, n);
function trivPool() {
  const s = P.save, w = s.world, lpf = E.clubsOf(w, 'lpf').map(cn), out = TRIV_FIJAS.map(q => () => q);
  APODOS.forEach(([c, a]) => out.push(() => [`¿Qué club es «${a}»?`, c].concat(otros(APODOS.map(x => x[0]), [c], 3))));
  CLASICOS.forEach(p => out.push(() => { const i = rnd(2), a = p[i], b = p[1 - i]; return [`¿Con quién juega ${a} su clásico?`, b].concat(otros([].concat(...CLASICOS), p, 3)); }));
  ESTADIOS.forEach(([e, c]) => out.push(() => [`¿De qué club es la cancha conocida como ${e}?`, c].concat(otros(ESTADIOS.map(x => x[1]), [c], 3))));
  Object.entries(DB.hist.comp || {}).forEach(([k, v]) => { if (!TROFEO[k]) return; Object.entries(v).forEach(([y, n]) => out.push(() => [`¿Quién ganó ${TROFEO[k]} ${y}?`, n].concat(otros(lpf, [n, cn(U.slug(n))], 3)))); });
  // de tu propia partida
  (s.hon || []).filter(h => h.s >= s.start && h.club && DB.clubs[h.club]).slice(-20).forEach(h => out.push(() => [`En tu partida, ¿quién ganó ${h.lbl || h.t} ${h.s}?`, cn(h.club)].concat(otros(lpf.concat(E.clubsOf(w, (E.divOf(w, 'pn') || {}).id || 'pn').map(cn)), [cn(h.club)], 3))));
  const provs = [...new Set(Object.values(DB.clubs).filter(c => !c.local && c.prov && c.country === 'ARG').map(c => c.prov))];
  const afa = w.divs.filter(d => !/^r_|^liga_/.test(d.id)).flatMap(d => E.clubsOf(w, d.id)).filter(id => DB.clubs[id] && DB.clubs[id].prov);
  for (let i = 0; i < 6 && afa.length; i++) out.push(() => { const c = DB.clubs[afa[rnd(afa.length)]]; return [`¿De qué provincia es ${c.name}?`, c.prov].concat(otros(provs, [c.prov], 3)); });
  const divs = [...new Set(w.divs.filter(d => !/^r_|^liga_/.test(d.id)).map(d => d.name))];
  for (let i = 0; i < 4 && afa.length; i++) out.push(() => { const id = afa[rnd(afa.length)], d = w.divs.find(x => E.clubsOf(w, x.id).includes(id)); return [`¿En qué categoría juega ${cn(id)} en ${s.season}?`, d.name].concat(otros(divs, [d.name], 3)); });
  return out;
}
const TRIV = {
  init(c) { const qs = []; const pool = U.shuffle(trivPool()), seen = new Set();
    for (const f of pool) { let q; try { q = f(); } catch (e) { q = null; } if (!q || q.length < 5 || q.slice(1).some(x => !x) || new Set(q.slice(1, 5)).size < 4 || seen.has(q[0])) continue; seen.add(q[0]); qs.push(q); if (qs.length === 3) break; }
    if (qs.length < 3) TRIV_FIJAS.forEach(q => { if (qs.length < 3 && !seen.has(q[0])) { seen.add(q[0]); qs.push(q); } });
    const s = { qs: qs.map(q => ({ t: q[0], ok: q[1], ops: U.shuffle(q.slice(1, 5)) })), n: 0, score: [0, 0], lock: false, msg: '' }; this.ask(s, c); return s; },
  ask(s, c) { s.t0 = Date.now(); s.lock = false; s.pick = null; if (c.tm) clearInterval(c.tm);
    c.tm = setInterval(() => { const l = TRIV.left(s), el = $('#tleft'), bar = $('#tbar'); if (el) el.textContent = l; if (bar) bar.style.width = Math.max(0, 100 - (Date.now() - s.t0) / 100) + '%'; if (l <= 0 && !s.lock) TRIV.answer(-1); }, 100); },
  left: s => Math.max(0, Math.ceil(10 - (Date.now() - s.t0) / 1000)),
  pts: (sec, ok) => !ok || sec <= 1 ? [0, 2] : sec >= 9 ? [2, 0] : sec >= 7 ? [1, 0] : sec >= 4 ? [1, 1] : [0, 1],
  answer(v) { const c = MG.cur, s = c.st; if (s.lock || !s.qs[s.n]) return; s.lock = true; clearInterval(c.tm); c.tm = null;
    const q = s.qs[s.n], sec = TRIV.left(s), ok = v >= 0 && q.ops[v] === q.ok, g = TRIV.pts(sec, ok); s.pick = v;
    s.score[0] += g[0]; s.score[1] += g[1];
    s.msg = v < 0 ? `Se acabó el tiempo. Era: ${q.ok}. Va 0-2` : ok ? `¡Bien! Con ${sec} segundo${sec === 1 ? '' : 's'}: ${g[0]}-${g[1]}` : `No. Era: ${q.ok}. Va 0-2`; miniDraw();
    later(() => { s.n++; s.msg = ''; if (s.n >= s.qs.length) return miniEnd(s.score[0], s.score[1]); TRIV.ask(s, c); miniDraw(); }, 1700); }
};

const INIT = { ttt: TTT.init, c4: C4.init, bar: c => BAR.init(c), ppt: PPT.init, memo: c => MEMO.init(c), triv: c => TRIV.init(c) };
const hexRGB = h => { h = String(h || '#888').replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); const n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const myCol = () => DB.clubs[MG.cur.me].c1;
// si los colores de los dos clubes se parecen, el rival juega con el segundo color o con negro
const opCol = () => { const o = DB.clubs[MG.cur.op], d = (a, b) => { const x = hexRGB(a), y = hexRGB(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
  return [o.c1, o.c2, '#1a1a1a', '#f2b92b'].find(c => d(c, myCol()) > 140 && d(c, '#ffffff') > 60) || '#1a1a1a'; };
const disc = v => v === 'X' ? `<i class="dsc" style="background:${esc(myCol())}"></i>` : v === 'O' ? `<i class="dsc o" style="background:${esc(opCol())}"></i>` : '';
const msgP = s => `<p class="mmsg" aria-live="polite">${esc(s.msg || '')}</p>`;
const DRAW = {
  ttt(c) { const s = c.st, wl = s.win && s.win !== 'E' ? LINES3.find(l => l.every(i => s.b[i] === s.win)) || [] : [];
    return `<div class="mstat">Partida ${Math.min(3, s.n + 1)} de 3 · ${s.turn === 'X' && !s.lock ? 'te toca' : 'juega la compu'}</div>
    <div class="ttt">${s.b.map((v, i) => `<button class="tc${wl.includes(i) ? ' w' : ''}" data-a="tttGo" data-i="${i}" aria-label="Casilla ${i + 1}${v ? (v === 'X' ? ', tuya' : ', de la compu') : ''}" ${v || s.lock ? 'disabled' : ''}>${disc(v)}</button>`).join('')}</div>${msgP(s)}`; },
  c4(c) { const s = c.st, wc = s.win ? s.win.cells : [];
    return `<div class="mstat">Tus fichas: ${s.n[0]} · ${s.turn === 'X' && !s.lock ? 'te toca: tocá una columna' : 'juega la compu'}</div>
    <div class="c4">${s.b.map((v, i) => `<button class="cc${wc.includes(i) ? ' w' : ''}" data-a="c4Go" data-col="${i % C4C}" aria-label="Columna ${i % C4C + 1}" ${s.lock || c4Drop(s.b, i % C4C) < 0 ? 'disabled' : ''}>${disc(v)}</button>`).join('')}</div>${msgP(s)}`; },
  bar(c) { const s = c.st, shoot = s.r % 2 === 0;
    return `<div class="mstat">${s.r < 6 ? `${shoot ? 'Remate' : 'Atajada'} ${Math.floor(s.r / 2) + 1} de 3` : ''} · <span class="dots">${s.res.map(x => `<i class="${x.shoot ? (x.goal ? 'g' : 'x') : (x.goal ? 'x' : 'g')}"></i>`).join('')}</span></div>
    <div class="bar"><span class="by" style="left:${s.g[0] - s.y}%;width:${s.g[1] - s.g[0] + 2 * s.y}%"></span><span class="bv" style="left:${s.g[0]}%;width:${s.g[1] - s.g[0]}%"></span><span id="bmk" class="bmk" style="left:${s.pos}%"></span></div>
    <div class="row" style="justify-content:center"><button class="btn p big2" data-a="barGo" ${s.lock ? 'disabled' : ''}>${shoot ? '¡Patear!' : '¡Atajar!'}</button></div><p class="mut" style="text-align:center;font-size:13px;margin:4px 0 0">También con la barra espaciadora.</p>${msgP(s)}`; },
  ppt(c) { const s = c.st;
    return `<div class="mstat">Mano ${Math.min(3, s.n + (s.lock ? 0 : 1))} de 3</div>
    ${s.last ? `<div class="pptv"><span>${PPTI[s.last[0]]}<small>Vos</small></span><b>vs</b><span>${PPTI[s.last[1]]}<small>${esc(cn(c.op))}</small></span></div>` : ''}
    <div class="row" style="justify-content:center">${PPTN.map((n, i) => `<button class="btn ppt" data-a="pptGo" data-v="${i}" ${s.lock ? 'disabled' : ''}><span aria-hidden="true">${PPTI[i]}</span> ${n}</button>`).join('')}</div>${msgP(s)}`; },
  memo(c) { const s = c.st;
    return `<div class="mstat">Pares: ${s.pairs} de 6 · errores: ${s.err} · quedan <b id="mtime">${MEMO.left(s)}</b> s</div>
    <div class="memo">${s.cards.map((k, i) => { const up = k.ok || s.open.includes(i); return `<button class="mc${up ? ' up' : ''}${k.ok ? ' ok' : ''}" data-a="memoGo" data-i="${i}" aria-label="${up ? esc(cn(k.id)) : 'Carta tapada'}" ${k.ok || s.end ? 'disabled' : ''}>${up ? crest(k.id, 44) + `<small class="cl">${esc(DB.clubs[k.id].short)}</small>` : ''}</button>`; }).join('')}</div>${msgP(s)}`; },
  triv(c) { const s = c.st, q = s.qs[s.n]; if (!q) return '';
    return `<div class="mstat">Pregunta ${s.n + 1} de ${s.qs.length} · <b id="tleft">${s.lock ? '' : TRIV.left(s)}</b>${s.lock ? '' : ' s'}</div><div class="tbar"><i id="tbar" style="width:${s.lock ? 0 : 100}%"></i></div>
    <p class="tq">${esc(q.t)}</p><div class="grid topts">${q.ops.map((o, i) => `<button class="btn${s.lock && o === q.ok ? ' okk' : s.lock && i === s.pick ? ' bad' : ''}" data-a="trivGo" data-v="${i}" ${s.lock ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>${msgP(s)}`; }
};
