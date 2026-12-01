'use strict';
const defaults=[
  {id:'home',name:'Casa',path:'/local/casa-di-mieri-tv-v03/tv-230.html'},
  {id:'cameras',name:'Telecamere',path:''},
  {id:'energy',name:'Energia',path:''},
  {id:'controls',name:'Controlli',path:''},
  {id:'calendar',name:'Calendario',path:''},
  {id:'ha',name:'Home Assistant',path:'/'}
];
const key='cdm_mobile_routes_v1';
const byId=id=>document.getElementById(id);
function validPath(value){
  if(typeof value!=='string'||!value.startsWith('/')||value.startsWith('//')||value.includes('\\'))return false;
  try {const u=new URL(value,location.origin);return u.origin===location.origin&&!u.username&&!u.password&&!u.search&&!u.hash;}catch{return false;}
}
function load(){
  let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{};}catch{}
  return Object.fromEntries(defaults.map(d=>[d.id,saved[d.id]===''?'':validPath(saved[d.id])?saved[d.id]:d.path]));
}
let routes=load();
function render(){
  const tiles=byId('tiles');tiles.replaceChildren();
  for(const d of defaults){
    const a=document.createElement(routes[d.id]?'a':'div');a.className='tile';
    if(routes[d.id])a.href=routes[d.id];else a.setAttribute('aria-disabled','true');
    const strong=document.createElement('strong');strong.textContent=d.name;
    const small=document.createElement('small');small.textContent=routes[d.id]?'Apri':'Da configurare';
    a.append(strong,small);tiles.append(a);
  }
}
function settings(){
  const f=byId('fields');f.replaceChildren();
  for(const d of defaults){
    const label=document.createElement('label');label.textContent=d.name;
    const input=document.createElement('input');input.name=d.id;input.value=routes[d.id];input.placeholder='/percorso';input.autocapitalize='none';input.spellcheck=false;label.append(input);f.append(label);
  }
  byId('config').hidden=false;
}
byId('settings').addEventListener('click',settings);
byId('cancel').addEventListener('click',()=>byId('config').hidden=true);
byId('form').addEventListener('submit',e=>{
  e.preventDefault();const next={};
  for(const d of defaults){const input=e.target.elements.namedItem(d.id);const v=input.value.trim();if(v&&!validPath(v)){input.setCustomValidity('Usa un percorso relativo, senza query o frammenti');input.reportValidity();input.setCustomValidity('');return;}next[d.id]=v;}
  try{localStorage.setItem(key,JSON.stringify(next));}catch{byId('status').textContent='Salvataggio locale non disponibile';return;}
  routes=next;render();byId('config').hidden=true;byId('status').textContent='Collegamenti salvati sul dispositivo';
});
render();
if('serviceWorker'in navigator&&isSecureContext)navigator.serviceWorker.register('./sw.js').catch(()=>{byId('status').textContent='Anteprima mobile · modalità offline non disponibile';});
