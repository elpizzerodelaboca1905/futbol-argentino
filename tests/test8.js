// Arrancar con un club de liga local (Norte Social y Deportivo, Liga de Laboulaye)
const fs = require('fs'), assert = require('assert');
const code = fs.readFileSync('src/data.js', 'utf8') + '\n' + fs.readFileSync('src/data2.js', 'utf8') + '\n' + fs.readFileSync('src/engine.js', 'utf8');
const m = { exports: {} }; new Function('module', code)(m); const { E, DATA } = m.exports;
const b = E.baseScenario(); E.init({ clubs: b.clubs, hist: DATA.HIST });
const L = JSON.parse(fs.readFileSync('site/ligas.json')), C = JSON.parse(fs.readFileSync('site/clubes_locales.json'));
const rec = ([id, name, city, prov, region, , dept, , ligas]) => ({ id, name, short: E.initials(name), city, prov, region, country: 'ARG', afil: 'indirecta', ligas, r: 30, c1: '#333', c2: '#fff', local: true, dept });
const recs = C.clubs.filter(c => c[8].includes(24)).map(rec);
const me = recs.find(r => r.name === 'Norte Social y Deportivo'); assert(me);
const play = s => { let n = 0; while (s.phase !== 'end' && n < 500) { E.playFecha(s, {}); n++; } return E.endSeason(s); };
const div = (s, id) => s.world.divs.find(d => E.clubsOf(s.world, d.id).includes(id));
const ops = E.ligaOps(b.scenario, { key: 24, name: L[24][1], region: me.region, clubs: recs });
const s = E.newCareer(b.scenario, me.id, ops);
assert.strictEqual(div(s, me.id).name, 'Liga Regional de Fútbol de Laboulaye');
assert.strictEqual(E.clubsOf(s.world, 'liga_24').length, 14);
assert.deepStrictEqual(E.ladder(s.world, me.id).steps.map(d => d.id).slice(0, 4), ['liga_24', 'r_cen', 'fa', 'pn']);
play(s);
const up = E.clubsOf(s.world, 'r_cen').filter(id => recs.some(r => r.id === id));
assert.strictEqual(up.length, 1, 'el campeón de la liga sube al Regional');
assert.strictEqual(E.clubsOf(s.world, 'liga_24').length, 13);
// forzar: el club del usuario en el Regional, último, vuelve a su liga
const s2 = E.newCareer(b.scenario, me.id, ops);
s2.world.regs.liga_24.groups = s2.world.regs.liga_24.groups.map(g => g.filter(x => x !== me.id));
s2.world.regs.r_cen.groups[0].push(me.id); E.buildSeason(s2);

let back = false;
for (let i = 0; i < 6 && !back; i++) { play(s2); back = E.clubsOf(s2.world, 'liga_24').includes(me.id); if (!back && div(s2, me.id).id !== 'r_cen') break; }
console.log('liga local ok', back ? '(volvió a su liga desde el Regional)' : '(no descendió en 6 temporadas)');
