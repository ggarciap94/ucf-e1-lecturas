'use strict';
const id = name => document.getElementById(name);
const edition = 'ucf-e1-01';
const pages = ['inicio','lectura','voto','tarea','cierre'];
const approach = {1:'Control sin skill educativa',2:'Anything to Course',3:'Control sin skill educativa',4:'Anything to Course'};
const order = pair => crypto.getRandomValues(new Uint8Array(1))[0] % 2 ? pair : [...pair].reverse();
const fresh = () => ({edition, startedAt:new Date().toISOString(),round:0,rounds:[[1,2],[3,4]].map(pair=>({pages:order(pair),seen:[],visits:[]}))});
let state;
try {state=JSON.parse(localStorage.getItem(edition));} catch {}
if(!state || state.edition!==edition || !Array.isArray(state.rounds) || state.rounds.length!==2) state=fresh();
const current = () => state.rounds[state.round];
const now = () => new Date().toISOString();
function save() {
  try {localStorage.setItem(edition,JSON.stringify(state));}
  catch {id('aviso').textContent='El navegador no pudo conservar los cambios. Descarga tus respuestas antes de cerrar.';}
}
function show(name) {
  for (const page of pages) id(page).hidden=page!==name;
  window.scrollTo(0,0);
  id('continuar').hidden=!state.diagnosis;
  if(name==='inicio') id('previa').value=state.diagnosis||'';
}
function read(label) {
  const r=current();
  show('lectura');
  for(const [i,l] of ['A','B'].entries()){
    const frame=id('hoja'+l);
    frame.hidden=l!==label;
    id('tab'+l).setAttribute('aria-pressed',String(l===label));
    if(l===label && frame.getAttribute('src')!=='hoja-'+r.pages[i]+'.html') frame.src='hoja-'+r.pages[i]+'.html';
  }
  if(!r.seen.includes(label))r.seen.push(label);
  r.visits.push({page:label,at:now()});
  id('roundinfo').textContent='Pareja '+(state.round+1)+' de 2 · Explicación '+label;
  id('ampliar').href='hoja-'+r.pages[label==='A'?0:1]+'.html';
  save();
}
function voting(){
  if(current().seen.length<2){id('aviso').textContent='Lee ambas explicaciones antes de votar.';read(current().seen.includes('A')?'B':'A');return;}
  id('aviso').textContent='';show('voto');
  id('roundvote').textContent='Pareja '+(state.round+1)+' de 2';
  id('eleccion').reset();
  id('razon').value=current().reasonDraft||'';
}
function closing(){
  show('cierre');
  const r=current();id('resumen').textContent='Pareja '+(state.round+1)+' · '+r.choice+' · '+r.reason;
  id('identidades').textContent='A: '+approach[r.pages[0]]+'. B: '+approach[r.pages[1]]+'.';
  id('repasoA').href='hoja-'+r.pages[0]+'.html';
  id('repasoB').href='hoja-'+r.pages[1]+'.html';
  id('reveal').open=false;
  id('otra').hidden=state.round===1;
  id('plazo').textContent='Primera respuesta guardada el '+new Date(state.transferAt).toLocaleString()+'. Si respondes fuera del intervalo, la exportación conservará el momento real.';
  id('ret').value=state.delayed||state.delayedDraft||'';
}
function resume(){
  if(current().choice){if(state.transferAt)closing();else{show('tarea');id('aplicar').value=state.transferDraft||'';}}
  else read(current().seen.at(-1)||'A');
}
id('diagnostico').onsubmit=e=>{e.preventDefault();const answer=id('previa').value.trim();if(!answer)return;state.diagnosis=answer;state.diagnosisAt??=now();save();resume();};
id('continuar').onclick=resume;
id('volver').onclick=()=>show('inicio');
id('tabA').onclick=()=>read('A');
id('tabB').onclick=()=>read('B');
id('irvoto').onclick=voting;
id('releer').onclick=()=>read('A');
id('razon').oninput=()=>{current().reasonDraft=id('razon').value;save()};
id('eleccion').onsubmit=e=>{
  e.preventDefault();const reason=id('razon').value.trim();if(!reason)return;
  const r=current();r.choice=new FormData(e.target).get('choice');r.reason=reason;r.chosenAt=now();save();resume();
};
id('aplicar').oninput=()=>{state.transferDraft=id('aplicar').value;save()};
id('transfer').onsubmit=e=>{e.preventDefault();const t=id('aplicar').value.trim();if(!t)return;state.transfer=t;state.transferAt=now();save();closing()};
id('otra').onclick=()=>{state.round=1;save();resume()};
id('ret').oninput=()=>{state.delayedDraft=id('ret').value;save()};
id('reveal').ontoggle=()=>{if(id('reveal').open){current().revealedAt??=now();save();}};
id('diferida').onsubmit=e=>{e.preventDefault();const t=id('ret').value.trim();if(!t)return;state.delayed=t;state.delayedAt=now();save();id('aviso').textContent='Respuesta guardada. Descarga una copia actualizada.';};
function downloadAnswers(){
  const data=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});
  const link=document.createElement('a');link.href=URL.createObjectURL(data);link.download='mi-revision-e1.json';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
id('descarga').onclick=downloadAnswers;
id('soloVoto').onclick=downloadAnswers;
if(state.diagnosis)resume();else show('inicio');
