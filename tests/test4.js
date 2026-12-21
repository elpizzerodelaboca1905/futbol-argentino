// Caminos: afiliación deducida por división y escalera hasta la cima
const fs=require('fs'), assert=require('assert');
const code=['data.js','data2.js','engine.js'].map(f=>fs.readFileSync('src/'+f,'utf8')).join('\n');
const m={exports:{}}; new Function('module',code)(m); const {E,DATA}=m.exports;
const b=E.baseScenario(); E.init({clubs:b.clubs, hist:DATA.HIST}); const w=b.scenario;
const arg=Object.values(b.clubs).filter(c=>c.country==='ARG');
assert.strictEqual(arg.filter(c=>c.afil==='pendiente').length, 0, 'no quedan afiliaciones pendientes en la base');
['b','c','prom'].forEach(d=>E.clubsOf(w,d).forEach(id=>assert.strictEqual(b.clubs[id].afil,'directa',id+' en '+d)));
['fa'].concat(Object.values(E.REG_IDS)).forEach(d=>E.clubsOf(w,d).forEach(id=>assert.strictEqual(b.clubs[id].afil,'indirecta',id+' en '+d)));
const col=Object.fromEntries(w.divs.map(d=>[d.id,E.divColumn(w,d)]));
assert.deepStrictEqual([col.lpf,col.pn,col.b,col.fa,col.r_cen],['tronco','tronco','metro','interior','interior']);
const L=E.ladder(w,'camioneros'); assert.strictEqual(L.camino,'metro'); assert.deepStrictEqual(L.steps.map(d=>d.id),['b','pn','lpf']);
const reg=E.clubsOf(w,'r_cen')[0], L2=E.ladder(w,reg); assert.deepStrictEqual(L2.steps.map(d=>d.id),['r_cen','fa','pn','lpf']); assert.strictEqual(L2.camino,'interior');
assert.strictEqual(E.downTarget(w,E.divOf(w,'pn'),'colon'),'b'); assert.strictEqual(E.downTarget(w,E.divOf(w,'pn'),'godoy-cruz'),'fa');
console.log('caminos ok');
