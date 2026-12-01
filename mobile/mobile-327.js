'use strict';
const byId=id=>document.getElementById(id);
const shapes={home:'<path d="M3 11 12 3l9 8v10H3z M9 21v-7h6v7"/>',camera:'<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',power:'<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>',thermo:'<path d="M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0Z M12 9v8"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>',battery:'<rect x="2" y="6" width="18" height="12" rx="2"/><path d="M22 10v4M6 10v4m4-4v4m4-4v4"/>',shield:'<path d="m12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6z m-3 9 2 2 4-4"/>',robot:'<circle cx="12" cy="12" r="9"/><path d="M8 7h8m-8 10h8M12 10v4"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',grid:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M12 12v9"/>',sliders:'<path d="M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-5 0v6"/>',more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',wifi:'<path d="M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0m-11 4a6 6 0 0 1 8 0m-4 4h.01"/>',chart:'<path d="M4 20V4m0 16h17M8 16v-4m4 4V8m4 8V5"/>',activity:'<path d="M3 12h4l3-7 4 14 3-7h4"/>',flame:'<path d="M12 3c2 5 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 3 2 4 3 4 2-3 1-6 0-10Z"/>'};
shapes.wind='<path d="M3 8h13a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M5 16h6a3 3 0 1 1-3 3"/>';shapes.snow='<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4M20 14l-4 1 1 4M4 14l4 1-1 4M20 10l-4-1 1-4"/>';
const ico=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+(shapes[k]||shapes.home)+'</svg>';
const items=window.CDM_ITEMS||[];
const elements=new Map();const values=new Map();
function makeMetrics(target,keys){
 const box=byId(target);for(const d of items.filter(x=>keys.includes(x[0]))){
 const card=document.createElement('article');card.className='metric';card.innerHTML='<div class="label">'+ico(d[2])+'<span>'+d[1]+'</span></div><strong class="value">—</strong><small class="detail">In attesa</small>';
 box.append(card);if(!elements.has(d[0]))elements.set(d[0],[]);elements.get(d[0]).push(card);
 }}
makeMetrics('metrics',['pv','battery','grid','alarm','robot','flame']);
makeMetrics('energyMetrics',['pv','battery','grid','load','self']);
const tabs=[['home','Casa','home'],['cameras','Camere','camera'],['energy','Energia','power'],['controls','Controlli','sliders'],['more','Altro','more']];
for(const [id,title,icon] of tabs){const b=document.createElement('button');b.innerHTML=ico(icon)+'<span>'+title+'</span>';b.type='button';b.dataset.tab=id;b.addEventListener('click',()=>show(id));byId('nav').append(b);}
function show(id){for(const [k] of tabs){byId(k).hidden=k!==id;const b=byId('nav').querySelector('[data-tab="'+k+'"]');if(k===id)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}window.scrollTo(0,0);if(id!=='cameras')stopCamera();if(id==='more'&&session)loadCalendar();if(id==='controls')renderControls();}

const client=location.origin+'/';
const redirect=location.origin+'/local/cdm-mobile/index-alpha9.html';
const secure=location.protocol==='https:'&&!!globalThis.crypto?.subtle;
const authKey='cdm_mobile_session_320',pendingKey='cdm_mobile_pkce_320';
let session=null,refreshing=null,polling=false,timer=null,generation=0;
function getStored(key){for(const store of [()=>localStorage,()=>sessionStorage])try{const v=JSON.parse(store().getItem(key)||'null');if(v)return v;}catch{}return null;}
function putStored(key,v){let ok=false;for(const store of [()=>localStorage,()=>sessionStorage])try{store().setItem(key,JSON.stringify(v));ok=true;}catch{}return ok;}
function removeStored(key){for(const store of [()=>localStorage,()=>sessionStorage])try{store().removeItem(key);}catch{}}
function dbAccess(mode,value){return new Promise(resolve=>{let done=false;const finish=v=>{if(!done){done=true;clearTimeout(timeout);resolve(v);}};const timeout=setTimeout(()=>finish(null),2500);try{const r=indexedDB.open('cdm-mobile-auth',1);r.onupgradeneeded=()=>{r.result.createObjectStore('session');};r.onerror=()=>finish(null);r.onsuccess=()=>{const db=r.result;try{const tx=db.transaction('session',mode==='read'?'readonly':'readwrite');const store=tx.objectStore('session');const req=mode==='read'?store.get(authKey):mode==='delete'?store.delete(authKey):store.put(value,authKey);tx.oncomplete=()=>{db.close();finish(mode==='read'?req.result:true);};tx.onerror=tx.onabort=()=>{db.close();finish(null);};}catch{db.close();finish(null);}};}catch{finish(null);}});}
let authStorageInfo='Non verificata',authBootInfo='Avvio';
function authDiagnostics(){const e=byId('authDiagnostics');if(e)e.textContent='Modalità: '+((navigator.standalone||matchMedia('(display-mode: standalone)').matches)?'app installata':'browser')+' · Memoria: '+authStorageInfo+' · '+authBootInfo;}
async function requestPersistence(){try{if(navigator.storage?.persisted&&await navigator.storage.persisted())return true;if(navigator.storage?.persist)return await navigator.storage.persist();}catch{}return false;}
async function persistSession(){if(!session?.refresh){authStorageInfo='token di rinnovo assente';authDiagnostics();return;}const saved={refresh:session.refresh,expires:0};putStored(authKey,saved);let local=false;try{local=JSON.parse(localStorage.getItem(authKey)||'null')?.refresh===saved.refresh;}catch{}const db=await dbAccess('write',saved);authStorageInfo=[local?'locale':null,db?'IndexedDB':null].filter(Boolean).join(' + ')||'non persistente';authDiagnostics();}
async function restoreSession(){const candidates=[];for(const [name,get] of [['locale',()=>localStorage],['temporanea',()=>sessionStorage]])try{const a=JSON.parse(get().getItem(authKey)||'null');if(a?.refresh||a?.access)candidates.push({data:a,source:name});}catch{}const a=await dbAccess('read');if(a?.refresh||a?.access)candidates.push({data:a,source:'IndexedDB'});authStorageInfo=candidates.map(x=>x.source).join(' + ')||'nessuna sessione salvata';authDiagnostics();return candidates;}
async function resumeSaved(candidates){const tried=new Set();for(const {data,source} of candidates){const key=data.refresh||data.access;if(tried.has(key))continue;tried.add(key);session=data;try{await ensureToken();authBootInfo='Sessione recuperata ('+source+')';authDiagnostics();ui();start();return true;}catch(e){if(e.message!=='auth'&&e.message!=='token'){authBootInfo='Rete non disponibile; sessione conservata';authDiagnostics();ui();status('Riconnessione automatica in corso…');start();return true;}}}session=null;ui();if(candidates.length){removeStored(authKey);await dbAccess('delete');authBootInfo='Sessione rifiutata dal server';}else authBootInfo='Nessuna sessione recuperabile';authDiagnostics();return false;}
function status(s){if(window.cdmBootReady&&(/^(Collegato|Collega Home Assistant|Per i dati|Sessione scaduta|Nessun dato|Connessione non disponibile|Riconnessione automatica|Accesso non riuscito)/.test(s)))window.cdmBootReady();byId('status').textContent=s;byId('connectionText').textContent=s;byId('connectionDot').classList.toggle('online',s.startsWith('Collegato'));}
function ui(){byId('statusBox').hidden=!!session;byId('login').hidden=!!session;byId('logout').hidden=!session;byId('refresh').disabled=!session;}
function fmt(n,d=0){return Number(n).toLocaleString('it-IT',{maximumFractionDigits:d});}
const alarmLabels={disarmed:'Disinserito',armed_home:'Inserito casa',armed_away:'Inserito',armed_night:'Notte',armed_vacation:'Vacanza',armed_custom_bypass:'Inserito parziale',arming:'Inserimento',pending:'In attesa',triggered:'Allarme!'};
const robotLabels={docked:'In base',cleaning:'Pulizia',returning:'Rientro',idle:'Fermo',paused:'Pausa',error:'Errore'};
function render(d,s){
 let v='—',detail='Non disponibile',word=false,cls='';
 if(s&&s.state!=='unknown'&&s.state!=='unavailable'){
 const x=s.state,n=Number(x);const kind=d[4];
 if(kind==='alarm'){v=alarmLabels[x]||x;word=true;detail='Verisure';cls=x==='triggered'?'warn':x.startsWith('armed')?'good':'';}
 else if(kind==='robot'){v=robotLabels[x]||x;word=true;detail='Zona notte';}
 else if(kind==='flame'){v=x==='on'?'Accesa':'Spenta';word=true;detail='Fiamma';cls=x==='on'?'warn':'';}
 else if(Number.isFinite(n)){
 if(kind==='temp'){v=fmt(n,1)+' °C';detail=d[0]==='notte'?'Sensore zona notte':'Sensore zona giorno';if(d[0]==='salone'&&values.get('flame')?.state==='on'){detail+=' · caldaia accesa';cls='warn';}}
 if(kind==='kw'){v=fmt(n,2)+' kW';detail='Produzione istantanea';}
 if(kind==='pct'){v=fmt(n,1)+'%';detail=d[0]==='battery'?'Carica residua':'Oggi';}
 if(kind==='grid'){v=fmt(Math.abs(n))+' W';detail=n<0?'Prelievo':n>0?'Immissione':'Nessuno scambio';}
 if(kind==='w'){v=fmt(n)+' W';detail='Assorbimento istantaneo';}
 }}
 for(const e of elements.get(d[0])||[]){const el=e.querySelector('.value');el.textContent=v;el.className='value'+(word?' word':'')+(cls?' '+cls:'');e.querySelector('.detail').textContent=detail;}
}
function thermalStatus(get,month){
 const valid=x=>!!x&&!['unknown','unavailable',''].includes(x.state);
 const binary=k=>{const x=get(k);return valid(x)&&['on','off'].includes(x.state)?x.state==='on':null;};
 const watts=k=>{const x=get(k);return valid(x)&&x.state!=null&&Number.isFinite(Number(x.state))?Number(x.state):null;};
 const flame=binary('flame'),requests=['request1','request2','request3'].map(binary);
 const demand=requests.includes(true)?true:requests.every(x=>x===false)?false:null;
 const preset=get('boilerMode')?.attributes?.preset_mode;
 const boiler=flame===false||demand===false?false:flame===true&&demand===true?true:null;
 const ac=['acA','acB'].map(k=>{
  const x=get(k);if(!valid(x))return {heat:null,cool:null,mode:null};
  const mode=x.state,act=x.attributes?.hvac_action;
  if(['off','fan_only','dry'].includes(mode))return {heat:false,cool:false,mode};
  if(act==='heating'||act==='cooling')return {heat:act==='heating',cool:act==='cooling',mode};
  if(['idle','off','fan','drying'].includes(act))return {heat:false,cool:false,mode};
  const heat=watts(k+'Heat'),cool=watts(k+'Cool');
  return {heat:mode==='cool'?false:heat===null?null:heat>0,cool:mode==='heat'?false:cool===null?null:cool>0,mode};
 });
 const any=xs=>xs.includes(true)?true:xs.every(x=>x===false)?false:null;
 const warm=any(ac.map(x=>x.heat)),cold=any(ac.map(x=>x.cool));
 const heating=any([boiler,warm]),active=any([heating,cold]);
 const coolingPreferred=ac.some(x=>x.mode==='cool')&&!ac.some(x=>x.mode==='heat')||(!ac.some(x=>['heat','cool'].includes(x.mode))&&(preset==='Summer'||(month>=6&&month<=9)));
 const mode=heating===true&&cold===true?'mixed':heating===true?'heat':cold===true?'cool':coolingPreferred?'cool':'heat';
 const sources=[];if(boiler===true)sources.push('Caldaia');if(warm===true||cold===true)sources.push('Climatizzatore');
 const ready=ac.some(x=>['heat','cool','auto','heat_cool'].includes(x.mode))||demand===true;
 return {flame,boiler,warm,cold,mode,title:mode==='mixed'?'Clima casa':mode==='cool'?'Raffreddamento':'Riscaldamento',value:active===true?'Acceso':active===false?'Spento':'Non disponibile',detail:active===true?sources.join(' + ')+(mode==='mixed'?' · caldo e freddo':''):active===false?(ready?'In attesa · nessuna sorgente attiva':'Nessuna sorgente attiva'):'Stato da verificare'};
}
function renderThermal(){const t=thermalStatus(k=>values.get(k),Number(new Intl.DateTimeFormat('it-IT',{month:'numeric',timeZone:'Europe/Rome'}).format(new Date())));for(const card of elements.get('flame')||[]){card.querySelector('.label span').textContent=t.title;card.querySelector('.label svg').outerHTML=ico(t.mode==='cool'?'snow':t.warm===true&&t.boiler!==true?'wind':'flame');card.querySelector('.value').textContent=t.value;card.querySelector('.value').className='value word';card.querySelector('.detail').textContent=t.detail;card.dataset.thermal=t.value==='Acceso'?t.mode:'idle';}const indicators=byId('heroThermal');indicators.replaceChildren();for(const [active,icon,label,cls] of [[t.flame===true,'flame',t.boiler===true?'Caldaia · riscaldamento':'Fiamma caldaia · riscaldamento non confermato','heat'],[t.warm===true,'wind','Climatizzatore · aria calda','heat'],[t.cold===true,'snow','Climatizzatore · aria fredda','cool']]){if(!active)continue;const el=document.createElement('span');el.className='thermalIcon '+cls;el.setAttribute('role','img');el.setAttribute('aria-label',label);el.title=label;el.innerHTML=ico(icon);indicators.append(el);}indicators.hidden=!indicators.childElementCount;}
function clearValues(){values.clear();for(const d of items)render(d,null);renderHero();renderThermal();renderControls();renderEnergy();}
function b64(a){return btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function random(){return b64(crypto.getRandomValues(new Uint8Array(32)));}
async function login(){
 if(!secure){status('Per i dati in tempo reale apri la versione HTTPS tramite Nabu Casa. Questo indirizzo HTTP resta utilizzabile per i collegamenti.');return;}
 try{void requestPersistence();const state=random(),verifier=random(),challenge=b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));if(!putStored(pendingKey,{state,verifier,created:Date.now()}))throw Error('session');const q=new URLSearchParams({client_id:client,redirect_uri:redirect,response_type:'code',state,code_challenge:challenge,code_challenge_method:'S256'});location.assign('/auth/authorize?'+q.toString());}catch{status('Impossibile iniziare il collegamento. Riapri in Safari e riprova.');}
}
async function tokenRequest(params){const r=await fetch('/auth/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(params),cache:'no-store',credentials:'omit',redirect:'error'});if(!r.ok){let e={};try{e=await r.json();}catch{}if(e.error==='invalid_grant'||e.error==='invalid_client'||r.status===401)throw Error('auth');throw Error('network');}return r.json();}
async function saveToken(t,old){if(!t.access_token||!Number(t.expires_in))throw Error('token');session={access:t.access_token,refresh:t.refresh_token||old?.refresh||null,expires:Date.now()+Number(t.expires_in)*1000};await persistSession();ui();}
async function ensureToken(){if(!session)throw Error('auth');if(session.access&&session.expires>Date.now()+60000)return session.access;if(refreshing)return refreshing;if(!session.refresh)throw Error('auth');const old=session,gen=generation;refreshing=(async()=>{const t=await tokenRequest({grant_type:'refresh_token',client_id:client,refresh_token:old.refresh});if(gen!==generation)throw Error('ended');await saveToken(t,old);return session.access;})().finally(()=>refreshing=null);return refreshing;}
async function logout(){const old=session;generation++;session=null;removeStored(authKey);removeStored(pendingKey);await dbAccess('delete');stopCamera();clearInterval(timer);timer=null;clearValues();ui();status('Sessione locale chiusa.');if(old?.refresh)try{const r=await fetch('/auth/revoke',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({token:old.refresh}),cache:'no-store',credentials:'omit',redirect:'error'});if(!r.ok)throw Error();}catch{status('Sessione locale chiusa; revoca sul server non verificata.');}}
async function read(id,token){const r=await fetch('/api/states/'+encodeURIComponent(id),{headers:{Authorization:'Bearer '+token},cache:'no-store',credentials:'omit',redirect:'error'});if(r.status===401)throw Error('expired');if(!r.ok)return null;return r.json();}
async function update(){
 if(!session||polling||document.hidden)return;polling=true;const gen=generation;byId('refresh').disabled=true;
 try{
 let token=await ensureToken();
 let settled=await Promise.allSettled(items.map(d=>read(d[3],token)));
 if(settled.some(x=>x.status==='rejected'&&x.reason?.message==='expired')){
 if(gen!==generation)return;session.expires=0;token=await ensureToken();settled=await Promise.allSettled(items.map(d=>read(d[3],token)));
 }
 if(gen!==generation)return;
 let count=0;items.forEach((d,i)=>{const a=settled[i];const x=a.status==='fulfilled'?a.value:null;values.set(d[0],x);if(x&&x.state!=='unknown'&&x.state!=='unavailable')count++;});
 for(const d of items)render(d,values.get(d[0]));renderHero();renderThermal();renderControls();renderEnergy();
 status(count?'Collegato · '+count+'/'+items.length+' valori · '+new Date().toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit',second:'2-digit'}):'Nessun dato disponibile · verifica accesso e connessione');
 }catch(e){if(gen!==generation)return;clearValues();if(e.message==='auth'||e.message==='token'){session=null;removeStored(authKey);await dbAccess('delete');stopCamera();ui();status('Sessione scaduta. Collega nuovamente Home Assistant.');}else status('Connessione non disponibile. Riprova.');}
 finally{polling=false;ui();}
}
function start(){clearInterval(timer);timer=setInterval(update,20000);update();}
byId('login').onclick=login;byId('logout').onclick=logout;byId('refresh').onclick=update;document.addEventListener('visibilitychange',()=>{if(!document.hidden)update();else stopCamera();});window.addEventListener('pageshow',()=>update());window.addEventListener('online',()=>update());
const heroWeatherLabels={sunny:'Soleggiato',clear_night:'Sereno',partlycloudy:'Parzialmente nuvoloso',cloudy:'Nuvoloso',rainy:'Pioggia',pouring:'Pioggia intensa',fog:'Nebbia',snowy:'Neve',windy:'Vento',lightning:'Temporale','lightning-rainy':'Temporale',hail:'Grandine',exceptional:'Condizioni eccezionali'};
function renderHero(){const w=values.get('weather'),s=values.get('sunstate'),hero=byId('hero');if(!hero)return;const night=s?.state==='below_horizon';const day=s?.state==='above_horizon';const pic=night?window.CDM_HOUSE?.night:window.CDM_HOUSE?.day;if(pic&&hero.dataset.photo!==pic){hero.dataset.photo=pic;byId('housePhoto').src=pic;}hero.dataset.night=String(night);let t=w?.attributes?.temperature;byId('heroWeather').textContent=w&&heroWeatherLabels[w.state]?heroWeatherLabels[w.state]+(typeof t==='number'?' · '+fmt(t,1)+' °C':''):'Meteo non disponibile';byId('heroSun').textContent=night?'Notte':day?'Giorno':'Casa';for(const [id,k] of [['heroDay','salone'],['heroNight','notte']]){let x=values.get(k)?.state;byId(id).textContent=x!=null&&x!==''&&Number.isFinite(Number(x))?fmt(Number(x),1)+' °C':'—';}}
function clock(){byId('heroClock').textContent=new Date().toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'});byId('heroDate').textContent=new Date().toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'});}
clock();setInterval(clock,30000);


