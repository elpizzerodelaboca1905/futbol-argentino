const fs=require('fs');
const code=fs.readFileSync('src/data.js','utf8')+'\n'+fs.readFileSync('src/data2.js','utf8')+'\n'+fs.readFileSync('src/engine.js','utf8');
const m={exports:{}}; new Function('module',code)(m); const {E,DATA}=m.exports;
const b=E.baseScenario(); E.init({clubs:b.clubs, hist:DATA.HIST});
const v=E.validateWorld(b.scenario); console.log('validation', v.filter(x=>x.lvl==='error').map(x=>x.msg), v.filter(x=>x.lvl==='warn').length+' warns');
const save=E.newCareer(b.scenario,'talleres');
console.log('G',save.G, Object.keys(save.eds));
let n=0; while(save.phase!=='end' && n<400){E.playFecha(save,{});n++;}
console.log('fechas',n, save.phase);
Object.values(save.eds).forEach(e=>console.log(e.id, e.done, e.champ, e.notes.slice(0,2)));
console.log('moves',save.moves.length, save.moves.slice(0,12).map(x=>x.club+':'+x.from+'>'+x.to+' '+x.why));
const lpfBefore=E.clubsOf(save.world,'lpf').length;
const sum=E.endSeason(save); console.log('season',save.season,'lpf',lpfBefore,'->',E.clubsOf(save.world,'lpf').length,'pn',E.clubsOf(save.world,'pn').length,'fa',E.clubsOf(save.world,'fa').length,'b',E.clubsOf(save.world,'b').length);
console.log(Object.keys(save.eds));
const lib=save.eds['lib@2027']; console.log(lib.entrants.filter(e=>e.club&&['ARG'].includes(m.exports.E&&b.clubs[e.club].country)).map(e=>e.club+' | '+e.why));
console.log('hon', save.hon.slice(0,15).map(h=>h.club+' '+h.t));
console.log('size', JSON.stringify(save).length);
