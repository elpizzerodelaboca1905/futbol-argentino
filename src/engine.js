/* ===== Motor del juego: sin DOM, testeable en Node ===== */
var E = (function () {
  'use strict';
  const U = {
    clone: o => JSON.parse(JSON.stringify(o)),
    uid: p => (p || 'x') + Math.random().toString(36).slice(2, 9),
    hash(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; },
    hrand(s) { return (U.hash(s) % 100000) / 100000; },
    shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    slug(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); },
    sum: a => a.reduce((x, y) => x + y, 0)
  };
  let DB = null; // { clubs:{id:club}, scenarios:{}, hist }
  const club = id => DB.clubs[id];
  const nm = id => (DB.clubs[id] ? DB.clubs[id].name : id);
  const R = id => (DB.clubs[id] ? DB.clubs[id].r : 50);

  function initials(name) {
    const stop = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'club', 'fc', 'cd', 'ca', 'sc']);
    const w = String(name).replace(/[()'.]/g, ' ').split(/\s+/).filter(x => x && !stop.has(x.toLowerCase()));
    if (!w.length) return '?';
    if (w.length === 1) return w[0].slice(0, 3).toUpperCase();
    return w.slice(0, 3).map(x => /^\d/.test(x) ? x : x[0]).join('').toUpperCase();
  }
  function colorsFor(name) { const h = U.hash(name); return ['hsl(' + (h % 360) + ',62%,38%)', 'hsl(' + ((h >> 9) % 360) + ',70%,88%)']; }

  /* ---------- Catálogo base ---------- */
  function buildCatalog() {
    const D = DATA, clubs = {}, regs = {};
    const add = c => { let id = c.id || U.slug(c.name); while (clubs[id] && clubs[id].name !== c.name) id += '-2'; c.id = id; c.short = c.short || initials(c.name); const cl = colorsFor(c.name); c.c1 = c.c1 || cl[0]; c.c2 = c.c2 || cl[1]; clubs[id] = c; return id; };
    D.ARG.trim().split('\n').forEach(line => {
      const [div, zona, name, city, pv, reg] = line.split(';');
      const region = reg || D.PROV_REG[pv] || 'AMBA';
      const base = D.LVL_R[div] || 42, big = D.BIG[name] || 0;
      const r = Math.round(base + big + (U.hrand(name) - 0.5) * 8);
      const id = add({ name, city: city || '', prov: D.PROV[pv] || pv, region, country: 'ARG', conf: 'CONMEBOL', afil: region === 'AMBA' ? 'directa' : 'indirecta', r, crest: null, src: D.DIV_SRC[div], ver: true });
      regs[div] = regs[div] || {}; (regs[div][zona] = regs[div][zona] || []).push(id);
    });
    const D2 = typeof DATA2 !== 'undefined' ? DATA2 : { REG: [], AF: [], CW: [] };
    D2.REG.forEach(x => {
      const rid = REG_IDS[x.region], r = Math.round(42 + (U.hrand(x.id) - 0.5) * 10);
      const id = add({ id: x.id, name: x.name, city: x.loc, prov: x.prov, region: x.region, country: 'ARG', conf: 'CONMEBOL', afil: 'indirecta', afilSt: 'Inferida por liga de origen (verificar)', liga: x.liga || x.fed || '', alias: [x.raw], r, crest: null, src: 'adi_lista', ver: true, obs: x.obs });
      regs[rid] = regs[rid] || {}; (regs[rid]['z' + String(x.z).padStart(2, '0')] = regs[rid]['z' + String(x.z).padStart(2, '0')] || []).push(id);
    });
    Object.values(clubs).forEach(c => { if (c.country === 'ARG' && !c.afilSt) { c.afilSt = c.region === 'AMBA' ? 'Pendiente: sin evidencia en el padrón directo' : 'Inferida por región (verificar)'; if (c.region === 'AMBA') c.afil = 'pendiente'; } });
    D2.AF.forEach(a => {
      if (a.id === 'general-mitre-sarandi' && !clubs[a.id]) add({ id: a.id, name: 'General Mitre', city: 'Sarandí', prov: 'Buenos Aires', region: 'AMBA', country: 'ARG', conf: 'CONMEBOL', afil: 'directa', r: 38, crest: null, src: 'fi_dir', ver: false });
      const c = a.id && clubs[a.id]; if (!c) return;
      c.afil = 'directa'; c.afilSt = 'Padrón directo (Fútbol Interior), a contrastar con boletines AFA'; c.xid = Object.assign(c.xid || {}, { fi: a.fi }); (c.alias = c.alias || []).push(a.n);
    });
    // B, C y Promocional son por definición del camino metropolitano (afiliados directos);
    // Federal A y Regional, del camino del interior (afiliados a una liga local). Solo LPF y
    // Primera Nacional mezclan los dos caminos y dependen del padrón.
    Object.entries(regs).forEach(([div, z]) => {
      const a = AFIL_DIV[div] || (/^r_/.test(div) ? 'indirecta' : null); if (!a) return;
      Object.values(z).forEach(g => g.forEach(id => { const c = clubs[id]; if (c && c.afil !== a) { c.afil = a; c.afilSt = 'Deducida por división (' + (a === 'directa' ? 'B, C y Promocional son del camino metropolitano' : 'Federal A y Regional son del camino del interior') + ')'; } }));
    });
    Object.entries(D2.DEPT || {}).forEach(([id, v]) => { if (clubs[id]) { clubs[id].dept = v[0]; clubs[id].deptHow = v[1]; } });
    D2.CW.forEach(x => { const c = clubs[x.id]; if (c) { (c.alias = c.alias || []).push(x.n); c.cwc25 = x.g; c.ver = true; c.src = 'fifa_cwc'; } });
    Object.entries(D.EXT).forEach(([cty, list]) => list.forEach((name, i) => {
      const r = Math.round(D.BASE_R[cty] + (D.BIG[name] || 0) - i * 0.6 + (U.hrand(name) - 0.5) * 4);
      add({ name, city: '', prov: '', region: 'Exterior', country: cty, conf: D.CONF[cty], afil: '-', r, crest: null, src: null, ver: false, ext: true });
    }));
    const R2 = {}; Object.entries(regs).forEach(([d, z]) => { R2[d] = { groups: Object.keys(z).sort().map(k => z[k]) }; });
    return { clubs, regs: R2 };
  }

  const AFIL_DIV = { b: 'directa', c: 'directa', prom: 'directa', fa: 'indirecta' };
  const REG_IDS = { Centro: 'r_cen', Cuyo: 'r_cuy', 'Litoral Norte': 'r_lnor', 'Litoral Sur': 'r_lsur', Norte: 'r_nor', 'Pampeana Norte': 'r_pnor', 'Pampeana Sur': 'r_psur', 'Patagónica': 'r_pat' };

  function baseDivs() {
    const rl = (o) => Object.assign({ up: null, asc: 0, ascMode: 'tabla', red: { n: 0, legs: 1 }, prom: { n: 0, legs: 2 }, desc: 0, descZona: false, down: { mode: 'fijo', to: null } }, o);
    const divs = [
      { id: 'lpf', name: 'Liga Profesional', level: 1, fmt: { groups: 2, rounds: 2, cortos: { names: ['Apertura', 'Clausura'], top: 16 } }, rules: rl({ desc: 1, descProm: 1, promY: 3, down: { mode: 'fijo', to: 'pn' } }), note: 'AFA: 2 descensos, 1 por promedios (puntos de las últimas 3 temporadas en Primera / partidos jugados) y 1 por tabla anual. Si el último de los promedios también es último en la tabla anual, baja el anteúltimo de la tabla anual (así fue en 2026 con Estudiantes (RC) y Aldosivi). Promedios 2024 y 2025 reales cargados.', src: 'prom26' },
      { id: 'pn', name: 'Primera Nacional', level: 2, fmt: { groups: 2, rounds: 2 }, rules: rl({ up: 'lpf', asc: 1, ascMode: 'finalZonas', red: { n: 14, legs: 1 }, desc: 2, descZona: true, down: { mode: 'afil', directa: 'b', indirecta: 'fa' } }), note: 'Boletín 6823: 2 zonas de 18, ida y vuelta; final entre ganadores de zona; reducido por el 2.º ascenso; bajan los 2 últimos de cada zona (directos a Primera B, indirectos a Federal A). La fecha interzonal no está modelada.', src: 'afa_pn' },
      { id: 'b', name: 'Primera B', level: 3, fmt: { groups: 1, rounds: 2 }, rules: rl({ up: 'pn', asc: 1, red: { n: 8, legs: 1 }, desc: 1, down: { mode: 'fijo', to: 'c' } }), note: 'Reglamento 2026 pendiente de carga: reglas simplificadas (campeón asciende, reducido 2.º-9.º, último desciende).', src: 'p442' },
      { id: 'c', name: 'Primera C', level: 4, fmt: { groups: 2, rounds: 2 }, rules: rl({ up: 'b', asc: 1, ascMode: 'finalZonas', red: { n: 8, legs: 1 }, desc: 0, down: { mode: 'fijo', to: 'prom' } }), note: 'Reglamento 2026 pendiente: final entre ganadores de zona y reducido. El descenso se define en la promoción contra el Promocional.', src: 'p442' },
      { id: 'prom', name: 'Promocional Amateur', level: 5, fmt: { groups: 2, rounds: 2 }, rules: rl({ up: 'c', asc: 1, ascMode: 'finalZonas', prom: { n: 1, legs: 2 } }), note: 'Infobae: ascenso directo y una promoción contra un equipo de Primera C. Apertura/Clausura simplificados a una tabla.', src: 'infobae' },
      { id: 'fa', name: 'Federal A', level: 3, fmt: { groups: 4, rounds: 2 }, rules: rl({ up: 'pn', asc: 1, ascMode: 'finalZonas', red: { n: 8, legs: 2 }, desc: 1, descZona: true, down: { mode: 'region' } }), note: 'Consejo Federal: 4 zonas (10, 9, 9, 9). Zona campeonato y reválida simplificadas. Desde 2027 los descensos van al Torneo Argentino del Interior (programable en el editor).', src: 'uno' }
    ];
    Object.entries(REG_IDS).forEach(([reg, id]) => divs.push({ id, name: 'Regional Amateur · ' + reg, level: 6, regionKey: reg, fmt: { groups: 0, rounds: 2 }, rules: rl({ up: 'fa' }), note: 'Participantes: listado final de Ascenso del Interior. Zonas: generadas por liga y provincia hasta cargar el fixture oficial (salvo las publicadas). El mejor de la región va a las finales interregionales (4 ascensos al Federal A).', src: 'adi_lista' }));
    return divs;
  }

  /* ---------- Plantillas de competiciones ---------- */
  const ko = (id, name, size, o) => Object.assign({ id, name, type: 'ko', size, legs: 2, finalLegs: 1, until: 1, pairing: 'seed', home: 'normal', finalNeutral: true, kotb: 'penales', out: [] }, o || {});
  const grp = (id, name, size, groups, o) => Object.assign({ id, name, type: 'groups', size, groups, legs: 2, tb: ['pts', 'dg', 'gf', 'gv'], avoid: 'country', out: [] }, o || {});
  const lg = (id, name, size, rivals, o) => Object.assign({ id, name, type: 'league', size, rivals, tb: ['pts', 'dg', 'gf', 'gv'], out: [] }, o || {});
  const S = (id, label, src, n, stage, o) => Object.assign({ id, label, src, n, stage, vac: 'siguiente' }, o || {});
  const to = (stage) => ({ t: 'stage', id: stage });
  const toc = (comp, stage) => ({ t: 'comp', comp, stage });

  function conmebolSlots(lib) {
    const s = [], six = ['BOL', 'ECU', 'PAR', 'PER', 'URU', 'VEN'];
    if (lib) {
      s.push(S('lib_c', 'Campeón Libertadores', { t: 'cup_champ', comp: 'lib', when: 'prev' }, 1, 'grp', { vac: 'ranking' }));
      s.push(S('sud_c', 'Campeón Sudamericana', { t: 'cup_champ', comp: 'sud', when: 'prev' }, 1, 'grp', { vac: 'ranking' }));
      s.push(S('arg1', 'ARG 1 · Campeón de liga', { t: 'div_champ', div: 'lpf' }, 1, 'grp', { alt: { t: 'div_pos', div: 'lpf', from: 1 } }));
      s.push(S('arg2', 'ARG 2 · Campeón Copa Argentina', { t: 'cup_champ', comp: 'ca', when: 'prev' }, 1, 'grp', { alt: { t: 'div_pos', div: 'lpf', from: 1 } }));
      s.push(S('arg_g', 'ARG 3-5 · Tabla anual', { t: 'div_pos', div: 'lpf', from: 1 }, 3, 'grp'));
      s.push(S('arg_f2', 'ARG 6 · Tabla anual', { t: 'div_pos', div: 'lpf', from: 1 }, 1, 'f2'));
      s.push(S('bra_g', 'BRA 1-5', { t: 'ext_league', country: 'BRA', from: 1 }, 5, 'grp'));
      s.push(S('bra_f2', 'BRA 6-7', { t: 'ext_league', country: 'BRA', from: 1 }, 2, 'f2'));
      ['CHI', 'COL'].forEach(c => { s.push(S(c + '_g', c + ' 1-2', { t: 'ext_league', country: c, from: 1 }, 2, 'grp')); s.push(S(c + '_f2', c + ' 3-4', { t: 'ext_league', country: c, from: 1 }, 2, 'f2')); });
      six.forEach(c => { s.push(S(c + '_g', c + ' 1-2', { t: 'ext_league', country: c, from: 1 }, 2, 'grp')); s.push(S(c + '_f2', c + ' 3', { t: 'ext_league', country: c, from: 1 }, 1, 'f2')); s.push(S(c + '_f1', c + ' 4', { t: 'ext_league', country: c, from: 1 }, 1, 'f1')); });
    } else {
      s.push(S('arg_s', 'ARG · Tabla anual', { t: 'div_pos', div: 'lpf', from: 1 }, 6, 'grp'));
      s.push(S('bra_s', 'BRA', { t: 'ext_league', country: 'BRA', from: 1 }, 6, 'grp'));
      ['BOL', 'CHI', 'COL', 'ECU', 'PAR', 'PER', 'URU', 'VEN'].forEach(c => s.push(S(c + '_s', c, { t: 'ext_league', country: c, from: 1 }, 4, 'f1')));
    }
    return s;
  }

  function templates() {
    const T = {};
    T.ca = { id: 'ca', name: 'Copa Argentina', scope: 'nacional', every: 1, first: 2026, window: [0.08, 0.92], trophy: 'Copa Argentina', src: 'afa_ca',
      slots: [S('lpf', 'Liga Profesional (todos)', { t: 'div_all', div: 'lpf' }, 30, 'cf'), S('pn', 'Primera Nacional', { t: 'div_rand', div: 'pn' }, 15, 'cf'), S('b', 'Primera B', { t: 'div_rand', div: 'b' }, 5, 'cf'), S('c', 'Primera C', { t: 'div_rand', div: 'c' }, 4, 'cf'), S('fa', 'Federal A', { t: 'div_rand', div: 'fa' }, 10, 'cf')],
      stages: [ko('cf', 'Cuadro final', 64, { legs: 1, pairing: 'random', home: 'neutral' })],
      note: 'Boletín 6812: 15 de Primera Nacional y 10 del Federal A llegan a 32avos. En el juego los cupos del ascenso se sortean.' };
    const cc = (comp, when, o) => Object.assign({ t: 'cup_champ', comp, when }, o || {});
    T.tdc = { id: 'tdc', name: 'Trofeo de Campeones', scope: 'nacional', every: 1, first: 2026, window: [0.97, 1], trophy: 'Trofeo de Campeones', src: 'tdc',
      slots: [S('ap', 'Campeón del Apertura', cc('ac1_lpf', 'actual'), 1, 'f', { alt: cc('anual_lpf', 'actual') }), S('cl', 'Campeón del Clausura', cc('ac2_lpf', 'actual'), 1, 'f', { alt: cc('anual_lpf', 'actual') })],
      stages: [ko('f', 'Final', 2, { legs: 1, home: 'neutral' })], note: 'Final única en cancha neutral entre los campeones del Apertura y del Clausura de la Liga Profesional. Si el mismo club gana los dos, el juego toma al finalista (regla real pendiente).' };
    T.supa = { id: 'supa', name: 'Supercopa Argentina', scope: 'nacional', every: 1, first: 2026, window: [0.8, 0.86], trophy: 'Supercopa Argentina', src: 'supa',
      slots: [S('tdc', 'Campeón Trofeo de Campeones (año anterior)', cc('tdc', 'prev'), 1, 'f'), S('ca', 'Campeón Copa Argentina (año anterior)', cc('ca', 'prev'), 1, 'f')],
      stages: [ko('f', 'Final', 2, { legs: 1, home: 'neutral' })], note: 'Final única en cancha neutral. 2026: Estudiantes (Trofeo de Campeones 2025) contra Independiente Rivadavia (Copa Argentina 2025).' };
    T.supi = { id: 'supi', name: 'Supercopa Internacional', scope: 'nacional', every: 1, first: 2026, window: [0.62, 0.68], trophy: 'Supercopa Internacional', src: 'supi',
      slots: [S('tdc', 'Campeón Trofeo de Campeones (año anterior)', cc('tdc', 'prev'), 1, 'f'), S('anual', 'Campeón tabla anual LPF (año anterior)', cc('anual_lpf', 'prev'), 1, 'f', { alt: { t: 'div_pos', div: 'lpf', from: 2 } })],
      stages: [ko('f', 'Final', 2, { legs: 1, home: 'neutral' })], note: 'Final única, históricamente en el exterior. 2026: Estudiantes (Trofeo de Campeones 2025) contra Rosario Central (tabla anual 2025).' };
    T.recc = { id: 'recc', name: 'Recopa de Campeones', scope: 'nacional', every: 1, first: 2027, window: [0, 0.06], trophy: 'Recopa de Campeones', src: 'recc', pend: true,
      slots: [S('ca', 'Campeón Copa Argentina (año anterior)', cc('ca', 'prev'), 1, 't'), S('supa', 'Campeón Supercopa Argentina (año anterior)', cc('supa', 'prev'), 1, 't'), S('supi', 'Campeón Supercopa Internacional (año anterior)', cc('supi', 'prev'), 1, 't')],
      stages: [grp('t', 'Triangular', 3, 1, { legs: 1, avoid: null })], note: 'PENDIENTE DE CONFIRMACIÓN: AFA la anunció para enero de 2027 (triangular en cancha neutral) y hay versiones de que la primera edición se suspendió. Si un club ganó dos de esas copas, su plaza se reasigna.' };
    T.lib = { id: 'lib', name: 'Copa Libertadores', scope: 'CONMEBOL', every: 1, first: 2026, window: [0.06, 0.9], trophy: 'Copa Libertadores', src: 'espn_lib', excl: [],
      slots: conmebolSlots(true),
      manual: { 2026: { arg1: ['rosario-central'], arg2: ['independiente-rivadavia'], arg_g: ['boca-juniors', 'platense', 'estudiantes-de-la-plata'], arg_f2: ['argentinos-juniors'] } },
      stages: [
        ko('f1', 'Fase 1', 6, { until: 3, out: [{ sel: 'ganadores', dest: to('f2') }] }),
        ko('f2', 'Fase 2', 16, { until: 8, out: [{ sel: 'ganadores', dest: to('f3') }] }),
        ko('f3', 'Fase 3', 8, { until: 4, out: [{ sel: 'ganadores', dest: to('grp') }, { sel: 'perdedores', dest: toc('sud', 'grp') }] }),
        grp('grp', 'Fase de grupos', 32, 8, { out: [{ sel: 'pos', from: 1, to: 2, dest: to('ko') }, { sel: 'pos', from: 3, to: 3, dest: toc('sud', 'po') }] }),
        ko('ko', 'Fase final', 16, { out: [] })
      ], note: 'Formato CONMEBOL 2026: 47 clubes, fases previas, 8 grupos de 4, terceros a Sudamericana, final única.' };
    T.sud = { id: 'sud', name: 'Copa Sudamericana', scope: 'CONMEBOL', every: 1, first: 2026, window: [0.06, 0.9], trophy: 'Copa Sudamericana', excl: ['lib'],
      slots: conmebolSlots(false),
      stages: [
        ko('f1', 'Fase 1', 32, { until: 16, pairing: 'fixed', legs: 1, out: [{ sel: 'ganadores', dest: to('grp') }] }),
        grp('grp', 'Fase de grupos', 32, 8, { out: [{ sel: 'pos', from: 1, to: 1, dest: to('ko') }, { sel: 'pos', from: 2, to: 2, dest: to('po') }] }),
        ko('po', 'Playoffs', 16, { until: 8, out: [{ sel: 'ganadores', dest: to('ko') }] }),
        ko('ko', 'Fase final', 16, {})
      ], note: 'Fase 1 entre clubes del mismo país; 6 de Argentina y 6 de Brasil directo a grupos; segundos contra terceros de Libertadores.' };
    T.rec = { id: 'rec', name: 'Recopa Sudamericana', scope: 'CONMEBOL', every: 1, first: 2026, window: [0.02, 0.12], trophy: 'Recopa Sudamericana',
      slots: [S('l', 'Campeón Libertadores', { t: 'cup_champ', comp: 'lib', when: 'prev' }, 1, 'f'), S('s', 'Campeón Sudamericana', { t: 'cup_champ', comp: 'sud', when: 'prev' }, 1, 'f')],
      stages: [ko('f', 'Final', 2, { legs: 2, finalLegs: 2, finalNeutral: false })] };
    T.ic = { id: 'ic', name: 'Copa Intercontinental FIFA', scope: 'FIFA', every: 1, first: 2026, window: [0.97, 1], trophy: 'Copa Intercontinental', src: 'fifa_ic',
      slots: [S('lib', 'Campeón Libertadores', { t: 'cup_champ', comp: 'lib', when: 'actual' }, 1, 'derbi', { vac: 'ninguna' }), S('cfc', 'Campeón Concacaf', { t: 'ext_champ', key: 'CONCACAF' }, 1, 'derbi'), S('aap', 'Ganador Copa África-Asia-Pacífico', { t: 'ext_champ', key: 'AAP' }, 1, 'chal'), S('ucl', 'Campeón UEFA', { t: 'ext_champ', key: 'UCL' }, 1, 'fin')],
      stages: [
        ko('derbi', 'Derbi de las Américas', 2, { legs: 1, home: 'neutral', trophy: 'Derbi de las Américas', out: [{ sel: 'ganadores', dest: to('chal') }] }),
        ko('chal', 'Copa Challenger', 2, { legs: 1, home: 'neutral', trophy: 'Copa Challenger', out: [{ sel: 'ganadores', dest: to('fin') }] }),
        ko('fin', 'Final', 2, { legs: 1, home: 'neutral' })
      ], note: 'FIFA: Derbi de las Américas → Copa Challenger → final con el campeón de la UEFA. La Copa África-Asia-Pacífico se simula en segundo plano.' };
    T.cwc = { id: 'cwc', name: 'Mundial de Clubes FIFA', scope: 'FIFA', every: 4, first: 2025, window: [0.45, 0.62], trophy: 'Mundial de Clubes', maxPerCountry: 2,
      slots: [
        S('host', 'Anfitrión', { t: 'host', club: 'inter-miami' }, 1, 'grp', { lim: false }),
        S('uefa_c', 'UEFA · campeones del ciclo', { t: 'cycle_ext', key: 'UCL' }, 4, 'grp', { lim: false, vac: 'ranking', conf: 'UEFA' }),
        S('uefa_r', 'UEFA · ranking del ciclo', { t: 'ranking', scope: 'conf', key: 'UEFA', seasons: 4 }, 8, 'grp'),
        S('cmb_c', 'CONMEBOL · campeones del ciclo', { t: 'cycle', comp: 'lib' }, 4, 'grp', { lim: false, vac: 'ranking', conf: 'CONMEBOL' }),
        S('cmb_r', 'CONMEBOL · ranking del ciclo', { t: 'ranking', scope: 'conf', key: 'CONMEBOL', seasons: 4 }, 2, 'grp'),
        S('cfc', 'Concacaf · campeones del ciclo', { t: 'cycle_ext', key: 'CONCACAF' }, 4, 'grp', { lim: false, vac: 'ranking', conf: 'CONCACAF' }),
        S('afc', 'AFC · campeones del ciclo', { t: 'cycle_ext', key: 'AFC' }, 4, 'grp', { lim: false, vac: 'ranking', conf: 'AFC' }),
        S('caf', 'CAF · campeones del ciclo', { t: 'cycle_ext', key: 'CAF' }, 4, 'grp', { lim: false, vac: 'ranking', conf: 'CAF' }),
        S('ofc', 'OFC · ranking', { t: 'ranking', scope: 'conf', key: 'OFC', seasons: 4 }, 1, 'grp')
      ],
      stages: [grp('grp', 'Fase de grupos', 32, 8, { legs: 1, out: [{ sel: 'pos', from: 1, to: 2, dest: to('ko') }] }), ko('ko', 'Eliminación directa', 16, { legs: 1, home: 'neutral' })],
      note: 'Plantilla edición 2025: 32 clubes, cada 4 años, máximo 2 por país salvo campeones continentales del ciclo.' };
    T.tpl_ucl = { id: 'tpl_ucl', name: 'Torneo estilo Champions', scope: 'CONMEBOL', every: 1, first: 2027, window: [0.06, 0.9], trophy: 'Torneo estilo Champions', tpl: true,
      slots: [S('rk', 'Ranking CONMEBOL', { t: 'ranking', scope: 'conf', key: 'CONMEBOL', seasons: 4 }, 36, 'liga')],
      stages: [lg('liga', 'Fase liga', 36, 8, { out: [{ sel: 'pos', from: 1, to: 8, dest: to('oct') }, { sel: 'pos', from: 9, to: 24, dest: to('po') }] }), ko('po', 'Playoffs', 16, { until: 8, out: [{ sel: 'ganadores', dest: to('oct') }] }), ko('oct', 'Octavos a final', 16, {})],
      note: '36 clubes, 8 rivales distintos (4 local, 4 visitante). 1.º-8.º a octavos, 9.º-24.º a playoffs.' };
    T.tpl_lib_liga = { id: 'lib', name: 'Copa Libertadores', scope: 'CONMEBOL', every: 1, first: 2026, window: [0.06, 0.9], trophy: 'Copa Libertadores', tpl: true, tplName: 'Libertadores con fase liga (36)',
      slots: [
        S('lib_c', 'Campeón Libertadores', { t: 'cup_champ', comp: 'lib', when: 'prev' }, 1, 'liga', { vac: 'ranking' }),
        S('sud_c', 'Campeón Sudamericana', { t: 'cup_champ', comp: 'sud', when: 'prev' }, 1, 'liga', { vac: 'ranking' }),
        S('arg1', 'ARG · Campeón de liga', { t: 'div_champ', div: 'lpf' }, 1, 'liga', { alt: { t: 'div_pos', div: 'lpf', from: 1 } }),
        S('arg2', 'ARG · Campeón Copa Argentina', { t: 'cup_champ', comp: 'ca', when: 'prev' }, 1, 'liga', { alt: { t: 'div_pos', div: 'lpf', from: 1 } }),
        S('arg_t', 'ARG · Tabla anual', { t: 'div_pos', div: 'lpf', from: 1 }, 4, 'liga'),
        S('bra', 'BRA 1-7', { t: 'ext_league', country: 'BRA', from: 1 }, 7, 'liga'),
        ...['CHI', 'COL', 'ECU', 'PAR', 'URU'].map(c => S(c, c + ' 1-3', { t: 'ext_league', country: c, from: 1 }, 3, 'liga')),
        ...['BOL', 'PER', 'VEN'].map(c => S(c, c + ' 1-2', { t: 'ext_league', country: c, from: 1 }, 2, 'liga'))
      ],
      stages: [lg('liga', 'Fase liga', 36, 8, { out: [{ sel: 'pos', from: 1, to: 8, dest: to('oct') }, { sel: 'pos', from: 9, to: 24, dest: to('po') }, { sel: 'pos', from: 25, to: 32, dest: toc('sud', 'po') }] }), ko('po', 'Playoffs', 16, { until: 8, out: [{ sel: 'ganadores', dest: to('oct') }] }), ko('oct', 'Octavos a final', 16, {})],
      note: 'Versión propia: fase liga de 36, del 25.º al 32.º pasan a los playoffs de la Sudamericana.' };
    const D2 = typeof DATA2 !== 'undefined' ? DATA2 : { CW: [] };
    if (D2.CW.length) { const gs = [...new Set(D2.CW.map(x => x.g))].sort(); T.tpl_cwc25 = { id: 'cwc25', name: 'Mundial de Clubes 2025 (edición histórica)', tplName: 'Mundial de Clubes 2025 · 32 clubes reales y grupos', scope: 'FIFA', every: 100, first: 2027, window: [0.45, 0.62], trophy: 'Mundial de Clubes 2025 (recreación)', tpl: true, src: 'fifa_cwc',
      slots: [S('m', 'Participantes reales 2025 (FIFA)', { t: 'manual', clubs: D2.CW.map(x => x.id) }, 32, 'grp')],
      stages: [grp('grp', 'Fase de grupos', 32, 8, { legs: 1, fixedGroups: gs.map(g => D2.CW.filter(x => x.g === g).map(x => x.id)), out: [{ sel: 'pos', from: 1, to: 2, dest: to('ko') }] }), ko('ko', 'Eliminación directa', 16, { legs: 1, home: 'neutral' })],
      note: 'Edición histórica: 32 participantes y grupos oficiales de 2025. Se juega una vez, en la temporada que elijas; no traslada sus cupos a otras ediciones.' }; }
    T.tpl_grupos = { id: 'tpl_grupos', name: 'Copa con grupos y playoffs', scope: 'nacional', every: 1, first: 2027, window: [0.1, 0.9], trophy: 'Copa', tpl: true,
      slots: [S('a', 'Liga Profesional', { t: 'div_rand', div: 'lpf' }, 8, 'grp'), S('b', 'Primera Nacional', { t: 'div_rand', div: 'pn' }, 8, 'grp')],
      stages: [grp('grp', 'Grupos', 16, 4, { legs: 1, avoid: null, out: [{ sel: 'pos', from: 1, to: 2, dest: to('ko') }] }), ko('ko', 'Playoffs', 8, { legs: 1, home: 'better' })] };
    return T;
  }

  // Cambios ya aprobados por AFA para temporadas futuras (se aplican al cerrar la temporada anterior)
  function baseSched() {
    return { 2027: [{ op: 'div_set', id: 'lpf', patch: { fmt: { groups: 1, rounds: 1, clasicos: true }, note: 'Formato 2027 aprobado por la LPF: 30 clubes en tabla única. 30 fechas: 29 todos contra todos más una fecha de clásicos (la revancha del clásico, para que se juegue en las dos canchas). Apertura (fechas 1 a 15) y Clausura (16 a 30, la tabla vuelve a cero), cada uno con playoff de los 16 mejores a partido único. El líder de la tabla anual es Campeón de Liga. 2 descensos: 1 por promedios y 1 por tabla anual. Parejas de clásicos: las de 2026; los recién ascendidos se emparejan por cercanía hasta que se conozca el sorteo 2027.', src: 'lpf27w' }, label: 'Liga Profesional 2027: 30 clubes en tabla única con Apertura y Clausura', why: 'Formato aprobado por la Liga Profesional para 2027' }] };
  }
  function schedFor(w, d) {
    const seen = new Set(), out = [];
    Object.entries(w.sched || {}).sort((a, b) => a[0] - b[0]).forEach(([y, ops]) => ops.forEach(o => {
      if (o.pid) { const pl = (w.plans || {})[o.pid]; if (!pl || seen.has(o.pid) || (pl.div !== d.id && pl.low !== d.id)) return; seen.add(o.pid); out.push(`Plan en curso hasta ${pl.y1}: ${pl.title}`); }
      else if (o.id === d.id) out.push(`Desde ${y}: ${o.label}`);
    }));
    return out;
  }
  /* ---------- Presidentes: aprobación y Asamblea ---------- */
  const VOTE_W = lvl => lvl === 1 ? 3 : lvl === 2 ? 2 : lvl <= 5 ? 1 : 0;
  function voters(w) { const out = []; w.divs.forEach(d => { const k = VOTE_W(d.level || 9); if (k) clubsOf(w, d.id).forEach(id => out.push({ id, div: d.id, w: k })); }); return out; }
  function aprInit(save) { save.apr = save.apr || {}; voters(save.world).forEach(v => { if (save.apr[v.id] == null) save.apr[v.id] = Math.round(58 + (U.hrand(v.id) - 0.5) * 16); }); return save.apr; }
  function aprGlobal(save) { const vs = voters(save.world), A = aprInit(save), W = U.sum(vs.map(v => v.w)) || 1; return Math.round(U.sum(vs.map(v => v.w * A[v.id])) / W); }
  // Orden actual de una división (tabla en curso, la última final o el nivel)
  function standing(save, w, id) {
    const ids = clubsOf(w, id), l = save && save.lg && save.lg[id], played = l && l.rounds.some(r => r.some(m => m.g));
    let r = played ? divRanking(save, id).rank.map(x => x.id) : (save && save.res && Object.keys(save.res).length ? (save.res[Math.max(...Object.keys(save.res).map(Number))].rank[id] || []) : []);
    r = r.filter(c => ids.includes(c)); ids.filter(c => !r.includes(c)).sort((a, b) => R(b) - R(a)).forEach(c => r.push(c)); return r;
  }
  function levelMap(w) { const m = {}; w.divs.forEach(d => clubsOf(w, d.id).forEach(c => { m[c] = d.level || 9; })); return m; }
  // Cuánto le conviene cada cambio a cada club: de -1 (lo perjudica) a +1 (lo beneficia), con el motivo
  function impact(save, w0, ops) {
    const S = {}, why = {}, add = (id, v, t) => { S[id] = (S[id] || 0) + v; if (t && (!why[id] || Math.abs(v) >= Math.abs(why[id].v))) why[id] = { v, t }; };
    let w = U.clone(w0);
    ops.forEach(op => {
      if (op.op === 'plan') {
        const d = divOf(w, op.div); if (!d) return; const st = standing(save, w, d.id), n = st.length, dz = Math.abs(Math.min(0, ...op.steps.flat().filter(o => o.id === d.id && o.patch && o.patch.rules && o.patch.rules.desc != null && !o.restore).map(o => (d.rules.desc || 0) - o.patch.rules.desc)));
        const shrink = op.to < op.from, base = outsOf(w, d);
        if (shrink) {
          st.slice(Math.max(0, n - base - dz - 2)).forEach((c, i, a) => add(c, i >= a.length - base - dz ? -0.9 : -0.45, `teme bajar con ${dz} descenso(s) extra por temporada`));
          st.slice(0, Math.ceil(n / 3)).forEach(c => add(c, 0.35, 'una liga más chica reparte más plata'));
          if (op.K === 1 && op.from - op.to > 4) st.slice(Math.ceil(n / 3)).forEach(c => add(c, -0.35, 'cambio muy brusco: puede quedar en zona de descenso'));
          const recv = d.rules.down && d.rules.down.mode === 'fijo' && divOf(w, d.rules.down.to); if (recv) standing(save, w, recv.id).slice(0, 4).forEach(c => add(c, -0.2, `más rivales fuertes en ${recv.name}`));
        } else {
          const M = op.low && divOf(w, op.low); if (M) standing(save, w, M.id).slice(0, upsOf(w, M) + Math.ceil((op.to - op.from) / op.K) + 3).forEach(c => add(c, 0.8, `puede subir a ${d.name}`));
          st.slice(0, Math.ceil(n / 3)).forEach(c => add(c, -0.25, 'más equipos para repartir'));
          st.slice(-base - 2).forEach(c => add(c, 0.2, 'más lugar en la división'));
        }
      } else if (op.op === 'div_set' && op.patch) {
        const d = divOf(w, op.id); if (!d) { applyOp(w, op); return; } const st = standing(save, w, d.id), n = st.length, r = op.patch.rules || {}, f = op.patch.fmt || {};
        const dDown = ((r.desc != null ? r.desc : d.rules.desc) + (r.descProm != null ? r.descProm : d.rules.descProm || 0)) - ((d.rules.desc || 0) + (d.rules.descProm || 0));
        if (dDown > 0) st.slice(-(outsOf(w, d) + dDown + 1)).forEach(c => add(c, -0.8, 'más descensos'));
        if (dDown < 0) st.slice(-(outsOf(w, d) + 1)).forEach(c => add(c, 0.7, 'menos descensos'));
        const dUp = ((r.asc != null ? r.asc : d.rules.asc) - d.rules.asc) + ((r.red ? r.red.n : d.rules.red.n) > 1 ? 1 : 0) - (d.rules.red.n > 1 ? 1 : 0);
        if (dUp > 0) st.slice(0, upsOf(w, d) + dUp + 2).forEach(c => add(c, 0.7, 'más ascensos'));
        if (dUp < 0) st.slice(0, upsOf(w, d) + 2).forEach(c => add(c, -0.7, 'menos ascensos'));
        const c0 = d.fmt.cortos || {}, c1 = f.cortos || c0, lost = ['ap', 'cl'].filter(k => d.fmt.cortos && c0[k] !== false && c1[k] === false).length, won = ['ap', 'cl'].filter(k => c1 !== c0 && c0[k] === false && c1[k] !== false).length;
        if (lost) st.slice(2, 16).forEach(c => add(c, -0.3 * lost, 'pierde chances de salir campeón'));
        if (won) st.slice(2, 16).forEach(c => add(c, 0.3 * won, 'más chances de salir campeón'));
        if (f.liga === false && d.fmt.liga !== false) st.slice(0, 4).forEach(c => add(c, -0.4, 'se queda sin título de Liga'));
        if (f.rounds && f.rounds < d.fmt.rounds) st.forEach(c => add(c, -0.2, 'menos partidos y menos recaudación'));
        if (f.rounds && f.rounds > d.fmt.rounds) st.forEach(c => add(c, 0.15, 'más partidos y más recaudación'));
        applyOp(w, op);
      } else {
        const a = levelMap(w); applyOp(w, op, save); const b = levelMap(w);
        Object.keys(a).forEach(c => { if (b[c] == null) add(c, -1, 'queda afuera'); else if (b[c] > a[c]) add(c, -0.8 * Math.min(2, b[c] - a[c]), 'baja de categoría'); else if (b[c] < a[c]) add(c, 0.8, 'sube de categoría'); });
        if (op.op.startsWith('comp')) voters(w).forEach(v => add(v.id, 0, null));
      }
      if (op.op === 'plan' || op.op === 'div_set') { /* ya aplicado arriba o se aplica al final */ }
      if (op.op === 'plan') applyOp(w, op, save);
    });
    Object.keys(S).forEach(k => { S[k] = Math.max(-1, Math.min(1, S[k])); });
    return { S, why };
  }
  function vote(save, w0, ops) {
    aprInit(save); const { S, why } = impact(save, w0, ops), vs = voters(w0), A = save.apr;
    let fw = 0, tw = 0, nf = 0, na = 0, nab = 0; const list = [];
    vs.forEach(v => {
      const s0 = S[v.id] || 0, a = A[v.id] == null ? 55 : A[v.id];
      if (Math.abs(s0) < 0.05 && a >= 45 && a <= 66) { nab++; list.push({ id: v.id, div: v.div, w: v.w, s: 0, abst: true, why: 'no lo afecta: se abstiene' }); return; }
      const sc = s0 + (a - 55) / 100 - 0.05 + (U.hrand(v.id + save.season) - 0.5) * 0.08, yes = sc > 0; tw += v.w; if (yes) { fw += v.w; nf++; } else na++;
      list.push({ id: v.id, div: v.div, w: v.w, s: s0, yes, why: why[v.id] ? why[v.id].t : (yes ? 'te apoya' : 'está enojado con la AFA') });
    });
    const need = save.crisis ? 2 / 3 : 0.5, pct = tw ? fw / tw : 1;
    return { pct, need, pass: pct > need, nf, na, nab, list: list.sort((a, b) => a.s - b.s) };
  }
  function voteApply(save, v, decreto) {
    aprInit(save);
    v.list.filter(x => !x.abst).forEach(x => { let d = x.s * 14 + (x.yes ? 1 : -1); if (decreto && !x.yes) d -= 8; if (decreto) d -= 2; save.apr[x.id] = Math.max(0, Math.min(100, Math.round((save.apr[x.id] || 50) + d))); });
    save.votes = (save.votes || []).concat([{ s: save.season, pct: Math.round(v.pct * 100), pass: v.pass, decreto: !!decreto }]).slice(-30);
  }
  function aprSeason(save) {
    if (!save.apr) return; const w = save.world;
    Object.keys(save.apr).forEach(id => { save.apr[id] = Math.round(save.apr[id] + (60 - save.apr[id]) * 0.15); });
    (save.lastMoves || []).forEach(m => { if (save.apr[m.club] != null) save.apr[m.club] = Math.max(0, Math.min(100, save.apr[m.club] + (/Descenso/.test(m.why) ? -4 : 3))); });
    aprInit(save); const g = aprGlobal(save);
    save.crisis = g < 35 ? (save.crisis || 0) + 1 : 0;
    if (save.crisis >= 2 && !save.mocion) { save.mocion = true; save.log.push({ s: save.season, t: `Moción de censura: la aprobación de los presidentes está en ${g}%` }); }
    else if (save.crisis === 1) save.log.push({ s: save.season, t: `Crisis: la aprobación de los presidentes bajó a ${g}%. Los cambios grandes necesitan 2/3 de la Asamblea.` });
  }
  function confianza(save) {
    aprInit(save); const vs = voters(save.world); let fw = 0, tw = 0;
    vs.forEach(v => { tw += v.w; if ((save.apr[v.id] - 50) / 100 + 0.1 + (U.hrand(v.id + 'c' + save.season) - 0.5) * 0.3 > 0) fw += v.w; });
    const pct = tw ? fw / tw : 1, ok = pct > 0.5; save.mocion = false;
    if (ok) { save.crisis = 0; Object.keys(save.apr).forEach(id => { save.apr[id] = Math.min(100, save.apr[id] + 8); }); save.log.push({ s: save.season, t: `Ganaste el voto de confianza (${Math.round(pct * 100)}%)` }); }
    else { save.depuesto = true; save.log.push({ s: save.season, t: `Perdiste el voto de confianza (${Math.round(pct * 100)}%): dejás la presidencia de la AFA` }); }
    return { pct, ok };
  }

  /* ---------- Planes de cambio (drástico o gradual) ---------- */
  // Cuántos clubes entran y salen por temporada con las reglas actuales
  function nGroups(w, d) { return Math.max(1, ((w.regs[d.id] || {}).groups || []).length || d.fmt.groups || 1); }
  function upsOf(w, L) { const r = L.rules; if (!r.asc && !r.red.n) return 0; const G = nGroups(w, L); let n = r.asc ? (r.ascMode === 'finalZonas' && G > 1 ? Math.max(1, Math.min(r.asc, G - 1)) : r.asc) : 0; if (r.red.n > 1) n++; return n; }
  function outsOf(w, d) { const r = d.rules; return (r.desc || 0) * (r.descZona ? nGroups(w, d) : 1) + (r.descProm || 0); }
  function flows(w, d) {
    const lows = w.divs.filter(L => L.rules.up === d.id), cross = (w.crosses || []).filter(x => x.to === d.id).reduce((a, x) => a + (x.n || 0), 0);
    let fromAbove = 0, approx = [];
    w.divs.forEach(U => { const dn = U.rules.down || {}, o = outsOf(w, U); if (!o || U.id === d.id) return;
      if (dn.mode === 'fijo' && dn.to === d.id) fromAbove += o;
      else if (dn.mode === 'afil' && (dn.directa === d.id || dn.indirecta === d.id)) { const ids = clubsOf(w, U.id), k = dn.directa === d.id ? 'directa' : 'indirecta', sh = ids.length ? ids.filter(c => afilOf(c) === k).length / ids.length : 0; fromAbove += Math.round(o * sh); approx.push(U.name); } });
    const ins = lows.reduce((a, L) => a + upsOf(w, L), 0) + cross + fromAbove, outs = d.rules.up ? outsOf(w, d) + upsOf(w, d) : outsOf(w, d);
    return { lows, ins, outs, net: ins - outs, fromAbove, approx };
  }
  function downNames(w, d) {
    const dn = d.rules.down || {}, n = id => (divOf(w, id) || {}).name || '?';
    if (dn.mode === 'afil') return [dn.directa, dn.indirecta].filter(Boolean).map(n).join(' o ') + ' (según camino)';
    if (dn.mode === 'region') return 'el Regional de su región'; if (dn.mode === 'geo') return 'la división de su zona';
    return dn.to ? n(dn.to) : 'ninguna división';
  }
  // Plan para llevar una división de su tamaño actual a `target` clubes en K temporadas (K = 1: drástico)
  function planSize(w, divId, target, K, y0, opts) {
    opts = opts || {};
    const d = divOf(w, divId); if (!d) return { err: 'No existe esa división.' };
    const N = clubsOf(w, divId).length, f = flows(w, d), G = nGroups(w, d), warn = [];
    target = Math.round(+target); K = Math.max(1, Math.min(6, Math.round(+K) || 1));
    if (target < 4) return { err: 'Una división necesita al menos 4 clubes.' };
    if (target === N) return { err: `${d.name} ya tiene ${N} clubes.` };
    const grow = target > N, M = f.lows.slice().sort((a, b) => clubsOf(w, b.id).length - clubsOf(w, a.id).length)[0];
    const toLiga = !(d.rules.down && (d.rules.down.to || d.rules.down.mode !== 'fijo')); // última división: los que bajan vuelven a su liga
    let pool = null;
    if (grow && !M) { // última división: entran clubes de las ligas locales (primero los que se habían ido)
      const inW = new Set([].concat(...w.divs.map(x => clubsOf(w, x.id)))), fits = c => c && c.country === 'ARG' && !inW.has(c.id) && (d.regionKey ? c.region === d.regionKey : (c.prov === 'Buenos Aires' || c.prov === 'CABA' || c.prov === 'BA'));
      const back = (w.out || []).map(x => club(x.id)).filter(fits), rest = (opts.pool || []).filter(c => fits(c) && !back.some(b => b.id === c.id));
      pool = back.concat(rest.sort((a, b) => (R(b.id) - R(a.id)) || (U.hrand(a.id + y0) - U.hrand(b.id + y0))));
      if (pool.length < target - N) return { err: opts.pool ? `Solo hay ${pool.length} clubes de ligas locales disponibles para ${d.name}.` : 'Cargando los clubes de las ligas locales…', wait: !opts.pool };
    }
    if (f.approx.length) warn.push(`Los que bajan de ${f.approx.join(' y ')} van según su camino: el número final puede variar en 1 o 2 clubes.`);
    if (f.net) warn.push(`Con las reglas de hoy ${d.name} ya ${f.net > 0 ? 'crece' : 'se achica'} ${Math.abs(f.net)} por temporada; el plan lo tiene en cuenta.`);
    const N0 = N + (opts.cur ? f.net : 0); if (opts.cur && f.net) warn.push(`Esta temporada ${d.name} ya ${f.net < 0 ? 'pierde' : 'gana'} ${Math.abs(f.net)}: arranca ${y0} con ${N0} clubes.`);
    const need = target - N0 - f.net * K, per = Array.from({ length: K }, (_, i) => Math.trunc(need / K) + (i < Math.abs(need % K) ? Math.sign(need) : 0));
    const baseDesc = (d.rules.desc || 0) * (d.rules.descZona ? G : 1), baseZona = !!d.rules.descZona;
    const baseAsc = M ? M.rules.asc : 0, baseMode = M ? M.rules.ascMode : 'tabla', baseUps = M ? upsOf(w, M) - (M.rules.red.n > 1 ? 1 : 0) : 0;
    const pid = U.uid('plan'), title = `${d.name}: de ${N} a ${target} clubes ${K === 1 ? 'de golpe' : 'en ' + K + ' temporadas'}`;
    const touchD = per.some(x => x < 0), touchM = per.some(x => x > 0);
    const rows = [], steps = [], sz = {}; let size = N0;
    const recv = d.rules.down && d.rules.down.mode === 'fijo' ? divOf(w, d.rules.down.to) : null; [M, recv].forEach(x => { if (x) sz[x.id] = clubsOf(w, x.id).length; }); const recv0 = recv ? sz[recv.id] : 0; const info = x => x ? { name: x.name, size: sz[x.id] } : null;
    for (let i = 0; i < K; i++) {
      const x = per[i], ops = []; let insC = [];
      if (touchD) ops.push({ op: 'div_set', id: d.id, patch: { rules: Object.assign({ desc: baseDesc + Math.max(0, -x), descZona: x < 0 ? false : baseZona && !Math.max(0, -x) ? baseZona : false }, toLiga ? { down: { mode: 'liga' } } : {}) }, pid, label: `${title} · temporada ${i + 1} de ${K}: bajan ${baseDesc + Math.max(0, -x) + (d.rules.descProm || 0)} de ${d.name}` });
      if (touchM && pool) { insC = pool.splice(0, Math.max(0, x)); if (insC.length) ops.push({ op: 'club_in', div: d.id, clubs: insC.map(c => U.clone(c)), pid, label: `${title} · temporada ${i + 1} de ${K}: entran ${insC.length} clubes de ligas locales` }); }
      else if (touchM) ops.push({ op: 'div_set', id: M.id, patch: { rules: { asc: baseUps + Math.max(0, x), ascMode: 'tabla' } }, pid, label: `${title} · temporada ${i + 1} de ${K}: suben ${baseUps + Math.max(0, x) + (M.rules.red.n > 1 ? 1 : 0)} de ${M.name}` });
      steps.push(ops);
      const down = baseDesc + (d.rules.descProm || 0) + (x < 0 ? -x : 0), up = f.ins + (x > 0 ? x : 0);
      rows.push({ y: y0 + i, size: size + insC.length, down, up: insC.length ? f.ins : up, ins: insC.map(c => c.name), liga: toLiga && x < 0, extra: x, low: info(M), recv: info(recv), strip: { asc: d.rules.up ? upsOf(w, d) : 0, red: 0, desc: down } });
      size += insC.length + f.net + (pool && x > 0 ? 0 : x); if (M && x > 0) sz[M.id] -= x; if (recv && x < 0) sz[recv.id] += -x;
    }
    rows.push({ y: y0 + K, size, final: true, low: info(M), recv: info(recv) });
    const recvSize = recv ? sz[recv.id] : 0, lowSize = M ? sz[M.id] : 0;
    const restore = [];
    if (touchD) restore.push({ op: 'div_set', id: d.id, patch: { rules: Object.assign({ desc: d.rules.desc, descZona: baseZona }, toLiga ? { down: U.clone(d.rules.down || { mode: 'fijo', to: null }) } : {}) }, pid, restore: true, label: `${title}: ${d.name} vuelve a ${baseDesc + (d.rules.descProm || 0)} descensos` });
    if (touchM && M) restore.push({ op: 'div_set', id: M.id, patch: { rules: { asc: baseAsc, ascMode: baseMode } }, pid, restore: true, label: `${title}: ${M.name} vuelve a sus ascensos de siempre` });
    // la división que recibe a los que bajan no puede quedar en una sola zona enorme
    if (recv && recvSize > 24 && nGroups(w, recv) <= 1 && (recv.fmt.groups || 0) <= 1) { const g = Math.ceil(recvSize / 20); restore.push({ op: 'div_set', id: recv.id, patch: { fmt: { groups: g }, rules: g > 1 && recv.rules.up ? { ascMode: 'finalZonas', asc: Math.max(1, recv.rules.asc) } : {} }, pid, restore: true, label: `${recv.name} pasa a ${g} zonas (${recvSize} clubes)` }); warn.push(`${recv.name} llega a ${recvSize} clubes: al terminar el plan se arma en ${g} zonas.`); }
    if (recv && recvSize > recv0 && recvSize > 24 && nGroups(w, recv) > 1) warn.push(`${recv.name} llega a ${recvSize} clubes (en ${nGroups(w, recv)} zonas).`);
    if (M && grow && lowSize < 10) warn.push(`${M.name} queda con solo ${lowSize} clubes.`);
    if (per.some(x => -x > N / 3)) warn.push('Es un golpe muy fuerte: más de un tercio de la división baja en una temporada.');
    if (!recv && !grow) warn.push(toLiga ? `${d.name} es la última división: los que bajan vuelven a su liga local (y pueden volver si la división crece).` : `Los que bajan van a ${downNames(w, d)}.`);
    if (pool) warn.push(`Entran clubes de las ligas locales${d.regionKey ? ' de la región ' + d.regionKey : ' de Buenos Aires'}: primero los que se habían ido, después los de mejor nivel.`);
    if ((w.crosses || []).some(x => x.from.includes(d.id))) warn.push(`El campeón de ${d.name} juega las finales interregionales: si asciende, la división pierde 1 club más ese año.`);
    steps.push(restore);
    return { op: { op: 'plan', pid, kind: 'size', div: d.id, low: M ? M.id : null, from: N, to: target, K, y0, title, steps }, rows, warn, title };
  }
  function cancelPlan(w, pid, nextY) {
    const rest = [];
    Object.keys(w.sched || {}).forEach(y => { w.sched[y] = w.sched[y].filter(o => { if (o.pid !== pid) return true; if (o.restore) rest.push(o); return false; }); if (!w.sched[y].length) delete w.sched[y]; });
    if (rest.length) (w.sched[nextY] = w.sched[nextY] || []).push(...rest);
    if (w.plans && w.plans[pid]) w.plans[pid].cancel = nextY;
  }
  function baseScenario() {
    const cat = buildCatalog(), T = templates();
    const regs = cat.regs;
    Object.values(REG_IDS).forEach(id => { regs[id] = regs[id] || { groups: [] }; });
    const comps = ['ca', 'tdc', 'supa', 'supi', 'recc', 'rec', 'lib', 'sud', 'ic', 'cwc'].map(k => T[k]);
    const crosses = [{ id: 'x_reg', name: 'Finales interregionales', from: Object.values(REG_IDS), per: 1, to: 'fa', n: 4, legs: 1, neutral: true }];
    return { clubs: cat.clubs, scenario: { id: 'base', name: 'Argentina 2026 (base)', base: true, season: 2026, divs: baseDivs(), comps, crosses, regs, sched: baseSched() } };
  }

  /* ---------- Simulación ---------- */
  function pois(l) { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; }
  function simScore(h, a, neutral) { const d = (R(h) + (neutral ? 0 : 3) - R(a)) / 16; return [pois(Math.max(0.15, 1.3 * Math.exp(d * 0.55))), pois(Math.max(0.15, 1.05 * Math.exp(-d * 0.55)))]; }
  function simPens() { let a = 0, b = 0; for (let i = 0; i < 5; i++) { a += Math.random() < 0.76; b += Math.random() < 0.76; } while (a === b) { a += Math.random() < 0.74; b += Math.random() < 0.74; } return [a, b]; }

  /* ---------- Fixtures y tablas ---------- */
  function roundRobin(ids, legs) {
    const t = ids.slice(); if (t.length % 2) t.push(null);
    const n = t.length, rounds = [];
    for (let r = 0; r < n - 1; r++) {
      const ms = [];
      for (let i = 0; i < n / 2; i++) { const x = t[i], y = t[n - 1 - i]; if (x && y) ms.push((i === 0 ? r % 2 : i % 2) ? { h: y, a: x } : { h: x, a: y }); }
      rounds.push(ms); t.splice(1, 0, t.pop());
    }
    if (legs === 2) { const L = rounds.length; for (let r = 0; r < L; r++) rounds.push(rounds[r].map(m => ({ h: m.a, a: m.h }))); }
    return rounds.map(rs => rs.map(m => Object.assign(m, { id: U.uid('m'), g: null })));
  }
  function table(ids, matches, tb, extra) {
    const T = {}; ids.forEach(id => { T[id] = { id, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, gv: 0, pts: 0 }; });
    for (const m of matches) {
      if (!m.g) continue; const h = T[m.h], a = T[m.a]; if (!h || !a) continue;
      const [x, y] = m.g; h.pj++; a.pj++; h.gf += x; h.gc += y; a.gf += y; a.gc += x; a.gv += y;
      if (x > y) { h.g++; a.p++; h.pts += 3; } else if (x < y) { a.g++; h.p++; a.pts += 3; } else { h.e++; a.e++; h.pts++; a.pts++; }
    }
    const rows = Object.values(T); rows.forEach(r => { r.dg = r.gf - r.gc; r.pts += (extra && extra[r.id]) || 0; });
    const crit = tb || ['pts', 'dg', 'gf'];
    rows.sort((p, q) => { for (const c of crit) { if (q[c] !== p[c]) return q[c] - p[c]; } return R(q.id) - R(p.id) || (p.id < q.id ? -1 : 1); });
    return rows;
  }
  function combinedRank(tables) { // intercala por posición en zona
    const all = []; tables.forEach(t => t.forEach((r, i) => all.push(Object.assign({ zpos: i }, r))));
    all.sort((p, q) => p.zpos - q.zpos || q.pts - p.pts || q.dg - p.dg || q.gf - p.gf);
    return all;
  }

  /* ---------- Mundo: divisiones, copas, reglas ---------- */
  const divOf = (w, id) => w.divs.find(d => d.id === id);
  const compOf = (w, id) => w.comps.find(c => c.id === id);
  function clubsOf(w, id) { const r = w.regs[id]; return r ? [].concat(...r.groups) : []; }
  function compName(save, id) {
    const c = save && save.world ? compOf(save.world, id) : null; if (c) return c.name;
    const m = /^(ac1|ac2|anual)_(.+)$/.exec(id);
    if (m) { const d = save && save.world ? divOf(save.world, m[2]) : null, dn = d ? d.name : m[2], k = d && d.fmt.cortos ? d.fmt.cortos.names : ['Apertura', 'Clausura']; return m[1] === 'anual' ? 'Tabla anual ' + dn : k[m[1] === 'ac1' ? 0 : 1] + ' ' + dn; }
    return templates()[id] ? templates()[id].name : id;
  }
  function regroup(ids, g) {
    g = Math.max(1, Math.min(g || 1, Math.floor(ids.length / 2) || 1));
    const s = ids.slice().sort((a, b) => R(b) - R(a)), out = Array.from({ length: g }, () => []);
    s.forEach((id, i) => { const r = Math.floor(i / g), k = r % 2 ? g - 1 - (i % g) : i % g; out[k].push(id); });
    return out;
  }
  function autoGroups(d, n) { return d.fmt.groups > 0 ? d.fmt.groups : Math.max(1, Math.ceil(n / 4)); }

  function downTarget(w, d, cid) {
    const dn = d.rules.down || {};
    if (dn.mode === 'liga') { const ls = (club(cid) || {}).ligas || [], t = w.divs.find(x => x.liga != null && x.id !== d.id && ls.includes(x.liga)); return t ? t.id : '_liga'; }
    if (dn.mode === 'afil') return afilOf(cid) === 'directa' ? dn.directa : dn.indirecta;
    if (dn.mode === 'geo') { const ts = (dn.to || []).map(id => divOf(w, id)).filter(Boolean); const g = geoOf(club(cid)); const hit = geoPick(ts, g); return hit ? hit.id : (ts.sort((a, b) => clubsOf(w, a.id).length - clubsOf(w, b.id).length)[0] || {}).id || null; }
    if (dn.mode === 'region') {
      const reg = club(cid).region, hit = w.divs.find(x => x.regionKey === reg);
      if (hit) return hit.id;
      const regs = w.divs.filter(x => x.regionKey); return regs.length ? regs.sort((a, b) => clubsOf(w, a.id).length - clubsOf(w, b.id).length)[0].id : null;
    }
    return dn.to || null;
  }

  function rulesText(w, d) {
    const r = d.rules, up = r.up ? (divOf(w, r.up) || {}).name || r.up : null, out = [];
    const n = clubsOf(w, d.id).length, g = autoGroups(d, n);
    out.push(`${n} clubes · ${g > 1 ? g + ' zonas' : 'zona única'} · ${d.fmt.rounds === 2 ? 'ida y vuelta' : 'una rueda'} · 3/1/0`);
    if (up && r.asc) out.push(`${r.asc} ascenso${r.asc > 1 ? 's' : ''} directo${r.asc > 1 ? 's' : ''} a ${up}${r.ascMode === 'finalZonas' ? ' (final entre ganadores de zona)' : ''}`);
    if (up && r.red.n) out.push(`Reducido de ${r.red.n} por 1 ascenso a ${up}${r.red.legs === 2 ? ' (ida y vuelta)' : ''}`);
    if (up && r.prom.n) out.push(`Promoción: ${r.prom.n} contra ${r.prom.n === 1 ? 'el peor' : 'los peores'} de ${up}`);
    if (r.desc) { const dn = r.down || {}; const t = dn.mode === 'afil' ? `${(divOf(w, dn.directa) || {}).name || '?'} (camino metropolitano) / ${(divOf(w, dn.indirecta) || {}).name || '?'} (camino del interior)` : dn.mode === 'region' ? 'su región del Regional' : dn.mode === 'geo' ? 'la zona que le corresponde por ubicación' : ((divOf(w, dn.to) || {}).name || 'pendiente'); out.push(`${r.desc} descenso${r.desc > 1 ? 's' : ''}${r.descZona ? ' por zona' : ''} a ${t}`); }
    (w.crosses || []).forEach(x => { if (x.from.includes(d.id)) out.push(`Campeón a ${x.name} (${x.n} ascensos a ${(divOf(w, x.to) || {}).name || '?'})`); });
    if (r.descProm) out.push(`${r.descProm} descenso${r.descProm > 1 ? 's' : ''} por promedio (${r.promY || 3} temporadas)`);
    const cs = d.fmt.cortos ? d.fmt.cortos.names.filter((_, i) => cortoOn(d, i)) : [];
    if (cs.length) out.push(`${cs.join(' y ')}: playoff de los ${d.fmt.cortos.top} mejores${cs.length > 1 ? ' de cada mitad' : ''}`);
    if (d.fmt.cortos && cs.length < 2) out.push(`Sin ${d.fmt.cortos.names.filter((_, i) => !cortoOn(d, i)).join(' ni ')}`);
    if (cs.length) out.push(ligaOn(d) ? 'El líder de la tabla anual es Campeón de Liga' : 'Sin título de Campeón de Liga');
    if (d.fmt.clasicos) out.push('Fecha de clásicos (revancha del clásico)');
    out.push(...schedFor(w, d));
    return out;
  }

  /* ---------- Operaciones del editor ---------- */
  function replRef(w, from, to) {
    w.divs.forEach(d => { const r = d.rules; if (r.up === from) r.up = to; const dn = r.down || {}; if (dn.to === from) dn.to = to; if (dn.directa === from) dn.directa = to; if (dn.indirecta === from) dn.indirecta = to; });
    (w.crosses || []).forEach(x => { x.from = x.from.map(f => f === from ? to : f).filter((f, i, a) => f && a.indexOf(f) === i); if (x.to === from) x.to = to; });
    w.comps.forEach(c => c.slots.forEach(s => { if (s.src.div === from) s.src.div = to; }));
  }
  function applyOp(w, op, save) {
    const d = op.id ? divOf(w, op.id) : null;
    switch (op.op) {
      case 'div_add': w.divs.push(op.div); w.regs[op.div.id] = { groups: [] }; break;
      case 'club_in': {
        const t = w.regs[op.div]; if (!t) break; if (!t.groups.length) t.groups.push([]);
        (op.clubs || []).forEach(rec => { if (!DB.clubs[rec.id]) DB.clubs[rec.id] = U.clone(rec); w.xclubs = w.xclubs || {}; if (!DB.base || !DB.base[rec.id]) w.xclubs[rec.id] = U.clone(rec);
          if (clubsOf(w, op.div).includes(rec.id) || w.divs.some(x => clubsOf(w, x.id).includes(rec.id))) return; t.groups.sort((x, y) => x.length - y.length)[0].push(rec.id); w.out = (w.out || []).filter(x => x.id !== rec.id); });
        break;
      }
      case 'plan': {
        (op.steps[0] || []).forEach(o => applyOp(w, o, save));
        w.sched = w.sched || {}; op.steps.slice(1).forEach((ops, i) => { if (ops.length) (w.sched[op.y0 + i + 1] = w.sched[op.y0 + i + 1] || []).push(...U.clone(ops)); });
        w.plans = w.plans || {}; w.plans[op.pid] = { title: op.title, y0: op.y0, y1: op.y0 + op.steps.length - 1, div: op.div, low: op.low };
        break;
      }
      case 'div_set': if (d) { if (op.patch.rules) Object.assign(d.rules, op.patch.rules); if (op.patch.fmt) Object.assign(d.fmt, op.patch.fmt); ['name', 'level', 'regionKey', 'note', 'src'].forEach(k => { if (k in op.patch) d[k] = op.patch[k]; }); } break;
      case 'div_del': {
        const ids = clubsOf(w, op.id);
        if (op.dest && w.regs[op.dest]) { const dd = divOf(w, op.dest); w.regs[op.dest].groups = regroup(clubsOf(w, op.dest).concat(ids), autoGroups(dd, clubsOf(w, op.dest).length + ids.length)); }
        Object.entries(op.upRepl || {}).forEach(([k, v]) => { const x = divOf(w, k); if (x && x.rules.up === op.id) x.rules.up = v || null; });
        replRef(w, op.id, op.dest || null);
        w.divs = w.divs.filter(x => x.id !== op.id); delete w.regs[op.id];
        w.comps.forEach(c => { c.slots = c.slots.filter(s => s.src.div !== null || !('div' in s.src)); });
        break;
      }
      case 'div_merge': {
        const a = divOf(w, op.a), b = divOf(w, op.b); if (!a || !b) break;
        const ids = clubsOf(w, op.a).concat(clubsOf(w, op.b));
        if (op.name) a.name = op.name; if (op.groups != null) a.fmt.groups = op.groups;
        a.merged = (a.merged || []).concat([{ id: b.id, name: b.name, s: save ? save.season : null }]);
        w.regs[op.a].groups = regroup(ids, autoGroups(a, ids.length));
        replRef(w, op.b, op.a); if (a.rules.up === a.id) a.rules.up = null;
        w.divs = w.divs.filter(x => x.id !== op.b); delete w.regs[op.b];
        if (save) (save.hon || []).forEach(h => { if (h.div === op.b) { h.div = op.a; h.note = 'Historial heredado de ' + b.name; } });
        break;
      }
      case 'club_move': {
        Object.values(w.regs).forEach(r => r.groups.forEach(g => { const i = g.indexOf(op.club); if (i >= 0) g.splice(i, 1); }));
        const t = w.regs[op.to]; if (t) { if (!t.groups.length) t.groups.push([]); t.groups.sort((x, y) => x.length - y.length)[0].push(op.club); }
        break;
      }
      case 'restructure': restructure(w, op.plan, save); break;
      case 'comp_add': w.comps.push(op.comp); break;
      case 'comp_set': { const i = w.comps.findIndex(c => c.id === op.id); if (i >= 0) w.comps[i] = op.comp; else w.comps.push(op.comp); break; }
      case 'comp_del': w.comps = w.comps.filter(c => c.id !== op.id); break;
      case 'cross_add': (w.crosses = w.crosses || []).push(op.cross); break;
      case 'cross_set': { const i = w.crosses.findIndex(c => c.id === op.id); if (i >= 0) w.crosses[i] = op.cross; break; }
      case 'cross_del': w.crosses = w.crosses.filter(c => c.id !== op.id); break;
    }
    Object.values(w.regs).forEach(r => { r.groups = r.groups.filter(g => g.length); });
    return w;
  }
  function opLabel(w, op) {
    const n = id => (divOf(w, id) || {}).name || id;
    return { plan: () => 'Plan: ' + op.title, div_add: () => 'Crear división ' + op.div.name, div_set: () => 'Editar ' + n(op.id), div_del: () => 'Suprimir ' + n(op.id) + (op.dest ? ' (clubes a ' + n(op.dest) + ')' : ''), div_merge: () => 'Fusionar ' + n(op.b) + ' en ' + n(op.a), club_move: () => 'Mover ' + nm(op.club) + ' a ' + n(op.to), restructure: () => 'Nueva estructura: ' + op.plan.levels.map(l => l.name + (l.zs ? ' (' + ((op.plan.zonesets[l.zs] || {}).zones || []).length + ' zonas)' : ' (' + l.n + ')')).join(' · '), comp_add: () => 'Crear ' + op.comp.name, comp_set: () => 'Editar ' + op.comp.name, comp_del: () => 'Quitar ' + ((compOf(w, op.id) || {}).name || op.id), cross_add: () => 'Crear ' + op.cross.name, cross_set: () => 'Editar ' + op.cross.name, cross_del: () => 'Quitar repechaje' }[op.op]();
  }

  /* ---------- Validación ---------- */
  function stageOut(st, o) {
    if (o.sel === 'pos') { const k = o.to - o.from + 1; return st.type === 'groups' ? k * st.groups : k; }
    if (st.type === 'ko') return o.sel === 'ganadores' ? st.until : st.size - st.until;
    return 0;
  }
  function inflow(w, comp, stageId, activeOnly) {
    let n = 0, src = [];
    w.comps.forEach(c => c.stages.forEach((st, i) => {
      const outs = st.out && st.out.length ? st.out : (st.type === 'ko' && c.stages[i + 1] ? [{ sel: 'ganadores', dest: to(c.stages[i + 1].id) }] : []);
      outs.forEach(o => {
        const hit = (c.id === comp.id && o.dest.t === 'stage' && o.dest.id === stageId) || (o.dest.t === 'comp' && o.dest.comp === comp.id && o.dest.stage === stageId && c.id !== comp.id);
        if (hit && (!activeOnly || activeOnly(c))) { const k = stageOut(st, o); n += k; src.push(`${c.name} · ${st.name}: ${k}`); }
      });
    }));
    return { n, src };
  }
  function validateComp(w, c) {
    const msg = [], er = m => msg.push({ lvl: 'error', msg: c.name + ': ' + m }), wa = m => msg.push({ lvl: 'warn', msg: c.name + ': ' + m });
    if (!c.stages.length) er('no tiene fases');
    c.stages.forEach(st => {
      const sl = U.sum(c.slots.filter(s => s.stage === st.id).map(s => +s.n || 0)), inf = inflow(w, c, st.id);
      const tot = sl + inf.n;
      if (tot !== st.size) er(`${st.name} espera ${st.size} clubes y le llegan ${tot} (${sl} por cupos${inf.n ? ', ' + inf.src.join('; ') : ''})`);
      if (st.type === 'groups') { if (st.size % st.groups) er(`${st.name}: ${st.size} no se divide en ${st.groups} grupos`); else if (st.size / st.groups < 2) er(`${st.name}: grupos de menos de 2`); }
      if (st.type === 'league') { const pots = st.rivals / 2; if (st.rivals % 2) er(`${st.name}: los rivales deben ser pares (mitad local, mitad visitante)`); else if (st.size % pots) er(`${st.name}: ${st.size} clubes no se reparten en ${pots} bombos`); else if (st.size / pots < 3) er(`${st.name}: bombos de menos de 3 clubes, no se arma el fixture`); }
      if (st.type === 'ko') { if (st.until >= st.size) er(`${st.name}: debe quedar menos de ${st.size}`); if (st.pairing === 'fixed' && st.size % 2) er(`${st.name}: cruces fijos con cantidad impar`); const r = Math.log2(st.size / st.until); if (r % 1) wa(`${st.name}: ${st.size}→${st.until} no es potencia de 2, habrá equipos libres`); }
      (st.out || []).forEach(o => { if (o.dest.t === 'stage' && !c.stages.some(x => x.id === o.dest.id)) er(`${st.name}: destino inexistente`); if (o.dest.t === 'comp' && !compOf(w, o.dest.comp)) wa(`${st.name}: la copa destino no existe, esos clubes quedan afuera`); if (o.sel === 'pos' && st.type === 'groups' && o.to > st.size / st.groups) er(`${st.name}: posición ${o.to} no existe en grupos de ${st.size / st.groups}`); if (o.sel === 'pos' && st.type === 'league' && o.to > st.size) er(`${st.name}: posición ${o.to} fuera de la tabla`); });
    });
    c.slots.forEach(s => {
      if (!c.stages.some(x => x.id === s.stage)) er(`cupo "${s.label}" apunta a una fase inexistente`);
      if (s.src.div && !divOf(w, s.src.div)) er(`cupo "${s.label}" usa una división inexistente`);
      if (s.src.comp && !compOf(w, s.src.comp)) wa(`cupo "${s.label}" depende de ${s.src.comp}, que no está en el escenario`);
      if (s.src.t === 'div_all' && s.src.div && clubsOf(w, s.src.div).length !== +s.n) wa(`cupo "${s.label}": la división tiene ${clubsOf(w, s.src.div).length} clubes y el cupo pide ${s.n}`);
      if ((s.src.t === 'div_rand' || s.src.t === 'div_pos') && s.src.div && clubsOf(w, s.src.div).length < +s.n) er(`cupo "${s.label}": no hay ${s.n} clubes en la división`);
    });
    return msg;
  }
  function validateWorld(w) {
    const msg = [];
    w.divs.forEach(d => {
      const n = clubsOf(w, d.id).length, r = d.rules;
      if (n < 2) msg.push({ lvl: 'warn', msg: `${d.name}: ${n} clubes cargados, no se juega (pendiente)` });
      if (r.up && !divOf(w, r.up)) msg.push({ lvl: 'error', msg: `${d.name}: asciende a una división inexistente` });
      const dn = r.down || {}; if (r.desc && dn.mode === 'fijo' && !divOf(w, dn.to)) msg.push({ lvl: 'error', msg: `${d.name}: tiene descensos sin destino` });
      if (dn.mode === 'afil' && r.desc && (!divOf(w, dn.directa) || !divOf(w, dn.indirecta))) msg.push({ lvl: 'error', msg: `${d.name}: falta destino de descenso por afiliación` });
      let x = d, seen = new Set(); while (x && x.rules.up) { if (seen.has(x.id)) { msg.push({ lvl: 'error', msg: `${d.name}: ciclo en las conexiones de ascenso` }); break; } seen.add(x.id); x = divOf(w, x.rules.up); }
      const used = r.asc + r.red.n + r.prom.n + r.desc * (r.descZona ? autoGroups(d, n) : 1);
      if (n >= 2 && used > n) msg.push({ lvl: 'error', msg: `${d.name}: las plazas de ascenso/descenso (${used}) superan los ${n} clubes` });
    });
    const seen = {}; w.divs.forEach(d => clubsOf(w, d.id).forEach(id => { (seen[id] = seen[id] || []).push(d.name); }));
    Object.entries(seen).forEach(([id, ds]) => { if (ds.length > 1) msg.push({ lvl: 'error', msg: `Inscripción duplicada: ${nm(id)} figura en ${ds.join(' y ')}` }); });
    (w.crosses || []).forEach(x => { if (!divOf(w, x.to)) msg.push({ lvl: 'error', msg: `${x.name}: destino inexistente` }); });
    w.comps.forEach(c => msg.push(...validateComp(w, c)));
    return msg;
  }

  /* ---------- Coeficientes, campeones externos ---------- */
  function extChamp(save, key, y) {
    save.ext[key] = save.ext[key] || {};
    if (save.ext[key][y]) return save.ext[key][y];
    if (y > save.season) return null;
    const confs = { UCL: ['UEFA'], CONCACAF: ['CONCACAF'], AAP: ['AFC', 'CAF', 'OFC'], AFC: ['AFC'], CAF: ['CAF'], OFC: ['OFC'] }[key] || ['UEFA'];
    const pool = Object.values(DB.clubs).filter(c => confs.includes(c.conf));
    let tot = 0; const w = pool.map(c => { const x = Math.exp((c.r - 70) / 5); tot += x; return x; });
    let r = U.hrand(key + y + save.seed) * tot, pick = pool[0];
    for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) { pick = pool[i]; break; } }
    save.ext[key][y] = pick.id; return pick.id;
  }
  function coefYear(save, id, y) {
    const c = club(id); if (!c) return 0;
    const v = save.coef[id] && save.coef[id][y];
    if (v != null) return v;
    if (c.conf !== 'CONMEBOL' || y < save.start) return Math.max(0, Math.round((c.r - 50) * 0.6 + (U.hrand(id + y) - 0.5) * 8));
    return 0;
  }
  function coefSum(save, id, y, n) { let s = 0; for (let k = 1; k <= n; k++) s += coefYear(save, id, y - k); return s; }
  function extTable(save, cty, y) {
    const man = save.manualQual[cty] && save.manualQual[cty][y]; if (man) return man.slice();
    return Object.values(DB.clubs).filter(c => c.country === cty && c.ext).map(c => ({ id: c.id, v: c.r + (U.hrand(cty + y + c.id + save.seed) - 0.5) * 12 })).sort((a, b) => b.v - a.v).map(x => x.id);
  }

  /* ---------- Cupos y clasificación ---------- */
  function prevRank(save, div, y) { const r = save.res[y] && save.res[y].rank[div]; return r || null; }
  function candidates(save, slot, season, def) {
    const s = slot.src, y = season - 1, w = save.world, dn = id => (divOf(w, id) || {}).name || id;
    const list = (ids, why, prim) => ids.map((id, i) => ({ club: id, why: typeof why === 'function' ? why(id, i) : why, primary: i < prim }));
    switch (s.t) {
      case 'div_all': return list(clubsOf(w, s.div), 'Integra ' + dn(s.div) + ' ' + season, 999);
      case 'div_rand': return list(U.shuffle(clubsOf(w, s.div)), 'Cupo por sorteo de ' + dn(s.div), slot.n);
      case 'div_pos': case 'div_champ': {
        let r = prevRank(save, s.div, y), est = false;
        if (!r) { r = clubsOf(w, s.div).slice().sort((a, b) => R(b) - R(a)); est = true; }
        if (s.t === 'div_champ') return list(r, (id, i) => i === 0 ? `Campeón ${dn(s.div)} ${y}${est ? ' (estimado)' : ''}` : `${i + 1}.º tabla anual ${dn(s.div)} ${y} (vacante del campeón)`, 1);
        const f = (s.from || 1) - 1; return list(r.slice(f), (id, i) => `${f + i + 1}.º tabla anual ${dn(s.div)} ${y}${est ? ' (estimado por nivel)' : ''}`, slot.n);
      }
      case 'cup_champ': {
        const yy = s.when === 'actual' ? season : y, ch = save.champs[s.comp] && save.champs[s.comp][yy];
        const out = []; if (ch) out.push({ club: ch.c, why: `Campeón ${compName(save, s.comp)} ${yy}`, primary: true });
        if (ch && ch.f) out.push({ club: ch.f, why: `Finalista ${compName(save, s.comp)} ${yy} (vacante)`, primary: false });
        return out;
      }
      case 'ext_league': { const f = (s.from || 1) - 1; return list(extTable(save, s.country, y).slice(f), (id, i) => `${f + i + 1}.º liga ${s.country} ${y}${save.manualQual[s.country] && save.manualQual[s.country][y] ? ' (carga manual)' : ' (simulado)'}`, slot.n); }
      case 'ext_champ': { const id = extChamp(save, s.key, s.when === 'prev' ? y : season); return id ? [{ club: id, why: `Campeón ${{ UCL: 'UEFA Champions League', CONCACAF: 'Copa de Campeones Concacaf', AAP: 'Copa África-Asia-Pacífico', AFC: 'Champions de Asia', CAF: 'Champions de África' }[s.key] || s.key} ${s.when === 'prev' ? y : season}`, primary: true }] : []; }
      case 'ranking': {
        const pool = Object.values(DB.clubs).filter(c => s.scope === 'country' ? c.country === s.key : c.conf === s.key);
        return pool.map(c => ({ id: c.id, v: coefSum(save, c.id, season, s.seasons || 4) })).sort((a, b) => b.v - a.v || R(b.id) - R(a.id)).map((x, i) => ({ club: x.id, why: `Ranking ${s.key} ${season - (s.seasons || 4)}-${y}: ${i + 1}.º (${x.v} pts)`, primary: i < slot.n }));
      }
      case 'cycle': case 'cycle_ext': {
        const out = [], ev = def.every || 4;
        for (let yy = season - ev; yy < season; yy++) {
          const id = s.t === 'cycle' ? (save.champs[s.comp] && save.champs[s.comp][yy] ? save.champs[s.comp][yy].c : null) : extChamp(save, s.key, yy);
          if (id) out.push({ club: id, why: `Campeón ${s.t === 'cycle' ? compName(save, s.comp) : s.key} ${yy} (ciclo ${season - ev}-${season - 1})`, primary: true });
          else out.push({ club: null, why: `Campeón ${s.t === 'cycle' ? compName(save, s.comp) : s.key} ${yy}: pendiente`, primary: true });
        }
        return out;
      }
      case 'host': case 'inv': case 'manual': return (s.clubs || [s.club]).filter(Boolean).map(id => ({ club: id, why: s.t === 'host' ? 'Anfitrión' : s.t === 'inv' ? 'Invitación' : 'Selección manual', primary: true }));
    }
    return [];
  }
  function resolveSlots(save, def, season, opts) {
    const ents = [], used = new Set(), notes = [], cnt = {};
    (def.excl || []).forEach(cid => { const e = save.eds[cid + '@' + season]; const L = e ? e.entrants : (opts && opts.preview && compOf(save.world, cid) ? resolveSlots(save, compOf(save.world, cid), season, { preview: true }).entrants : []); L.forEach(x => used.add(x.club)); });
    const order = (def.prio && def.prio.length ? def.prio : def.slots.map(s => s.id)).map(id => def.slots.find(s => s.id === id)).filter(Boolean);
    def.slots.forEach(s => { if (!order.includes(s)) order.push(s); });
    const lim = def.maxPerCountry || 0;
    const take = (cid, why, slot) => { ents.push({ club: cid, why, slot: slot.id, stage: slot.stage }); used.add(cid); const k = club(cid).country; cnt[k] = (cnt[k] || 0) + 1; };
    for (const slot of order) {
      const man = def.manual && def.manual[season] && def.manual[season][slot.id];
      let cands = man && man.length ? man.map(id => ({ club: id, why: 'Clasificado real ' + season + ' (fuente cargada)', primary: true })) : candidates(save, slot, season, def);
      let got = 0, pend = 0;
      if (slot.alt) cands = cands.concat(candidates(save, Object.assign({}, slot, { src: slot.alt, n: 99 }), season, def).map(c => Object.assign(c, { primary: false, why: c.why + ' (plaza de "' + slot.label + '")' })));
      for (const c of cands) {
        if (got >= slot.n) break;
        if (!c.club || !club(c.club)) { if (c.primary) { notes.push(c.why); got++; pend++; } continue; }
        if (used.has(c.club)) { if (c.primary) notes.push(`${nm(c.club)} ya clasificó: su plaza de "${slot.label}" ${slot.vac === 'ninguna' ? 'queda vacante' : 'se reasigna'}`); if (slot.vac === 'ninguna' && c.primary) got++; continue; }
        if (!c.primary && slot.vac !== 'siguiente' && !(slot.alt && slot.vac !== 'ninguna')) continue;
        if (lim && slot.lim !== false && (cnt[club(c.club).country] || 0) >= lim) continue;
        take(c.club, c.why, slot); got++;
      }
      if (got < slot.n && slot.vac === 'ranking') {
        const conf = slot.conf || (cands[0] && cands[0].club && club(cands[0].club) ? club(cands[0].club).conf : def.scope);
        const pool = Object.values(DB.clubs).filter(c => c.conf === conf && !used.has(c.id) && (!lim || (cnt[c.country] || 0) < lim)).map(c => ({ id: c.id, v: coefSum(save, c.id, season, 4) })).sort((a, b) => b.v - a.v || R(b.id) - R(a.id));
        for (const p of pool) { if (got >= slot.n) break; take(p.id, `Vacante de "${slot.label}" reasignada por ranking ${conf}`, slot); got++; }
      }
      if (got < slot.n) notes.push(`"${slot.label}": ${slot.n - got} plaza(s) sin cubrir`);
      if (pend) ents.push(...Array.from({ length: pend }, () => ({ club: null, why: 'Pendiente', slot: slot.id, stage: slot.stage, pend: true })));
    }
    return { entrants: ents, notes };
  }

  /* ---------- Apertura/Clausura, clásicos y promedios ---------- */
  const cortoOn = (d, k) => !!(d.fmt.cortos && d.fmt.cortos[k ? 'cl' : 'ap'] !== false);
  const ligaOn = d => d.fmt.liga !== false;
  function parejas(ids) {
    const set = new Set(ids), used = new Set(), out = [];
    ((DB.hist && DB.hist.parejas) || []).forEach(([a, b]) => { a = U.slug(a); b = U.slug(b); if (set.has(a) && set.has(b) && !used.has(a) && !used.has(b)) { out.push([a, b]); used.add(a); used.add(b); } });
    const rest = ids.filter(id => !used.has(id)).sort((a, b) => String(geoOf(club(a)).prov || '99').localeCompare(String(geoOf(club(b)).prov || '99')) || (a < b ? -1 : 1));
    for (let i = 0; i + 1 < rest.length; i += 2) out.push([rest[i], rest[i + 1], 'cercanía']);
    return out;
  }
  function promTable(save, divId) {
    const w = save.world, d = divOf(w, divId), l = save.lg[divId]; if (!d || !l) return [];
    const Y = d.rules.promY || 3, H = (save.prom && save.prom[divId]) || {}, x = divRanking(save, divId), cur = {};
    (x.rank || []).forEach(r => { cur[r.id] = r; });
    const years = []; for (let y = save.season - Y + 1; y < save.season; y++) years.push(y);
    return clubsOf(w, divId).map(id => {
      const per = {}; let pts = 0, pj = 0;
      years.forEach(y => { const h = H[y] && H[y][id]; if (h) { per[y] = h.pts; pts += h.pts; pj += h.pj; } });
      const c = cur[id] || { pts: 0, pj: 0 }; per[save.season] = c.pts; pts += c.pts; pj += c.pj;
      return { id, per, pts, pj, avg: pj ? pts / pj : 0 };
    }).sort((a, b) => b.avg - a.avg || b.per[save.season] - a.per[save.season] || R(b.id) - R(a.id)).map((r, i, a) => Object.assign(r, { pos: i + 1, years: years.concat(save.season) }));
  }
  function promInit(save) {
    if (save.prom) return; save.prom = {};
    Object.entries((DB.hist && DB.hist.prom) || {}).forEach(([div, ys]) => { save.prom[div] = {}; Object.entries(ys).forEach(([y, v]) => { save.prom[div][y] = {}; Object.entries(v.pts).forEach(([n, p]) => { save.prom[div][y][U.slug(n)] = { pts: p, pj: v.pj }; }); }); });
  }
  // Descensos de una división: primero por promedio, después por tabla (sin repetir: si coincide, baja el siguiente de la tabla)
  function relegated(save, d, x) {
    const r = d.rules, out = [], rank = x.rank.map(y => y.id);
    if (r.descProm) promTable(save, d.id).slice(-r.descProm).reverse().forEach(p => out.push({ id: p.id, why: 'Descenso por promedio' }));
    const taken = new Set(out.map(o => o.id));
    if (r.desc) { const L = r.descZona ? [].concat(...x.tables.map(t => t.map(y => y.id).filter(c => !taken.has(c)).slice(-r.desc))) : rank.filter(c => !taken.has(c)).slice(-r.desc); L.forEach(c => out.push({ id: c, why: 'Descenso' })); }
    return out;
  }

  /* ---------- Ediciones (copas) ---------- */
  function active(c, season) { return season >= c.first && (season - c.first) % (c.every || 1) === 0; }
  function deps(c) { const out = []; c.slots.forEach(s => [s.src, s.alt].forEach(x => { if (x && x.t === 'cup_champ' && x.when === 'actual' && !out.includes(x.comp)) out.push(x.comp); })); return out; }
  function depReady(save, d) {
    const ed = save.eds[d + '@' + save.season];
    if (/^(ac1|ac2|anual)_/.test(d)) return save.phase !== 'regular' && (!ed || ed.done);
    return ed ? ed.done : !compOf(save.world, d);
  }
  function createEdition(save, comp, season) {
    const ed = { id: comp.id + '@' + season, comp: comp.id, season, def: U.clone(comp), status: 'review', inbox: {}, st: {}, si: 0, champ: null, fin: null, last: -99, exp: {}, notes: [], entrants: [], done: false };
    const r = resolveSlots(save, ed.def, season); ed.entrants = r.entrants; ed.notes = r.notes;
    ed.def.stages.forEach(st => { const inf = inflow(save.world, ed.def, st.id, c => active(c, season) && !!(save.eds[c.id + '@' + season] || compOf(save.world, c.id))); ed.exp[st.id] = Math.min(st.size, ed.entrants.filter(e => e.stage === st.id && e.club).length + inf.n); });
    ed.steps = estSteps(ed.def);
    save.eds[ed.id] = ed;
    const pend = save.pendIn[ed.id]; if (pend) { pend.forEach(p => (ed.inbox[p.stage] = ed.inbox[p.stage] || []).push(p.e)); delete save.pendIn[ed.id]; }
    return ed;
  }
  function confirmEdition(save, ed) {
    if (ed.status !== 'review') return;
    ed.entrants.forEach((e, i) => { if (e.club) (ed.inbox[e.stage] = ed.inbox[e.stage] || []).push({ club: e.club, why: e.why, seed: 1000 + i }); });
    ed.status = 'run';
  }
  function replaceEntrant(save, ed, idx, cid) { const e = ed.entrants[idx]; if (!e || ed.status !== 'review') return; e.club = cid; e.why = 'Reemplazo manual'; }
  function estSteps(def) { return U.sum(def.stages.map(st => st.type === 'ko' ? Math.ceil(Math.log2(st.size / st.until)) * st.legs : st.type === 'groups' ? (st.size / st.groups - 1) * st.legs : st.rivals + 1)); }
  const roundName = (n, until) => until > 1 && n / 2 <= until ? 'Ronda' : ({ 2: 'Final', 4: 'Semifinales', 8: 'Cuartos de final', 16: 'Octavos de final', 32: '16avos de final', 64: '32avos de final' }[n] || 'Ronda de ' + n);

  function startStage(save, ed, st) {
    let ins = (ed.inbox[st.id] || []).slice().sort((a, b) => a.seed - b.seed);
    if (ins.length < st.size) { // vacantes
      const used = new Set(Object.values(ed.inbox).flat().map(x => x.club));
      const conf = ed.def.scope === 'nacional' ? null : (ed.def.scope === 'FIFA' ? null : ed.def.scope);
      const pool = Object.values(DB.clubs).filter(c => !used.has(c.id) && (conf ? c.conf === conf : ed.def.scope === 'nacional' ? c.country === 'ARG' : true)).sort((a, b) => b.r - a.r);
      while (ins.length < st.size && pool.length) { const c = pool.shift(); ins.push({ club: c.id, why: 'Vacante cubierta por ranking', seed: 9000 + ins.length }); ed.notes.push(`${st.name}: vacante cubierta por ${c.name}`); }
    }
    ins = ins.slice(0, st.size);
    const ids = ins.map(x => x.club);
    const s = { why: Object.fromEntries(ins.map(x => [x.club, x.why])) };
    if (st.type === 'ko') { s.alive = ids; s.rounds = []; s.out = { w: [], l: [] }; }
    if (st.type === 'groups') {
      const G = st.groups, k = st.size / G; s.groups = Array.from({ length: G }, () => []);
      const fixed = st.fixedGroups && st.fixedGroups.length === G && [].concat(...st.fixedGroups).every(id => ids.includes(id));
      if (fixed) s.groups = U.clone(st.fixedGroups);
      for (let p = 0; p < k && !fixed; p++) {
        const pot = ids.slice(p * G, p * G + G); let best = null, bc = 1e9;
        for (let t = 0; t < 40; t++) { const sh = U.shuffle(pot.slice()); const c = st.avoid ? sh.reduce((acc, id, gi) => acc + s.groups[gi].filter(x => club(x)[st.avoid] === club(id)[st.avoid]).length, 0) : 0; if (c < bc) { bc = c; best = sh; } if (!c) break; }
        best.forEach((id, gi) => s.groups[gi].push(id));
      }
      const gr = s.groups.map(g => roundRobin(g, st.legs)); const L = Math.max(...gr.map(x => x.length));
      s.rounds = Array.from({ length: L }, (_, r) => [].concat(...gr.map((x, gi) => (x[r] || []).map(m => Object.assign(m, { grp: gi })))));
      s.md = 0;
    }
    if (st.type === 'league') {
      const P = st.rivals / 2, ps = st.size / P, pots = Array.from({ length: P }, (_, p) => U.shuffle(ids.slice(p * ps, p * ps + ps))), ms = [];
      for (let p = 0; p < P; p++) for (let q = p; q < P; q++) for (let i = 0; i < ps; i++) {
        if (p === q) ms.push({ h: pots[p][i], a: pots[p][(i + 1) % ps] });
        else { ms.push({ h: pots[p][i], a: pots[q][i] }); ms.push({ h: pots[q][(i + 1) % ps], a: pots[p][i] }); }
      }
      let best = null;
      for (let t = 0; t < 60; t++) { const rs = []; U.shuffle(ms).forEach(m => { let r = rs.findIndex(x => !x.busy.has(m.h) && !x.busy.has(m.a)); if (r < 0) { rs.push({ busy: new Set(), ms: [] }); r = rs.length - 1; } rs[r].busy.add(m.h); rs[r].busy.add(m.a); rs[r].ms.push(m); }); if (!best || rs.length < best.length) best = rs; if (rs.length <= st.rivals) break; }
      s.rounds = best.map(r => r.ms.map(m => ({ id: U.uid('m'), h: m.h, a: m.a, g: null }))); s.md = 0; s.clubs = ids;
    }
    ed.st[st.id] = s;
  }
  function koSetup(save, ed, st, s) {
    const k = s.alive.length, target = Math.max(st.until, Math.ceil(k / 2)), nm2 = k - target, byes = s.alive.slice(0, k - 2 * nm2), pool = s.alive.slice(k - 2 * nm2);
    const pairs = [];
    if (st.pairing === 'fixed') for (let i = 0; i < pool.length; i += 2) pairs.push([pool[i], pool[i + 1]]);
    else if (st.pairing === 'random' && s.rounds.length === 0) { const p = U.shuffle(pool.slice()); for (let i = 0; i < p.length; i += 2) pairs.push([p[i], p[i + 1]]); }
    else for (let i = 0; i < nm2; i++) pairs.push([pool[i], pool[pool.length - 1 - i]]);
    const isFinal = target === 1, legs = isFinal ? st.finalLegs : st.legs, neutral = st.home === 'neutral' || (isFinal && st.finalNeutral && legs === 1);
    const ties = pairs.map(([a, b]) => {
      const ms = legs === 2 ? [{ h: b, a }, { h: a, a: b }] : [{ h: a, a: b }];
      return { a, b, ms: ms.map((m, i) => ({ id: U.uid('m'), h: m.h, a: m.a, g: null, neu: neutral, dec: i === ms.length - 1, leg: legs === 2 ? i + 1 : 0, tie: true, tb: st.kotb })) };
    });
    s.cur = { name: roundName(k, st.until) === 'Ronda' ? st.name : roundName(k, st.until), ties, byes, leg: 0, legs };
  }
  function tieAgg(t) { let A = 0, B = 0, aw = 0, bw = 0; t.ms.forEach(m => { if (!m.g) return; if (m.h === t.a) { A += m.g[0]; B += m.g[1]; bw += m.g[1]; } else { A += m.g[1]; B += m.g[0]; aw += m.g[1]; } }); return { A, B, aw, bw }; }
  function needsPens(save, m, g) { // ¿hay que patear penales con este resultado?
    if (!m.dec) return false;
    const t = findTie(save, m); if (!t) return false;
    const old = m.g; m.g = g; const x = tieAgg(t); m.g = old;
    if (x.A !== x.B) return false;
    if (m.tb === 'mejor') return false;
    if (m.tb === 'visitante' && x.aw !== x.bw) return false;
    return true;
  }
  function findTie(save, m) { for (const ed of Object.values(save.eds)) for (const s of Object.values(ed.st)) if (s.cur) for (const t of s.cur.ties) if (t.ms.includes(m)) return t; return null; }
  function tieWinner(t) {
    const x = tieAgg(t); if (x.A !== x.B) return x.A > x.B ? t.a : t.b;
    const m = t.ms[t.ms.length - 1];
    if (m.tb === 'visitante' && x.aw !== x.bw) return x.aw > x.bw ? t.a : t.b;
    if (m.tb === 'mejor' || !m.pen) return t.a;
    return (m.pen[0] > m.pen[1]) === (m.h === t.a) ? t.a : t.b;
  }

  function edMatches(save, ed) {
    if (ed.done || ed.status !== 'run') return [];
    const st = ed.def.stages[ed.si]; if (!st) return [];
    let s = ed.st[st.id];
    if (!s) { const have = (ed.inbox[st.id] || []).length; if (have < (ed.exp[st.id] != null ? ed.exp[st.id] : st.size) && !ed.force) return []; startStage(save, ed, st); s = ed.st[st.id]; ed.force = false; }
    if (st.type === 'ko') { if (!s.cur) koSetup(save, ed, st, s); return s.cur.ties.map(t => t.ms[s.cur.leg]); }
    return s.rounds[s.md] || [];
  }
  function deliver(save, ed, dest, list, why) {
    if (!dest || dest.t === 'fuera') return;
    list.forEach((cid, i) => {
      const e = { club: cid, why, seed: i };
      if (dest.t === 'stage') (ed.inbox[dest.id] = ed.inbox[dest.id] || []).push(e);
      else if (dest.t === 'comp') { const t = save.eds[dest.comp + '@' + ed.season]; e.seed = 500 + i; e.why = why + ' (' + ed.def.name + ')'; if (t) (t.inbox[dest.stage] = t.inbox[dest.stage] || []).push(e); else (save.pendIn[dest.comp + '@' + ed.season] = save.pendIn[dest.comp + '@' + ed.season] || []).push({ stage: dest.stage, e }); }
    });
  }
  function honor(save, cid, title, extra) { save.hon.push(Object.assign({ club: cid, t: title, s: save.season }, extra || {})); }
  function finishStage(save, ed, st, s) {
    const last = ed.si === ed.def.stages.length - 1;
    let ranking = null;
    if (st.type === 'ko') {
      const outs = st.out && st.out.length ? st.out : (last ? [] : [{ sel: 'ganadores', dest: to(ed.def.stages[ed.si + 1].id) }]);
      outs.forEach(o => deliver(save, ed, o.dest, o.sel === 'ganadores' ? s.alive : s.out.l, o.sel === 'ganadores' ? 'Ganador de ' + st.name : 'Eliminado en ' + st.name));
      if (st.until === 1 && st.trophy) honor(save, s.alive[0], st.trophy, { comp: ed.comp });
      if (last && st.until === 1) { ed.champ = s.alive[0]; ed.fin = s.finalist; }
    } else {
      const tables = st.type === 'groups' ? s.groups.map((g, gi) => table(g, [].concat(...s.rounds).filter(m => m.grp === gi), st.tb)) : [table(s.clubs, [].concat(...s.rounds), st.tb)];
      s.tables = tables.map(t => t.map(r => r.id));
      ranking = st.type === 'groups' ? combinedRank(tables) : tables[0].map((r, i) => Object.assign({ zpos: i }, r));
      (st.out || []).forEach(o => { const sel = ranking.filter(r => r.zpos + 1 >= o.from && r.zpos + 1 <= o.to).map(r => r.id); deliver(save, ed, o.dest, sel, `${o.from === o.to ? o.from + '.º' : o.from + '.º-' + o.to + '.º'} de ${st.name}`); });
      if (last) { ed.champ = ranking[0].id; ed.fin = ranking[1] && ranking[1].id; }
    }
    ed.si++;
    if (ed.champ || ed.si >= ed.def.stages.length) {
      ed.done = true;
      if (ed.champ && !ed.def.playoff) {
        save.champs[ed.comp] = save.champs[ed.comp] || {}; save.champs[ed.comp][ed.season] = { c: ed.champ, f: ed.fin };
        honor(save, ed.champ, ed.def.trophy || ed.def.name, { comp: ed.comp });
        if (ed.def.scope !== 'nacional') addCoef(save, ed.champ, 5);
      }
      if (ed.def.playoff) applyPlayoff(save, ed);
    }
  }
  function addCoef(save, id, v) { save.coef[id] = save.coef[id] || {}; save.coef[id][save.season] = (save.coef[id][save.season] || 0) + v; }
  function edAdvance(save, ed) {
    const st = ed.def.stages[ed.si], s = ed.st[st.id];
    if (st.type === 'ko') {
      s.cur.leg++;
      if (s.cur.leg >= s.cur.legs) {
        const winners = [];
        s.cur.ties.forEach(t => { const w = tieWinner(t); t.w = w; winners.push(w); s.out.l.push(w === t.a ? t.b : t.a); if (s.alive.length === 2) s.finalist = w === t.a ? t.b : t.a; });
        const keep = new Set(s.cur.byes.concat(winners)); s.alive = s.alive.filter(x => keep.has(x));
        s.rounds.push(s.cur); s.cur = null;
        if (s.alive.length <= st.until) finishStage(save, ed, st, s);
      }
    } else { s.md++; if (s.md >= s.rounds.length) finishStage(save, ed, st, s); }
  }

  /* ---------- Temporada ---------- */
  // Liga local jugable: división debajo del Regional de su región; el campeón sube al Regional y el último del Regional vuelve a su liga
  function ligaOps(w, L) {
    const id = 'liga_' + U.slug(String(L.key)); if (divOf(w, id)) return [];
    const reg = w.divs.find(d => d.regionKey === L.region && d.rules.up && /^r_/.test(d.id)) || w.divs.find(d => /^r_/.test(d.id));
    const ops = [{ op: 'div_add', div: { id, name: L.name, level: (reg ? reg.level : 6) + 1, ligaRegion: L.region, liga: L.key, note: 'Liga local. El campeón juega el ' + (reg ? reg.name : 'Regional Amateur') + ' la temporada siguiente.', src: 'fi_ligas',
      fmt: { groups: 1, rounds: L.clubs.length < 8 ? 4 : 2 }, rules: { up: reg ? reg.id : null, asc: 1, ascMode: 'tabla', red: { n: 0, legs: 1 }, prom: { n: 0, legs: 2 }, desc: 0, descZona: false, down: { mode: 'fijo', to: null } } } },
      { op: 'club_in', div: id, clubs: L.clubs }];
    if (reg) ops.push({ op: 'div_set', id: reg.id, patch: { rules: { desc: Math.max(reg.rules.desc || 0, 1), down: { mode: 'liga' } } } });
    return ops;
  }
  function newCareer(scn, clubId, ops) {
    const _s = newCareer0(scn, clubId, ops); promInit(_s); return _s;
  }
  function newCareer0(scn, clubId, ops) {
    const save = { v: 1, seed: Math.floor(Math.random() * 1e6), scenario: scn.id, scenarioName: scn.name, club: clubId, start: scn.season, season: scn.season, world: U.clone({ divs: scn.divs, comps: scn.comps, crosses: scn.crosses, regs: scn.regs, sched: scn.sched || {} }), eds: {}, pendIn: {}, champs: {}, ext: {}, coef: {}, res: {}, hon: [], hist: {}, queue: [], manualQual: {}, log: [] };
    (ops || []).forEach(o => applyOp(save.world, o, save));
    save.ext = {}; Object.entries(DB.hist.ext || {}).forEach(([k, v]) => { save.ext[k] = {}; Object.entries(v).forEach(([y, n]) => { save.ext[k][y] = U.slug(n); }); });
    Object.entries(DB.hist.comp || {}).forEach(([k, v]) => { save.champs[k] = {}; Object.entries(v).forEach(([y, n]) => { save.champs[k][y] = { c: U.slug(n) }; }); });
    buildSeason(save);
    return save;
  }
  function buildSeason(save) {
    const w = save.world; save.lg = {}; save.moves = []; save.phase = 'regular'; save.fecha = 0;
    w.divs.forEach(d => {
      const ids = clubsOf(w, d.id); if (ids.length < 2) return;
      let groups = w.regs[d.id].groups; const g = autoGroups(d, ids.length);
      const ok = groups.length && groups.every(x => x.length >= 2) && (d.fmt.groups === 0 || groups.length === d.fmt.groups);
      if (!ok) groups = w.regs[d.id].groups = regroup(ids, g);
      const gr = groups.map(gg => roundRobin(gg, d.fmt.rounds));
      let pairs = null;
      if (d.fmt.clasicos && groups.length === 1 && d.fmt.rounds !== 2) {
        pairs = parejas(groups[0]); const all = [].concat(...gr[0]);
        gr[0].push(pairs.map(([a, b]) => { const m0 = all.find(m => (m.h === a && m.a === b) || (m.h === b && m.a === a)); return { h: m0 ? m0.a : b, a: m0 ? m0.h : a, id: U.uid('m'), g: null, clasico: true }; }));
      }
      const L = Math.max(...gr.map(x => x.length));
      save.lg[d.id] = { pairs, groups: groups.map(x => x.slice()), rounds: Array.from({ length: L }, (_, r) => [].concat(...gr.map((x, gi) => (x[r] || []).map(m => Object.assign(m, { grp: gi }))))), md: 0 };
    });
    save.G = Math.max(1, ...Object.values(save.lg).map(l => l.rounds.length));
    Object.values(save.lg).forEach(l => { l.at = l.rounds.map((_, m) => Math.floor(m * save.G / l.rounds.length)); });
    // copas: Object.keys(save.eds) de temporadas viejas se limpian
    Object.keys(save.eds).forEach(k => { if (save.eds[k].season < save.season) delete save.eds[k]; });
    w.comps.forEach(c => { if (active(c, save.season) && !deps(c).length && !save.eds[c.id + '@' + save.season]) createEdition(save, c, save.season); });
  }
  function divRanking(save, id) {
    const l = save.lg[id]; if (!l) return [];
    const all = [].concat(...l.rounds);
    const tables = l.groups.map((g, gi) => table(g, all.filter(m => m.grp === gi), ['pts', 'dg', 'gf']));
    return { tables, rank: combinedRank(tables) };
  }
  function spacing(save, ed) { const w = ed.def.window || [0.1, 0.9]; return Math.max(1, Math.floor((w[1] - w[0]) * save.G / Math.max(1, ed.steps))); }
  function edDue(save, ed) {
    if (ed.done) return false;
    if (save.phase !== 'regular') return true;
    const w = ed.def.window || [0.1, 0.9];
    return save.fecha >= Math.floor(w[0] * save.G) && save.fecha - ed.last >= spacing(save, ed);
  }
  function collect(save, peek) {
    const out = [];
    if (save.phase === 'regular') Object.entries(save.lg).forEach(([id, l]) => {
      while (l.md < l.rounds.length && l.at[l.md] <= save.fecha) { if (l.at[l.md] === save.fecha) { l.rounds[l.md].forEach(m => out.push({ m, kind: 'liga', label: (divOf(save.world, id) || {}).name + ' · Fecha ' + (l.md + 1) + (m.clasico ? ' · Fecha de clásicos' : ''), unit: 'lg:' + id })); break; } l.md++; }
    });
    Object.values(save.eds).forEach(ed => {
      if (ed.season !== save.season || !edDue(save, ed)) return;
      if (ed.status === 'review') { if (peek) return; confirmEdition(save, ed); }
      const ms = edMatches(save, ed), st = ed.def.stages[ed.si];
      if (!st) return;
      const s = ed.st[st.id], lab = ed.def.name + ' · ' + (st.type === 'ko' && s && s.cur ? s.cur.name + (s.cur.legs === 2 ? (s.cur.leg ? ' (vuelta)' : ' (ida)') : '') : st.name + (s && s.rounds ? ' · Fecha ' + (s.md + 1) : ''));
      ms.forEach(m => out.push({ m, kind: ed.def.playoff ? 'playoff' : 'copa', label: lab, unit: 'ed:' + ed.id, scope: ed.def.scope }));
    });
    return out;
  }
  function playFecha(save, results) {
    results = results || {};
    const list = collect(save), units = new Set();
    list.forEach(x => {
      const m = x.m, r = results[m.id];
      if (r) { m.g = r.g; if (r.pen) m.pen = r.pen; } else { m.g = simScore(m.h, m.a, m.neu); }
      if (m.tie && !m.pen && needsPens(save, m, m.g)) m.pen = simPens();
      if (x.scope && x.scope !== 'nacional') { [[m.h, m.g[0] - m.g[1]], [m.a, m.g[1] - m.g[0]]].forEach(([id, d]) => addCoef(save, id, d > 0 ? 2 : d === 0 ? 1 : 0)); }
      units.add(x.unit);
    });
    units.forEach(u => { const [k, id] = u.split(/:(.+)/); if (k === 'lg') save.lg[id].md++; else { const ed = save.eds[id]; edAdvance(save, ed); ed.last = save.fecha; } });
    save.fecha++;
    if (save.phase === 'regular') save.world.divs.forEach(d => { const l = save.lg[d.id]; if (cortoOn(d, 0) && l && l.md >= Math.ceil(l.rounds.length / 2) && !save.eds['ac1_' + d.id + '@' + save.season]) corto(save, d, 0); });
    // ediciones dependientes del mismo año
    save.world.comps.forEach(c => { if (active(c, save.season) && deps(c).length && !save.eds[c.id + '@' + save.season] && deps(c).every(d => depReady(save, d))) createEdition(save, c, save.season); });
    if (save.phase === 'regular' && save.fecha >= save.G) endRegular(save);
    else if (save.phase === 'post' && !list.length) {
      const wait = Object.values(save.eds).filter(e => e.season === save.season && !e.done);
      if (!wait.length) save.phase = 'end';
      else if (!units.size) wait.forEach(e => { e.force = true; if (e.status === 'review') confirmEdition(save, e); });
    }
    return list;
  }

  function mkPlayoff(save, id, name, entrants, st, fx) {
    const def = { id, name, scope: 'nacional', playoff: true, slots: [], stages: [Object.assign(ko('po', name, entrants.length, { legs: 1, finalLegs: 1, home: 'better', kotb: 'mejor', finalNeutral: false }), st || {})], window: [0, 1] };
    const ed = { id: id + '@' + save.season, comp: id, season: save.season, def, status: 'run', inbox: { po: entrants.map((c, i) => ({ club: c, why: '', seed: i })) }, st: {}, si: 0, exp: { po: entrants.length }, steps: 1, last: -99, notes: [], entrants: [], fx, done: false };
    save.eds[ed.id] = ed; return ed;
  }
  // Torneos cortos (Apertura/Clausura): playoff de los mejores de cada zona con los partidos de cada mitad
  function corto(save, d, k) {
    const l = save.lg[d.id], cfg = d.fmt.cortos, half = Math.ceil(l.rounds.length / 2), ms = [].concat(...(k ? l.rounds.slice(half) : l.rounds.slice(0, half)));
    const G = l.groups.length, per = Math.max(1, Math.floor((cfg.top || 16) / G));
    const tabs = l.groups.map((g, gi) => table(g, ms.filter(m => m.grp === gi), ['pts', 'dg', 'gf']).slice(0, per).map(r => r.id));
    const ent = []; for (let i = 0; i < per; i++) tabs.forEach(t => { if (t[i]) ent.push(t[i]); });
    let n = 1; while (n * 2 <= ent.length) n *= 2; if (n < 2) return null;
    const nm = cfg.names[k] || (k ? 'Clausura' : 'Apertura'), ed = mkPlayoff(save, (k ? 'ac2_' : 'ac1_') + d.id, nm + ' ' + d.name, ent.slice(0, n), { home: 'better', kotb: 'penales', finalNeutral: true }, { type: 'title', div: d.id, name: nm + ' ' + d.name, short: true, lbl: nm });
    if (!k) { const r = Math.ceil(Math.log2(n)); ed.def.window = [save.fecha / save.G, Math.min(1, (save.fecha + r + 1) / save.G)]; ed.steps = r; }
    return ed;
  }
  function applyPlayoff(save, ed) {
    const s = ed.st.po, fx = ed.fx; if (!fx) return;
    if (fx.type === 'up') s.alive.forEach(c => save.moves.push({ club: c, from: fx.div || (fx.xfrom || []).find(id => clubsOf(save.world, id).includes(c)), to: fx.to, why: ed.def.name }));
    if (fx.type === 'title') { honor(save, s.alive[0], 'Campeón ' + fx.name, { div: fx.div, comp: fx.short ? ed.comp : undefined, lbl: fx.lbl }); save.champs[ed.comp] = save.champs[ed.comp] || {}; save.champs[ed.comp][ed.season] = { c: s.alive[0], f: s.finalist }; }
    if (fx.type === 'prom') s.rounds[0].ties.forEach(t => { const w = t.w; if (w === t.b) { save.moves.push({ club: t.b, from: fx.low, to: fx.up, why: 'Ganó la promoción' }); save.moves.push({ club: t.a, from: fx.up, to: fx.low, why: 'Perdió la promoción' }); } });
  }
  function endRegular(save) {
    const w = save.world; save.phase = 'post'; save.final = {};
    const P = new Set(), D = new Set();
    w.divs.forEach(d => {
      const x = divRanking(save, d.id); if (!x.rank) return;
      save.final[d.id] = x;
      const r = d.rules, rank = x.rank.map(y => y.id);
      relegated(save, d, x).forEach(o => { D.add(o.id); const t = downTarget(w, d, o.id); if (t) save.moves.push({ club: o.id, from: d.id, to: t, why: o.why }); });
      if (r.descProm) { promInit(save); const H = save.prom[d.id] = save.prom[d.id] || {}; H[save.season] = {}; x.rank.forEach(y => { H[save.season][y.id] = { pts: y.pts, pj: y.pj }; }); Object.keys(H).forEach(k => { if (+k < save.season - 6) delete H[k]; }); }
    });
    w.divs.forEach(d => {
      const x = save.final[d.id]; if (!x) return;
      const r = d.rules, rank = x.rank.map(y => y.id).filter(c => !D.has(c)), up = r.up && divOf(w, r.up) ? r.up : null;
      let used = new Set();
      if (r.ascMode === 'finalZonas' && x.tables.length > 1 && (up || true)) {
        const winners = x.tables.map(t => t[0].id); winners.forEach(c => used.add(c));
        mkPlayoff(save, 'fz_' + d.id, 'Final ' + d.name, winners.sort((a, b) => rank.indexOf(a) - rank.indexOf(b)), { until: up ? Math.max(1, Math.min(r.asc, winners.length - 1)) : 1, home: 'neutral', kotb: 'penales', finalNeutral: true }, up && r.asc ? { type: 'up', to: up, div: d.id } : { type: 'title', div: d.id, name: d.name });
      } else {
        const anyC = cortoOn(d, 0) || cortoOn(d, 1);
        if (d.fmt.cortos) { save.champs['anual_' + d.id] = save.champs['anual_' + d.id] || {}; save.champs['anual_' + d.id][save.season] = { c: rank[0], f: rank[1] }; }
        if (anyC) { if (ligaOn(d)) honor(save, rank[0], 'Campeón de Liga · ' + d.name, { div: d.id, comp: 'anual_' + d.id, lbl: 'Campeón de Liga (tabla anual)' }); }
        else if (ligaOn(d)) honor(save, rank[0], 'Campeón ' + d.name, { div: d.id });
        if (up && r.asc) rank.slice(0, r.asc).forEach(c => { used.add(c); P.add(c); save.moves.push({ club: c, from: d.id, to: up, why: 'Ascenso directo' }); });
      }
      const rest = rank.filter(c => !used.has(c));
      if (up && r.red.n) { const e = rest.splice(0, Math.min(r.red.n, rest.length)); if (e.length > 1) mkPlayoff(save, 'red_' + d.id, 'Reducido ' + d.name, e, { legs: r.red.legs, finalLegs: r.red.legs }, { type: 'up', to: up, div: d.id }); }
      if (up && r.prom.n) {
        const ux = save.final[up];
        if (ux) { const uppers = ux.rank.map(y => y.id).filter(c => !D.has(c)).slice(-r.prom.n).reverse(), lowers = rest.splice(0, r.prom.n), ent = []; uppers.forEach((u, i) => { if (lowers[i]) ent.push(u, lowers[i]); }); if (ent.length) mkPlayoff(save, 'prom_' + d.id, 'Promoción ' + (divOf(w, up) || {}).name + ' - ' + d.name, ent, { pairing: 'fixed', until: ent.length / 2, legs: r.prom.legs, finalLegs: r.prom.legs, kotb: 'mejor' }, { type: 'prom', up, low: d.id }); }
      }
    });
    w.divs.forEach(d => { if (d.fmt.cortos && save.lg[d.id]) { if (cortoOn(d, 0) && !save.eds['ac1_' + d.id + '@' + save.season]) corto(save, d, 0); if (cortoOn(d, 1)) corto(save, d, 1); } });
    // título para divisiones con final de zonas
    w.divs.forEach(d => { if (save.eds['fz_' + d.id + '@' + save.season]) save.eds['fz_' + d.id + '@' + save.season].titleOf = { id: d.id, name: d.name }; });
    (w.crosses || []).forEach(x => {
      const ent = []; x.from.forEach(id => { const f = save.final[id]; if (f) f.rank.map(y => y.id).filter(c => !P.has(c) && !D.has(c)).slice(0, x.per).forEach(c => ent.push(c)); });
      if (!ent.length || !divOf(w, x.to)) return;
      if (ent.length === 1) { save.moves.push({ club: ent[0], from: null, to: x.to, why: x.name }); return; }
      mkPlayoff(save, 'x_' + x.id, x.name, U.shuffle(ent), { until: Math.max(1, Math.min(x.n, Math.floor(ent.length / 2))), legs: x.legs, finalLegs: x.legs, home: x.neutral ? 'neutral' : 'better', kotb: 'penales', pairing: 'random' }, { type: 'up', to: x.to, xfrom: x.from });
    });
  }
  // honores de final de zonas (cuando el ganador asciende también es campeón)
  const _apply = applyPlayoff;
  applyPlayoff = function (save, ed) { _apply(save, ed); if (ed.titleOf && ed.fx && ed.fx.type === 'up') { const s = ed.st.po; const champ = s.rounds.length ? s.rounds[s.rounds.length - 1].ties[0].w : s.alive[0]; honor(save, champ, 'Campeón ' + ed.titleOf.name, { div: ed.titleOf.id }); } };

  function endSeason(save) {
    if (save.phase !== 'end') return false;
    const w = save.world, y = save.season, res = { rank: {} };
    Object.entries(save.final || {}).forEach(([id, x]) => {
      res.rank[id] = x.rank.map(r => r.id);
      x.rank.forEach((r, i) => { (save.hist[r.id] = save.hist[r.id] || []).push({ s: y, div: id, dn: (divOf(w, id) || {}).name, pos: i + 1, pts: r.pts, dg: r.dg }); });
    });
    save.res[y] = res;
    const moved = new Set(), summary = [];
    save.moves.forEach(mv => {
      if (moved.has(mv.club) || (!w.regs[mv.to] && mv.to !== '_liga')) return; moved.add(mv.club);
      applyOp(w, { op: 'club_move', club: mv.club, to: mv.to });
      if (mv.to === '_liga') { w.out = (w.out || []).filter(x => x.id !== mv.club).concat([{ id: mv.club, from: mv.from, y }]); }
      const h = save.hist[mv.club]; if (h && h.length) h[h.length - 1].mv = mv.to === '_liga' ? 'Liga local' : (divOf(w, mv.to) || {}).name;
      summary.push({ club: mv.club, from: mv.from, to: mv.to, why: mv.why });
    });
    save.lastMoves = summary;
    if (save.mode !== 'club') aprSeason(save);
    if (!w.sched && save.scenario === 'base') w.sched = baseSched(); // partidas guardadas antes del calendario
    const due = (w.sched && w.sched[y + 1]) || [];
    due.forEach(op => applyOp(w, op, save));
    if (due.length) { save.log.push({ s: y + 1, t: (due.some(o => !o.pid) ? 'Calendario AFA: ' : 'Plan de cambios: ') + due.map(o => o.label).join(', ') }); delete w.sched[y + 1]; }
    save.queue.forEach(op => applyOp(w, op, save));
    if (save.queue.length) save.log.push({ s: y + 1, t: 'Cambios programados aplicados: ' + save.queue.map(o => o.label || o.op).join(', ') });
    save.queue = [];
    Object.keys(save.res).forEach(k => { if (+k < y - 6) delete save.res[k]; });
    save.season++;
    buildSeason(save);
    return summary;
  }

  /* ---------- Geografía y reestructuración ---------- */
  // Ubicación de un club: departamento (5 dígitos INDEC) y provincia (2 dígitos).
  function geoOf(c) {
    if (!c) return {};
    const P = (typeof DATA2 !== 'undefined' && DATA2.PCODE) || {}, prov = c.dept ? String(c.dept).slice(0, 2) : (P[c.prov] || (c.prov === 'CABA' ? '02' : null));
    return { dept: c.dept ? String(c.dept) : null, prov };
  }
  // Una zona es una lista de claves: provincias ("14") o departamentos ("06441"). Manda la más específica.
  function inGeo(keys, g) { return !!(keys && g) && (keys.includes(g.dept) || keys.includes(g.prov)); }
  function geoPick(list, g) { return list.find(x => x.geo && x.geo.includes(g.dept)) || list.find(x => x.geo && x.geo.includes(g.prov)) || null; }
  function zoneOf(zs, c) {
    const g = geoOf(c); if (!zs || !g.prov) return null;
    return zs.zones.find(z => (z.keys || []).includes(g.dept)) || zs.zones.find(z => (z.keys || []).includes(g.prov)) || null;
  }
  function planDivId(i, z) { return i === 0 ? 'lpf' : i === 1 && !z ? 'pn' : 'n' + (i + 1) + (z ? '_' + z : ''); }
  // Orden de mérito para repartir clubes: nivel, posición final (si hay temporada jugada), nivel de juego.
  function meritOrder(w, save) {
    const pos = {};
    w.divs.forEach(d => { const f = save && save.final && save.final[d.id]; const ids = f ? f.rank.map(r => r.id) : clubsOf(w, d.id).slice().sort((a, b) => R(b) - R(a)); const n = ids.length || 1; ids.forEach((id, i) => { pos[id] = i / n; }); });
    // los movimientos de la temporada ya se aplicaron: el nivel es el de la división actual
    const lvl = {}; w.divs.forEach(d => clubsOf(w, d.id).forEach(id => { lvl[id] = d.level; }));
    return Object.keys(lvl).sort((a, b) => lvl[a] - lvl[b] || (pos[a] ?? .5) - (pos[b] ?? .5) || R(b) - R(a));
  }
  function restructure(w, plan, save) {
    const order = meritOrder(w, save), taken = new Set(), old = w.divs.slice(), notes = [];
    const pool = () => order.filter(id => !taken.has(id));
    const divs = [], regs = {}, Z = plan.zonesets || {}, oL = w.divs.find(d => d.id === 'lpf') || {}, oc = (oL.fmt || {}).cortos;
    plan.levels.forEach((L, i) => {
      const zs = L.zs && Z[L.zs], last = i === plan.levels.length - 1;
      const units = zs ? zs.zones.map(z => ({ z, id: planDivId(i, z.id), name: L.name + ' · ' + z.name, geo: z.keys.slice() })) : [{ z: null, id: planDivId(i), name: L.name, geo: null }];
      units.forEach(u => {
        const want = last && L.all ? Infinity : +L.n || 0;
        let ids = pool().filter(id => !u.z || zoneOf(zs, club(id)) === u.z).slice(0, want);
        ids.forEach(id => taken.add(id));
        if (ids.length < want && want !== Infinity) notes.push(`${u.name}: ${ids.length} de ${want} clubes`);
        divs.push({ id: u.id, name: u.name, level: i + 1, tier: i, geo: u.geo, fmt: Object.assign({ groups: +L.groups || 1, rounds: +L.rounds || 2 }, u.id === 'lpf' && oc ? { cortos: U.clone(oc), liga: (oL.fmt || {}).liga, clasicos: (oL.fmt || {}).clasicos } : {}), rules: null, note: 'Creada con el diseñador de pirámide.' });
        regs[u.id] = ids;
      });
    });
    if (plan.levels.length) { // clubes sin lugar: al último nivel, a su zona o a la más chica
      const lastDivs = divs.filter(d => d.tier === plan.levels.length - 1), L = plan.levels[plan.levels.length - 1];
      const rest = pool();
      if (L.all) rest.forEach(id => { const t = geoPick(lastDivs, geoOf(club(id))) || lastDivs.slice().sort((a, b) => regs[a.id].length - regs[b.id].length)[0]; regs[t.id].push(id); taken.add(id); });
      else if (rest.length) notes.push(`${rest.length} clubes quedan fuera de la pirámide (vuelven a sus ligas)`);
    }
    // reglas: a quién sube y a quién baja cada división
    const byTier = t => divs.filter(d => d.tier === t);
    const overlap = (a, b) => { if (!a || !b) return 0; const pa = a.map(k => k.slice(0, 2)), pb = b.map(k => k.slice(0, 2)); return a.filter(k => b.includes(k)).length * 2 + pa.filter(k => pb.includes(k)).length; };
    divs.forEach(d => {
      const L = plan.levels[d.tier], ups = byTier(d.tier - 1), downs = byTier(d.tier + 1);
      const up = !ups.length ? null : ups.length === 1 ? ups[0].id : (ups.slice().sort((a, b) => overlap(b.geo, d.geo) - overlap(a.geo, d.geo))[0]).id;
      const promOk = ups.length === 1 && byTier(d.tier).length === 1;
      d.rules = { up, asc: up ? +L.asc || 0 : 0, ascMode: (+L.groups || 1) > 1 ? 'finalZonas' : 'tabla', red: { n: up ? +L.red || 0 : 0, legs: 1 }, prom: { n: up && promOk ? +L.prom || 0 : 0, legs: 2 }, desc: downs.length ? +L.desc || 0 : 0, descZona: false, down: !downs.length ? { mode: 'fijo', to: null } : downs.length === 1 ? { mode: 'fijo', to: downs[0].id } : { mode: 'geo', to: downs.map(x => x.id) } };
      if (d.id === 'lpf' && oL.rules && oL.rules.descProm && d.rules.desc >= 1) { d.rules.descProm = Math.min(oL.rules.descProm, d.rules.desc); d.rules.promY = oL.rules.promY || 3; d.rules.desc -= d.rules.descProm; } // el diseñador cuenta descensos totales
    });
    // reemplazar la estructura: cada división vieja se reemplaza por la más poblada de su nivel (o del más cercano)
    const newIds = new Set(divs.map(d => d.id)), maxL = Math.max(...divs.map(d => d.level));
    old.forEach(o => { if (!newIds.has(o.id)) { const lv = Math.min(maxL, Math.max(1, o.level)); const t = divs.filter(d => d.level === lv).sort((a, b) => regs[b.id].length - regs[a.id].length)[0] || divs[0]; replRef(w, o.id, t ? t.id : null); } });
    // divisiones grandes: grupos de unos 20 para que la temporada no sea eterna
    divs.forEach(d => { const n = regs[d.id].length; if (d.fmt.groups <= 1 && n > 24) { d.fmt.groups = Math.ceil(n / 20); d.rules.ascMode = 'finalZonas'; if (d.rules.asc < 1 && d.rules.up) d.rules.asc = 1; } });
    w.divs = divs; w.regs = {}; divs.forEach(d => { w.regs[d.id] = { groups: regroup(regs[d.id], autoGroups(d, regs[d.id].length)) }; });
    w.crosses = (w.crosses || []).filter(x => newIds.has(x.to) && x.from.every(f => newIds.has(f)));
    w.comps.forEach(c => notes.push(...rebalanceSlots(w, c)));
    w.lastPlanNotes = notes;
    if (save) { (save.hon || []).forEach(h => { if (h.div && !newIds.has(h.div)) h.note = h.note || 'División anterior a la reestructuración'; }); save.log.push({ s: save.season + 1, t: 'Reestructuración: ' + plan.levels.map(l => l.name).join(', ') + (notes.length ? ' (' + notes.join('; ') + ')' : '') }); }
    return notes;
  }
  // Ajusta los cupos por división de una copa para que cada fase reciba los clubes que espera.
  function rebalanceSlots(w, c) {
    const notes = [];
    // dos cupos que ahora apuntan a la misma división se unifican
    const seen = {}; c.slots = c.slots.filter(s => { if (!s.src.div || !/div_(all|rand)/.test(s.src.t)) return true; const k = s.stage + '|' + s.src.div; if (seen[k]) { seen[k].n += +s.n; if (s.src.t === 'div_all') seen[k].src.t = 'div_all'; return false; } seen[k] = s; return true; });
    c.slots.forEach(s => { if (!s.src.div) return; const n = clubsOf(w, s.src.div).length; if (s.src.t === 'div_all' || +s.n > n) s.n = n; });
    c.stages.forEach(st => {
      const sl = c.slots.filter(s => s.stage === st.id), tot = U.sum(sl.map(s => +s.n || 0)) + inflow(w, c, st.id).n;
      let diff = st.size - tot; if (!diff) return;
      const adj = sl.filter(s => (s.src.t === 'div_rand' || s.src.t === 'div_all') && s.src.div);
      if (!adj.length) return;
      if (diff > 0) { adj.filter(s => s.src.t === 'div_rand').forEach(s => { const room = clubsOf(w, s.src.div).length - s.n; const k = Math.max(0, Math.min(room, diff)); s.n += k; diff -= k; }); }
      else { adj.slice().reverse().filter(s => s.src.t === 'div_rand').forEach(s => { const k = Math.min(s.n, -diff); s.n -= k; diff += k; }); }
      notes.push(`${c.name}: cupos por división ajustados${diff ? ' (faltan ' + diff + ')' : ''}`);
      c.slots = c.slots.filter(s => +s.n > 0);
    });
    return notes;
  }

  /* ---------- Vista de la temporada ---------- */
  function userDiv(save) { return save.world.divs.find(d => clubsOf(save.world, d.id).includes(save.club)); }

  /* ---------- Caminos: metropolitano (directos) e interior (indirectos) ---------- */
  const CAMINOS = { metro: { name: 'Camino metropolitano', afil: 'Afiliado directo a AFA' }, interior: { name: 'Camino del interior', afil: 'Afiliado a una liga local' } };
  function afilOf(id) { const c = club(id) || {}; return c.afil === 'pendiente' ? (c.region === 'AMBA' ? 'directa' : 'indirecta') : c.afil; }
  // Columna de cada división: 'tronco' si mezcla los dos caminos (LPF, Primera Nacional), si no 'metro' o 'interior'.
  function divColumn(w, d) {
    const ids = clubsOf(w, d.id).filter(id => club(id) && club(id).country === 'ARG');
    if (ids.length) { const dir = ids.filter(id => afilOf(id) === 'directa').length; return dir === ids.length ? 'metro' : dir === 0 ? 'interior' : 'tronco'; }
    if (d.regionKey) return 'interior';
    const up = d.rules && d.rules.up && divOf(w, d.rules.up); return up && up.id !== d.id && up.level > 0 && up.level < d.level ? divColumn(w, up) : 'tronco';
  }
  // Escalones desde la división actual del club hasta la cima, siguiendo "asciende a".
  function ladder(w, clubId) {
    const cur = w.divs.find(d => clubsOf(w, d.id).includes(clubId)), steps = [], seen = {};
    for (let d = cur; d && !seen[d.id]; d = d.rules.up && divOf(w, d.rules.up)) { seen[d.id] = 1; steps.push(d); }
    const a = afilOf(clubId);
    return { cur, steps, camino: a === 'directa' ? 'metro' : a === 'indirecta' ? 'interior' : null };
  }
  function calendar(save) {
    const rows = [];
    for (let f = 0; f < save.G; f++) {
      const r = { f, items: [] };
      Object.entries(save.lg).forEach(([id, l]) => { const md = l.at.indexOf(f); if (md >= 0) { const m = l.rounds[md].find(x => x.h === save.club || x.a === save.club); if (m) r.items.push({ t: 'liga', label: 'Fecha ' + (md + 1), m }); } });
      Object.values(save.eds).forEach(ed => {
        if (ed.season !== save.season || ed.def.playoff) return;
        const w = ed.def.window || [0.1, 0.9], a = Math.floor(w[0] * save.G), b = Math.floor(w[1] * save.G), sp = spacing(save, ed);
        if (f >= a && f <= b && (f - a) % sp === 0 && (f - a) / sp < ed.steps) { const inIt = Object.values(ed.inbox).flat().some(x => x.club === save.club) || ed.entrants.some(x => x.club === save.club); r.items.push({ t: ed.def.scope === 'nacional' ? 'copa' : 'intl', label: ed.def.name, mine: inIt }); }
      });
      rows.push(r);
    }
    return rows;
  }

  function previewCtx(world, season, save) {
    if (save) return Object.assign({}, save, { world, eds: Object.assign({}, save.eds), season: Math.max(save.season, season) });
    const ctx = { world, season, start: season, seed: 7, eds: {}, champs: {}, ext: {}, coef: {}, res: {}, manualQual: {}, pendIn: {} };
    Object.entries(DB.hist.ext || {}).forEach(([k, v]) => { ctx.ext[k] = {}; Object.entries(v).forEach(([y, n]) => { ctx.ext[k][y] = U.slug(n); }); });
    Object.entries(DB.hist.comp || {}).forEach(([k, v]) => { ctx.champs[k] = {}; Object.entries(v).forEach(([y, n]) => { ctx.champs[k][y] = { c: U.slug(n) }; }); });
    return ctx;
  }
  function nextEdition(c, season) { let y = Math.max(season, c.first); while ((y - c.first) % (c.every || 1)) y++; return y; }
  function init(db) { DB = db; }
  return { ligaOps, vote, voteApply, aprInit, aprGlobal, confianza, voters, planSize, cancelPlan, flows, promTable, parejas, relegated, U, init, previewCtx, nextEdition, buildCatalog, baseScenario, templates, initials, colorsFor, roundRobin, table, combinedRank, divRanking, clubsOf, divOf, compOf, rulesText, applyOp, opLabel, validateWorld, validateComp, inflow, resolveSlots, createEdition, confirmEdition, replaceEntrant, edMatches, newCareer, buildSeason, collect, playFecha, endSeason, needsPens, findTie, tieAgg, userDiv, ladder, restructure, geoOf, zoneOf, meritOrder, planDivId, divColumn, afilOf, CAMINOS, calendar, coefSum, extChamp, active, simScore, simPens, regroup, autoGroups, REG_IDS, downTarget, compName, candidates };
})();
if (typeof module !== 'undefined') module.exports = { E, DATA };
