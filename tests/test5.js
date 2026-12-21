// Diseñador de pirámide: reestructuración 20 / 24 / Tercera por 4 zonas / Cuarta por 9 regiones (todos los que quedan)
const fs=require('fs'), assert=require('assert');
const code=['data.js','data2.js','engine.js'].map(f=>fs.readFileSync('src/'+f,'utf8')).join('\n');
const m={exports:{}}; new Function('module',code)(m); const {E,DATA}=m.exports;
const b=E.baseScenario(); E.init({clubs:b.clubs, hist:DATA.HIST}); const U=E.U;
const P=(a)=>a.split(' ');
const zonesets={
  z4:{name:'4 zonas',zones:[{id:'nor',name:'Norte',keys:P('38 66 90 86 10 46 22 34 54 18')},{id:'cen',name:'Centro',keys:P('14 82 30 74 70 50')},{id:'met',name:'Metropolitana',keys:P('02 06')},{id:'sur',name:'Sur',keys:P('42 58 62 26 78 94')}]},
  z9:{name:'9 regiones',zones:[{id:'nor',name:'Norte',keys:P('38 66 90')},{id:'lno',name:'Litoral Norte',keys:P('22 34 54 18')},{id:'cen',name:'Centro',keys:P('14 86 10 46')},{id:'lsu',name:'Litoral Sur',keys:P('82 30')},{id:'cuy',name:'Cuyo',keys:P('74 70 50')},{id:'met',name:'Metropolitana',keys:P('02')},{id:'pam',name:'Pampeana',keys:P('06 42')},{id:'pat',name:'Patagonia',keys:P('58 62 26 78 94')},{id:'x',name:'Vacía',keys:[]}]}
};
const plan={zonesets,levels:[
  {name:'Primera',n:20,groups:1,rounds:2,asc:0,red:0,prom:0,desc:2},
  {name:'Segunda',n:24,groups:1,rounds:2,asc:1,red:8,prom:0,desc:4},
  {name:'Tercera',zs:'z4',n:16,groups:1,rounds:2,asc:1,red:0,prom:0,desc:2},
  {name:'Cuarta',zs:'z9',all:true,groups:1,rounds:2,asc:1,red:0,prom:0,desc:0}]};
const scn=U.clone(b.scenario); const total=scn.divs.reduce((t,d)=>t+E.clubsOf(scn,d.id).length,0);
E.applyOp(scn,{op:'restructure',plan});
const cnt=Object.fromEntries(scn.divs.map(d=>[d.id,E.clubsOf(scn,d.id).length]));
console.log(cnt, scn.lastPlanNotes);
assert.strictEqual(cnt.lpf,20); assert.strictEqual(cnt.pn,24); assert.strictEqual(scn.divs.filter(d=>d.tier===2).length,4);
assert.strictEqual(Object.values(cnt).reduce((a,b)=>a+b,0), total, 'no se pierde ningún club');
assert(E.clubsOf(scn,'lpf').includes('river-plate'));
// geografía: un club de Córdoba en Tercera va a la zona Centro
const t3=scn.divs.filter(d=>d.tier===2); t3.forEach(d=>E.clubsOf(scn,d.id).forEach(id=>{const g=E.geoOf(b.clubs[id]); assert(d.geo.includes(g.prov), id+' fuera de zona '+d.name);}));
// descenso por zona desde Segunda
const seg=E.divOf(scn,'pn'); assert.strictEqual(seg.rules.down.mode,'geo'); assert.strictEqual(E.downTarget(scn,seg,'talleres'),'n3_cen');
assert.strictEqual(E.divOf(scn,'n4_cuy').rules.up,'n3_cen');
const val=E.validateWorld(scn).filter(x=>x.lvl==='error'); console.log('errores', val.map(x=>x.msg)); assert.deepStrictEqual(val,[]);
// se juega una temporada completa con la estructura nueva y el cambio programado desde una carrera
const save=E.newCareer(b.scenario,'talleres'); let n=0; while(save.phase!=='end'&&n++<600) E.playFecha(save,{});
save.queue.push({op:'restructure',plan,label:'nueva'}); E.endSeason(save);
assert.strictEqual(E.clubsOf(save.world,'lpf').length,20); n=0; while(save.phase!=='end'&&n++<600) E.playFecha(save,{}); assert.strictEqual(save.phase,'end');
const mv=E.endSeason(save); console.log('temporada 2027 jugada; movimientos', mv.length, 'Tercera→Segunda', mv.filter(x=>/^n3_/.test(x.from)&&x.to==='pn').length);
console.log('pyramide ok');