let cameraGeneration=0, cameraSocket=null, cameraPeer=null, cameraBlob=null, cameraTimer=null;
const cameras=window.CDM_CAMERAS||[], devices=window.CDM_DEVICES||{};
function releaseCamera(){clearTimeout(cameraTimer);if(cameraSocket){cameraSocket.onclose=null;cameraSocket.onerror=null;cameraSocket.close();cameraSocket=null;}if(cameraPeer){cameraPeer.onconnectionstatechange=null;cameraPeer.close();cameraPeer=null;}const v=byId('cameraVideo');v.onerror=null;v.onplaying=null;v.pause();v.srcObject=null;v.removeAttribute('src');v.load();v.hidden=true;byId('cameraImage').hidden=true;if(cameraBlob){URL.revokeObjectURL(cameraBlob);cameraBlob=null;}}
function stopCamera(){cameraGeneration++;releaseCamera();byId('cameraStatus').textContent='Seleziona una telecamera.';}
async function api(path,options={}){const t=await ensureToken();return fetch(path,{...options,headers:{...(options.headers||{}),Authorization:'Bearer '+t},cache:'no-store',credentials:'omit',redirect:'error'});}
async function cameraStill(id,g){try{const r=await api('/api/camera_proxy/'+encodeURIComponent(id)+'?width=800');if(!r.ok)throw Error();const blob=await r.blob();if(g!==cameraGeneration)return;cameraBlob=URL.createObjectURL(blob);byId('cameraImage').src=cameraBlob;byId('cameraImage').hidden=false;byId('cameraStatus').textContent='Immagine fissa · diretta non disponibile';}catch{if(g===cameraGeneration)byId('cameraStatus').textContent='Telecamera non disponibile.';}}
function openSignal(token,g){return new Promise((resolve,reject)=>{const ws=new WebSocket((location.protocol==='https:'?'wss:':'ws:')+'//'+location.host+'/api/websocket');cameraSocket=ws;const timer=setTimeout(()=>{ws.close();reject(Error('timeout'));},8000);ws.onerror=()=>{clearTimeout(timer);reject(Error('socket'));};ws.onclose=()=>{clearTimeout(timer);reject(Error('closed'));};ws.onmessage=e=>{const m=JSON.parse(e.data);if(g!==cameraGeneration){clearTimeout(timer);ws.close();reject(Error('ended'));return;}if(m.type==='auth_required')ws.send(JSON.stringify({type:'auth',access_token:token}));if(m.type==='auth_invalid'){clearTimeout(timer);ws.close();reject(Error('auth'));}if(m.type==='auth_ok'){clearTimeout(timer);resolve(ws);}};});}
async function hlsFallback(id,g){if(g!==cameraGeneration)return;releaseCamera();byId('cameraStatus').textContent='WebRTC non disponibile · avvio HLS…';try{const token=await ensureToken();if(g!==cameraGeneration)return;const ws=await openSignal(token,g);const url=await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error()),12000);ws.onclose=ws.onerror=()=>{clearTimeout(timeout);reject(Error());};ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.type==='result'&&m.id===1){clearTimeout(timeout);m.success&&m.result?.url?resolve(m.result.url):reject(Error());}};ws.send(JSON.stringify({id:1,type:'camera/stream',entity_id:id,format:'hls'}));});if(g!==cameraGeneration)return;ws.onclose=null;ws.close();cameraSocket=null;const u=new URL(url,location.origin);if(u.origin!==location.origin)throw Error();const v=byId('cameraVideo');v.hidden=false;v.onerror=()=>{if(g===cameraGeneration){releaseCamera();cameraStill(id,g);}};v.onplaying=()=>{clearTimeout(cameraTimer);byId('cameraStatus').textContent='Diretta HLS';};cameraTimer=setTimeout(()=>{if(g===cameraGeneration){releaseCamera();cameraStill(id,g);}},20000);v.src=u.href;v.play().catch(()=>{byId('cameraStatus').textContent='HLS · premi Play';});}catch{if(g===cameraGeneration){releaseCamera();cameraStill(id,g);}}}
async function playCamera(name,id,sd=null,quality='',retry=false){stopCamera();const g=cameraGeneration;const suffix=quality?' · '+quality:'';byId('cameraTitle').textContent=name+suffix;byId('cameraStatus').textContent=(retry?'HD non disponibile · passaggio a SD · ':'')+'Avvio WebRTC'+suffix+'…';if(!session){byId('cameraStatus').textContent='Collega prima il tuo account.';return;}let fallbackStarted=false;const fallback=()=>{if(g!==cameraGeneration||fallbackStarted)return;fallbackStarted=true;if(sd){playCamera(name,sd,null,'SD',true);}else{hlsFallback(id,g);}};try{const t=await ensureToken();if(g!==cameraGeneration)return;const ws=await openSignal(t,g);if(g!==cameraGeneration||fallbackStarted){ws.close();return;}let sid=null,seq=3,remoteReady=false;const pendingLocal=[],pendingRemote=[];let chain=Promise.resolve();const send=m=>{if(ws.readyState===1)ws.send(JSON.stringify(m));};const sendCandidate=c=>send({id:seq++,type:'camera/webrtc/candidate',entity_id:id,session_id:sid,candidate:c});
ws.onerror=ws.onclose=fallback;cameraTimer=setTimeout(fallback,sd?9000:16000);
ws.onmessage=e=>{const m=JSON.parse(e.data);if(g!==cameraGeneration||fallbackStarted)return;chain=chain.then(async()=>{if(g!==cameraGeneration||fallbackStarted)return;if(m.type==='result'&&m.id===1){if(!m.success)throw Error('config');const cfg=m.result||{};const pc=new RTCPeerConnection(cfg.configuration||{});cameraPeer=pc;pc.addTransceiver('video',{direction:'recvonly'});pc.addTransceiver('audio',{direction:'recvonly'});if(cfg.dataChannel)pc.createDataChannel(cfg.dataChannel);pc.onicecandidate=x=>{if(!x.candidate)return;const c=x.candidate.toJSON();sid?sendCandidate(c):pendingLocal.push(c);};pc.ontrack=x=>{if(g!==cameraGeneration||fallbackStarted)return;const v=byId('cameraVideo');if(x.streams[0])v.srcObject=x.streams[0];else{if(!v.srcObject)v.srcObject=new MediaStream();v.srcObject.addTrack(x.track);}v.hidden=false;v.onplaying=()=>{if(g===cameraGeneration){clearTimeout(cameraTimer);byId('cameraStatus').textContent='Diretta WebRTC'+suffix;}};v.play().catch(()=>{byId('cameraStatus').textContent='WebRTC · premi Play';});};pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'||pc.connectionState==='closed')fallback();};const offer=await pc.createOffer();await pc.setLocalDescription(offer);if(g!==cameraGeneration||fallbackStarted)return;send({id:2,type:'camera/webrtc/offer',entity_id:id,offer:pc.localDescription.sdp});}
else if(m.type==='result'&&m.id===2&&!m.success)throw Error('offer');
else if(m.type==='event'&&m.id===2){const ev=m.event||{};if(ev.type==='session'){sid=ev.session_id;pendingLocal.splice(0).forEach(sendCandidate);}else if(ev.type==='answer'){await cameraPeer.setRemoteDescription({type:'answer',sdp:ev.answer});remoteReady=true;for(const c of pendingRemote.splice(0))await cameraPeer.addIceCandidate(c);}else if(ev.type==='candidate'){if(remoteReady)await cameraPeer.addIceCandidate(ev.candidate);else pendingRemote.push(ev.candidate);}else if(ev.type==='error')throw Error('webrtc');}}).catch(fallback);};send({id:1,type:'camera/webrtc/get_client_config',entity_id:id});}catch{fallback();}}
for(const [name,id,sd] of cameras){const b=document.createElement('button');b.textContent=name;b.onclick=()=>playCamera(name,id,sd||null,sd?'HD':'');byId('cameraLinks').append(b);}
byId('cameraStop').onclick=stopCamera;
function renderEnergy(){}
function renderControls(){const s=values.get('lights')?.state;byId('lightsState').textContent=s==='on'?'Accese':s==='off'?'Spente':'Non disponibile';byId('lightsOn').disabled=!session||s!=='off';byId('lightsOff').disabled=!session||s!=='on';const r=values.get('robot')?.state;byId('robotState').textContent=robotLabels[r]||'Non disponibile';byId('robotStart').disabled=!session||!['docked','idle','paused'].includes(r);byId('robotDock').disabled=!session||!['cleaning','paused','idle'].includes(r);byId('alarmState').textContent=alarmLabels[values.get('alarm')?.state]||'Non disponibile';}
async function command(domain,service,id,label){if(!session||!id||!confirm(label+'?'))return;byId('controlStatus').textContent='Invio comando…';try{const r=await api('/api/services/'+domain+'/'+service,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({entity_id:id})});if(!r.ok)throw Error();byId('controlStatus').textContent='Comando inviato. Verifica lo stato.';await update();}catch{byId('controlStatus').textContent='Comando non riuscito.';}}
byId('lightsOn').onclick=()=>command('switch','turn_on',devices.lights,'Accendere le luci esterne');byId('lightsOff').onclick=()=>command('switch','turn_off',devices.lights,'Spegnere le luci esterne');byId('robotStart').onclick=()=>command('vacuum','start',devices.robot,'Avviare il robot');byId('robotDock').onclick=()=>command('vacuum','return_to_base',devices.robot,'Riportare il robot alla base');
async function loadCalendar(){const box=byId('calendarEvents');box.textContent='Caricamento…';try{const start=new Date(),end=new Date(start.getTime()+7*86400000);const q=new URLSearchParams({start:start.toISOString(),end:end.toISOString()});const r=await api('/api/calendars/'+encodeURIComponent(devices.calendar)+'?'+q);if(!r.ok)throw Error();const events=await r.json();box.textContent='';if(!events.length)box.textContent='Nessun evento nei prossimi 7 giorni.';for(const e of events){const p=document.createElement('p');const b=document.createElement('strong');b.textContent=e.summary||'Evento';const date=e.start?.dateTime||e.start?.date;const d=document.createElement('small');d.textContent=date?new Date(date).toLocaleString('it-IT',{dateStyle:'short',...(e.start.dateTime?{timeStyle:'short'}:{})}):'';p.append(b,document.createElement('br'),d);box.append(p);}}catch{box.textContent='Calendario non disponibile.';}}
byId('calendarRefresh').onclick=loadCalendar;byId('openCalendar').onclick=()=>show('more');byId('openControls').onclick=()=>show('controls');
show('home');
let releaseChecking=false;async function checkRelease(){if(releaseChecking||document.hidden||new URLSearchParams(location.search).has('code')||new URLSearchParams(location.search).has('error'))return;releaseChecking=true;try{const r=await fetch('release.json?fresh='+Date.now(),{cache:'no-store',credentials:'omit',redirect:'error'});if(!r.ok)return;const v=await r.json();if(Number.isInteger(v.version)&&v.version>9&&/^index-alpha[0-9]+\.html$/.test(v.entry)){location.replace(v.entry+'?launch='+Date.now());}}catch{}finally{releaseChecking=false;}}window.addEventListener('pageshow',checkRelease);document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkRelease();});

(async()=>{
 clearValues();authDiagnostics();
 if(!secure){session=null;ui();status('Per i dati in tempo reale usa l’indirizzo HTTPS di Casa Di Mieri.');return;}
 const q=new URLSearchParams(location.search);
 const candidates=await restoreSession();
 if(q.has('code')||q.has('error')){
  const pending=getStored(pendingKey);removeStored(pendingKey);
  history.replaceState(null,'',redirect);
  if(q.has('code')&&pending&&q.get('state')===pending.state&&Date.now()-pending.created<=600000){
   try{await saveToken(await tokenRequest({grant_type:'authorization_code',code:q.get('code'),client_id:client,code_verifier:pending.verifier}));authBootInfo='Accesso completato';authDiagnostics();start();return;}catch{authBootInfo='Codice non utilizzabile';authDiagnostics();}
  }else{authBootInfo='Vecchio ritorno OAuth ignorato';authDiagnostics();}
 }
 if(await resumeSaved(candidates))return;
 ui();status('Collega Home Assistant dall’app installata per mantenere l’accesso.');
})();
