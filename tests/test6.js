// Copas nacionales 2026/27: Apertura y Clausura LPF, Trofeo de Campeones, Supercopas y Recopa de Campeones
const fs = require('fs'), assert = require('assert');
const code = fs.readFileSync('src/data.js', 'utf8') + '\n' + fs.readFileSync('src/data2.js', 'utf8') + '\n' + fs.readFileSync('src/engine.js', 'utf8');
const m = { exports: {} }; new Function('module', code)(m); const { E, DATA } = m.exports;
const b = E.baseScenario(); E.init({ clubs: b.clubs, hist: DATA.HIST });
const save = E.newCareer(b.scenario, 'talleres');
assert(!save.eds['tdc@2026'], 'el Trofeo espera al Clausura');
const ent = id => save.eds[id].entrants.map(e => e.club).sort().join(',');
assert.strictEqual(ent('supa@2026'), 'estudiantes-de-la-plata,independiente-rivadavia');
assert.strictEqual(ent('supi@2026'), 'estudiantes-de-la-plata,rosario-central');
const play = () => { let n = 0, apAt = -1; while (save.phase !== 'end' && n < 400) { E.playFecha(save, {}); n++; if (apAt < 0 && save.eds['ac1_lpf@' + save.season]) apAt = save.fecha; } return apAt; };
for (const y of [2026, 2027]) {
  const apAt = play();
  const ap = save.eds['ac1_lpf@' + y], cl = save.eds['ac2_lpf@' + y], tdc = save.eds['tdc@' + y];
  assert(ap && ap.done && cl && cl.done && tdc && tdc.done, 'cortos y trofeo jugados ' + y);
  assert(apAt > 0 && apAt < save.G, 'el Apertura se define a mitad de año');
  assert.strictEqual(ap.exp.po, 16);
  for (const k of ['ac1_lpf', 'ac2_lpf', 'anual_lpf', 'tdc', 'supa', 'supi', 'ca']) assert(save.champs[k] && save.champs[k][y] && save.champs[k][y].c, 'campeón ' + k + ' ' + y);
  const pair = new Set([save.champs.ac1_lpf[y].c, save.champs.ac2_lpf[y].c]);
  if (pair.size === 2) assert.strictEqual(ent('tdc@' + y), [...pair].sort().join(','));
  if (y === 2027) assert(save.eds['recc@2027'] && save.eds['recc@2027'].done && save.champs.recc[2027], 'recopa de campeones 2027');
  console.log(y, ['ac1_lpf', 'ac2_lpf', 'anual_lpf', 'tdc', 'supa', 'supi', 'ca', 'recc'].map(k => k + '=' + (save.champs[k] && save.champs[k][y] ? save.champs[k][y].c : '-')).join(' '));
  E.endSeason(save);
  if (y === 2026) {
    const d = save.world.divs.find(x => x.id === 'lpf'), l = save.lg.lpf;
    assert.strictEqual(l.groups.length, 1, 'LPF 2027 en tabla única'); assert.strictEqual(E.clubsOf(save.world, 'lpf').length, 30);
    assert.strictEqual(l.rounds.length, 30, '29 fechas + fecha de clásicos'); assert(l.rounds[29].every(m => m.clasico) && l.rounds[29].length === 15, 'fecha 30 = clásicos');
    assert(l.pairs.some(p => p.join() === 'boca-juniors,river-plate'), 'superclásico'); assert(d.fmt.cortos, 'conserva Apertura y Clausura');
    assert(save.log.some(x => /Calendario AFA/.test(x.t))); assert(!save.world.sched[2027]);
  }
}
assert.strictEqual(E.compName(save, 'ac1_lpf'), 'Apertura Liga Profesional');
// partida guardada antes del calendario: recibe igual el formato 2027
const old = E.newCareer(b.scenario, 'talleres'); delete old.world.sched; let k = 0; while (old.phase !== 'end' && k < 400) { E.playFecha(old, {}); k++; } E.endSeason(old);
assert.strictEqual(old.lg.lpf.groups.length, 1, 'compat formato 2027');
// promedios: datos reales 2024-2025 y descenso
const pr = E.newCareer(b.scenario, 'talleres'), t0 = E.promTable(pr, 'lpf'), boca = t0.find(r => r.id === 'boca-juniors');
assert.strictEqual(boca.pts, 129); assert.strictEqual(boca.pj, 73);
while (pr.phase !== 'end') E.playFecha(pr, {});
const dn = pr.moves.filter(m => m.from === 'lpf'), last = E.promTable(pr, 'lpf').slice(-1)[0].id;
assert.strictEqual(dn.length, 2); assert.strictEqual(dn.find(m => m.why === 'Descenso por promedio').club, last, 'baja el peor promedio');
assert.notStrictEqual(dn[0].club, dn[1].club);
// sacar Apertura y Campeón de Liga
const sv = E.newCareer(b.scenario, 'talleres'), dl = sv.world.divs.find(d => d.id === 'lpf'); dl.fmt.cortos.ap = false; dl.fmt.liga = false;
while (sv.phase !== 'end') E.playFecha(sv, {});
assert(!sv.eds['ac1_lpf@2026'] && sv.eds['ac2_lpf@2026'].done, 'sin Apertura, con Clausura');
assert(!sv.hon.some(h => /Campeón de Liga/.test(h.t)), 'sin Campeón de Liga');
console.log('copas ok');
