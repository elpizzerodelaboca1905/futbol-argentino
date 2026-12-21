const fs=require('fs');
const code=fs.readFileSync('src/data.js','utf8')+'\n'+fs.readFileSync('src/data2.js','utf8')+'\n'+fs.readFileSync('src/engine.js','utf8');
const m={exports:{}}; new Function('module',code)(m); const {E,DATA}=m.exports;
const b=E.baseScenario(); E.init({clubs:b.clubs, hist:DATA.HIST});
const T=E.templates(), U=E.U;
// 1) Escenario duplicado + copa creada en el editor (antes de la carrera)
const scn=U.clone(b.scenario); scn.id='mio'; scn.base=false;
const cup=U.clone(T.tpl_grupos); cup.id='copa_test'; cup.name='Copa del Editor'; cup.first=2026; delete cup.tpl;
cup.slots=[{id:'a',label:'LPF',src:{t:'div_rand',div:'lpf'},n:8,stage:'grp',vac:'siguiente'},{id:'b',label:'PN',src:{t:'div_rand',div:'pn'},n:4,stage:'grp',vac:'siguiente'},{id:'c',label:'Federal A',src:{t:'div_rand',div:'fa'},n:4,stage:'grp',vac:'siguiente'}];
E.applyOp(scn,{op:'comp_add',comp:cup});
console.log('valid copa', E.validateComp(scn,cup));
const user='talleres';
const save=E.newCareer(scn,user);
const win=(save)=>{const r={}; E.collect(save).forEach(x=>{const mm=x.m; if(mm.h===user) r[mm.id]={g:[3,0]}; else if(mm.a===user) r[mm.id]={g:[0,3]};}); return r;};
const run=()=>{let n=0; while(save.phase!=='end'&&n<500){E.playFecha(save,win(save));n++;} return n;};
run();
const ce=save.eds['copa_test@2026']; console.log('Copa del Editor:', ce.done, ce.champ, Object.keys(ce.st), ce.st.ko.rounds.map(r=>r.name));
console.log('LPF pos talleres', save.final.lpf.rank.findIndex(r=>r.id===user)+1);
// 2) Programar para la próxima temporada: fusionar C + Promocional, Libertadores con fase liga, prioridad tabla anual
const libL=U.clone(T.tpl_lib_liga); delete libL.tpl; libL.prio=['arg_t','lib_c','sud_c','arg1','arg2'];
const sud=U.clone(E.compOf(save.world,'sud')); sud.slots.push({id:'x4',label:'Ranking CONMEBOL (plazas ex Fase 3)',src:{t:'ranking',scope:'conf',key:'CONMEBOL',seasons:4},n:4,stage:'grp',vac:'siguiente'});
const cBefore=E.clubsOf(save.world,'c').concat(E.clubsOf(save.world,'prom'));
const honC=save.hon.filter(h=>h.div==='prom').length;
save.queue.push({op:'comp_set',id:'lib',comp:libL,label:'Libertadores fase liga'},{op:'comp_set',id:'sud',comp:sud,label:'Sudamericana ajustada'},{op:'div_merge',a:'c',b:'prom',name:'Primera C unificada',groups:2,label:'Fusión C + Promocional'});
// preview validation on a clone
const w2=U.clone(save.world); save.queue.forEach(o=>E.applyOp(w2,o)); console.log('valid tras cambios', E.validateWorld(w2).filter(x=>x.lvl==='error'));
// format applies from next edition: current lib edition keeps old def
console.log('lib 2026 stages', save.eds['lib@2026'].def.stages.map(s=>s.id).join(','));
E.endSeason(save);
const after=E.clubsOf(save.world,'c'); 
const movedOut=save.lastMoves.filter(x=>x.from==='c'||x.from==='prom');
console.log('fusion: clubes antes',cBefore.length,'ahora',after.length, 'divs',save.world.divs.map(d=>d.id).join(','));
console.log('historial prom conservado', honC, '->', save.hon.filter(h=>h.div==='c'&&h.note).length, 'merged', JSON.stringify(E.divOf(save.world,'c').merged));
const missing=cBefore.filter(id=>!E.clubsOf(save.world,'c').includes(id) && !save.lastMoves.some(x=>x.club===id)); console.log('clubes perdidos en fusion', missing);
console.log('hist club prom sample', JSON.stringify(save.hist[cBefore[cBefore.length-1]]));
// 3) Libertadores 2027 fase liga
const lib=save.eds['lib@2027']; console.log('lib 2027 stages', lib.def.stages.map(s=>s.id).join(','), 'entrants', lib.entrants.length);
console.log('user entra por:', lib.entrants.filter(e=>e.club===user).map(e=>e.why));
console.log(lib.notes.slice(0,4));
run();
console.log('lib champ', lib.champ, 'liga table top', lib.st.liga.tables[0].slice(0,3));
const ic=save.eds['ic@2027']; console.log('ic', ic&&ic.entrants.map(e=>e.club+' '+e.why), ic&&ic.champ);
console.log('honores usuario', save.hon.filter(h=>h.club===user).map(h=>h.s+' '+h.t));
// 4) Mundial 2029: ciclo
const cwc=E.compOf(save.world,'cwc'); const r=E.resolveSlots(save,cwc,2029,{preview:true});
console.log('CWC 2029 usuario:', r.entrants.filter(e=>e.club===user).map(e=>e.why), 'total', r.entrants.length);
console.log(r.entrants.filter(e=>e.slot==='cmb_c').map(e=>e.club+' '+e.why), r.notes.slice(0,5));
