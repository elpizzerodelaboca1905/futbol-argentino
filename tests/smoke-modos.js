// Modos: Presidente de club, Presidente de AFA y Chiqui Tapia (interfaz en jsdom)
const {JSDOM}=require('jsdom');const fs=require('fs');const assert=require('assert');
const html=fs.readFileSync('site/index.html','utf8');
const mk=(store)=>{const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){w.scrollTo=()=>{};w.fetch=()=>Promise.resolve({ok:false});if(store)w.localStorage.setItem('fa26-v1',store);}});return dom;};
const run=(dom)=>{const w=dom.window,d=w.document;const click=sel=>{const el=d.querySelector(sel);if(!el)throw new Error('no '+sel);el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};const txt=()=>d.querySelector('#app').textContent.replace(/\s+/g,' ');return {w,d,click,txt};};
const errs=[];
// 1) AFA: sin club, simula, cierra temporada, programa cambios
let dom=mk(),{w,d,click,txt}=run(dom); w.addEventListener('error',e=>errs.push(e.message));
click('[data-a=mode][data-v=afa]'); assert(/Asumí la presidencia/.test(txt()));
click('[data-a=start]'); assert(/Presidencia de AFA/.test(txt()),'hero AFA'); assert(!d.querySelector('[data-a=play]'),'sin Jugar fecha');
click('[data-a=simAll]'); click('[data-a=endSeason]'); assert(/Temporada 2027/.test(txt()));
click('[data-a=sub][data-v=hist]'); assert(/Campeones/.test(txt()) && /2026/.test(txt()));
click('[data-a=edOpen]'); assert(/programan para la temporada 2028/.test(txt()),'editor en cola');
const store=w.localStorage.getItem('fa26-v1'); assert.strictEqual(JSON.parse(store).save.mode,'afa'); assert.strictEqual(JSON.parse(store).save.club,null);
console.log('afa ok');
// 2) Club: editor sin cola
dom=mk();({w,d,click,txt}=run(dom)); w.addEventListener('error',e=>errs.push(e.message));
click('[data-a=fdivPick][data-v=b]'); click('[data-a=pick][data-id=camioneros]'); click('[data-a=start]');
assert(/Presidente de club/.test(txt())); assert(!d.querySelector('#app [data-a=edOpen]'),'sin botón de reglas');
click('[data-a=go][data-v=ed]'); assert(/las reglas de tu partida las pone la AFA/.test(txt())); assert(!/Programar cambios en la partida/.test(txt()));
console.log('club ok');
// 3) Chiqui: club + reglas
dom=mk();({w,d,click,txt}=run(dom)); w.addEventListener('error',e=>errs.push(e.message));
click('[data-a=mode][data-v=chiqui]'); click('[data-a=fdivPick][data-v=lpf]'); click('[data-a=pick][data-id=barracas-central]'); click('[data-a=start]');
assert(/Modo Chiqui Tapia/.test(txt())); click('#app [data-a=edOpen]'); assert(/programan para la temporada 2027/.test(txt()));
console.log('chiqui ok');
// 4) Partida vieja sin modo: se trata como Chiqui (tenía club y editor)
const old=JSON.parse(store); delete old.save.mode; dom=mk(JSON.stringify(old));({w,d,click,txt}=run(dom));
assert(/Modo Chiqui Tapia/.test(txt()),'compat'); console.log('compat ok');
// 5) Diseñador de pirámide desde el modo AFA
dom=mk();({w,d,click,txt}=run(dom)); w.addEventListener('error',e=>errs.push(e.message));
click('[data-a=mode][data-v=afa]'); click('[data-a=start]'); click('#app [data-a=edOpen]'); click('[data-a=edTab][data-v=pyr]'); click('[data-a=plNew][data-v=ej]');
assert(/Bajan 2 de Primera División y suben 2 de Segunda División: cuadra/.test(txt()),'balance');
click('[data-a=plToDraft]'); click('[data-a=edApply]'); assert(/Asamblea rechazó/.test(txt()),'reestructura rechazada'); click('[data-a=edDecree]'); assert.strictEqual(JSON.parse(w.localStorage.getItem('fa26-v1')).save.queue[0].op,'restructure');
click('[data-a=go][data-v=car]'); click('[data-a=simAll]'); click('[data-a=endSeason]');
const sv=JSON.parse(w.localStorage.getItem('fa26-v1')).save; assert.strictEqual([].concat(...sv.world.regs.lpf.groups).length,20); assert.strictEqual([].concat(...sv.world.regs.pn.groups).length,24);
console.log('piramide ok');
assert.deepStrictEqual(errs,[]); console.log('ERR',errs);
// 6) Asistente: Primera de 30 a 26 en 2 temporadas, queda en el calendario
{ const dom=mk();const {w,d,click,txt}=run(dom); w.addEventListener('error',e=>errs.push(e.message));
click('[data-a=mode][data-v=afa]'); click('[data-a=start]'); click('#app [data-a=edOpen]');
assert(/¿Qué querés cambiar\?/.test(txt()),'asistente por defecto');
click('[data-a=wzKind][data-v=size]'); for(let i=0;i<4;i++) click('[data-a=wzStep][data-k=to][data-d="-1"]');
click('[data-a=wzK][data-v="4"]'); click('[data-a=wzK][data-v="2"]');
assert(/Así quedaría/.test(txt()) && /Temporada 2027/.test(txt()),'vista previa');
click('[data-a=wzGo]'); assert(/Listo:/.test(txt()),'programado');
const q=JSON.parse(w.localStorage.getItem('fa26-v1')).save.queue; assert.strictEqual(q.length,1); assert.strictEqual(q[0].op,'plan'); assert.strictEqual(q[0].to,26);
click('[data-a=go][data-v=car]'); click('[data-a=sub][data-v=hist]'); assert(/Calendario de cambios/.test(txt()) && /de 30 a 26/.test(txt()),'calendario');
click('[data-a=simAll]'); click('[data-a=endSeason]'); click('[data-a=sub][data-v=hist]'); assert(/Cancelar plan/.test(txt()),'plan en curso');
console.log('asistente ok'); }
// 7) Asamblea: de golpe se rechaza, decreto baja la aprobación; voto de confianza
{ const dom=mk();const {w,d,click,txt}=run(dom); w.addEventListener('error',e=>errs.push(e.message));
click('[data-a=mode][data-v=afa]'); click('[data-a=start]'); assert(/Aprobación de los presidentes/.test(txt()),'barra');
const ap0=+d.querySelector('.apr b').textContent.replace('%','');
click('#app [data-a=edOpen]'); click('[data-a=wzKind][data-v=size]'); for(let i=0;i<10;i++) click('[data-a=wzStep][data-k=to][data-d="-1"]');
assert(/Así votaría hoy la Asamblea/.test(txt()) && /No alcanza/.test(txt()),'pronóstico');
click('[data-a=wzGo]'); assert(/La Asamblea rechazó/.test(txt()),'rechazo');
click('[data-a=wzDecree]'); assert(/impusiste por decreto/.test(txt()));
click('[data-a=go][data-v=car]'); const ap1=+d.querySelector('.apr b').textContent.replace('%',''); assert(ap1<ap0,'el decreto enoja: '+ap0+' -> '+ap1);
click('[data-a=sub][data-v=hist]'); assert(/Los más enojados/.test(txt()) && /impuesto por decreto/.test(txt()));
const sv=JSON.parse(w.localStorage.getItem('fa26-v1')); sv.save.mocion=true; w.localStorage.setItem('fa26-v1',JSON.stringify(sv));
console.log('asamblea ok', ap0, '->', ap1); }
{ const sv=null; }
console.log('ERR', errs); if (errs.length) process.exit(1);
