// Asistente: plan drástico y gradual para cambiar el tamaño de una división
const fs = require('fs'), assert = require('assert');
const code = fs.readFileSync('src/data.js', 'utf8') + '\n' + fs.readFileSync('src/data2.js', 'utf8') + '\n' + fs.readFileSync('src/engine.js', 'utf8');
const m = { exports: {} }; new Function('module', code)(m); const { E, DATA } = m.exports;
const b = E.baseScenario(); E.init({ clubs: b.clubs, hist: DATA.HIST });
const play = s => { let n = 0; while (s.phase !== 'end' && n < 500) { E.playFecha(s, {}); n++; } E.endSeason(s); };
const size = s => E.clubsOf(s.world, 'lpf').length;
// gradual: 30 → 20 en 5 temporadas, programado en 2026 (arranca en 2027)
let s = E.newCareer(b.scenario, 'talleres');
let p = E.planSize(s.world, 'lpf', 20, 5, 2027); assert(!p.err, p.err);
assert.deepStrictEqual(p.rows.map(r => r.size), [30, 28, 26, 24, 22, 20]);
s.queue.push(p.op);
const seen = [];
for (let i = 0; i < 7; i++) { play(s); seen.push(size(s)); }
console.log('gradual', seen.join(' → '));
assert.deepStrictEqual(seen, [30, 28, 26, 24, 22, 20, 20], 'llega a 20 y se queda');
assert.strictEqual(s.world.divs.find(d => d.id === 'lpf').rules.desc, 1, 'vuelven las reglas de siempre');
assert(s.log.some(l => /Plan de cambios/.test(l.t)));
// drástico: 22 → 16 en Primera B de golpe
s = E.newCareer(b.scenario, 'talleres'); p = E.planSize(s.world, 'b', 16, 1, 2027); assert(!p.err, p.err); s.queue.push(p.op);
play(s); play(s); const nb = E.clubsOf(s.world, 'b').length; console.log('drástico B', nb, p.rows.map(r => r.size).join(' → '));
assert(Math.abs(nb - 16) <= 2, 'B cerca de 16 (los descensos de la Nacional van según camino)'); assert(p.warn.some(x => /camino/.test(x)));
// agrandar: LPF 30 → 34 en 2
s = E.newCareer(b.scenario, 'talleres'); p = E.planSize(s.world, 'lpf', 34, 2, 2027); assert(!p.err, p.err); s.queue.push(p.op);
play(s); play(s); play(s); console.log('agrandar', size(s)); assert.strictEqual(size(s), 34);
// cancelar a mitad: queda en el tamaño alcanzado
s = E.newCareer(b.scenario, 'talleres'); p = E.planSize(s.world, 'lpf', 20, 5, 2027); s.queue.push(p.op);
play(s); play(s); E.cancelPlan(s.world, p.op.pid, s.season + 1); play(s); play(s);
console.log('cancelado', size(s)); assert.strictEqual(size(s), 26); assert.strictEqual(s.world.divs.find(d => d.id === 'lpf').rules.desc, 1);
assert(E.planSize(s.world, 'lpf', 2, 1, 2030).err, 'mínimo 4');
// Asamblea: de golpe se rechaza y gradual se aprueba; crisis y moción de censura
s = E.newCareer(b.scenario, null); s.mode = 'afa';
const vG = E.vote(s, s.world, [E.planSize(s.world, 'lpf', 20, 1, 2027, { cur: true }).op]), vS = E.vote(s, s.world, [E.planSize(s.world, 'lpf', 20, 5, 2027, { cur: true }).op]);
console.log('asamblea de golpe', Math.round(vG.pct * 100) + '%', 'gradual', Math.round(vS.pct * 100) + '%');
assert(!vG.pass && vS.pass && vS.pct > vG.pct, 'gradual tiene más apoyo');
const a0 = E.aprGlobal(s); E.voteApply(s, vG, true); assert(E.aprGlobal(s) < a0, 'el decreto baja la aprobación');
Object.keys(s.apr).forEach(k => { s.apr[k] = 10; }); play(s); assert.strictEqual(s.crisis, 1); assert(E.vote(s, s.world, [E.planSize(s.world, 'lpf', 28, 2, 2028, { cur: true }).op]).need > 0.6, 'crisis pide 2/3');
Object.keys(s.apr).forEach(k => { s.apr[k] = 10; }); play(s); assert(s.mocion, 'moción de censura');
const r = E.confianza(s); assert(!r.ok && s.depuesto, 'con 10% pierde el voto de confianza');
console.log('asistente ok');
