'use strict';
const byId=id=>document.getElementById(id);
const shapes={home:'<path d="M3 11 12 3l9 8v10H3z M9 21v-7h6v7"/>',camera:'<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',power:'<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>',thermo:'<path d="M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0Z M12 9v8"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>',battery:'<rect x="2" y="6" width="18" height="12" rx="2"/><path d="M22 10v4M6 10v4m4-4v4m4-4v4"/>',shield:'<path d="m12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6z m-3 9 2 2 4-4"/>',robot:'<circle cx="12" cy="12" r="9"/><path d="M8 7h8m-8 10h8M12 10v4"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',grid:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M12 12v9"/>',sliders:'<path d="M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-5 0v6"/>',more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',wifi:'<path d="M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0m-11 4a6 6 0 0 1 8 0m-4 4h.01"/>',chart:'<path d="M4 20V4m0 16h17M8 16v-4m4 4V8m4 8V5"/>',activity:'<path d="M3 12h4l3-7 4 14 3-7h4"/>',flame:'<path d="M12 3c2 5 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 3 2 4 3 4 2-3 1-6 0-10Z"/>'};
const ico=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+(shapes[k]||shapes.home)+'</svg>';
const items=window.CDM_ITEMS||[];
const elements=new Map();const values=new Map();
function makeMetrics(target,keys){
 const box=byId(target);for(const d of items.filter(x=>keys.includes(x[0]))){
 const card=document.createElement('article');card.className='metric';card.innerHTML='<div class="label">'+ico(d[2])+'<span>'+d[1]+'</span></div><strong class="value">—</strong><small class="detail">In attesa</small>';
 box.append(card);if(!elements.has(d[0]))elements.set(d[0],[]);elements.get(d[0]).push(card);
 }}
makeMetrics('metrics',['salone','notte','pv','battery','grid','alarm','robot','flame']);
makeMetrics('energyMetrics',['pv','battery','grid','load','self']);
function linkList(id,links){
 for(const [name,desc,path,icon,wide] of links){
 const a=document.createElement('a');a.className='tile'+(wide?' wide':'');a.href=path;a.target='_blank';a.rel='noopener';
 const label=document.createElement('div'),b=document.createElement('strong'),sm=document.createElement('small');b.textContent=name;sm.textContent=desc;label.append(b,document.createElement('br'),sm);a.innerHTML=ico(icon);a.append(label);byId(id).append(a);
 }}






for(const [id,links] of Object.entries(window.CDM_LINKS||{}))linkList(id,links);
const tabs=[['home','Casa','home'],['cameras','Camere','camera'],['energy','Energia','power'],['controls','Controlli','sliders'],['more','Altro','more']];
for(const [id,title,icon] of tabs){const b=document.createElement('button');b.innerHTML=ico(icon)+'<span>'+title+'</span>';b.type='button';b.dataset.tab=id;b.addEventListener('click',()=>show(id));byId('nav').append(b);}
function show(id){for(const [k] of tabs){byId(k).hidden=k!==id;const b=byId('nav').querySelector('[data-tab="'+k+'"]');if(k===id)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}window.scrollTo(0,0);}
show('home');
const client=location.origin+'/';
const redirect=location.origin+'/local/cdm-mobile/index.html';
const secure=location.protocol==='https:'&&!!globalThis.crypto?.subtle;
const authKey='cdm_mobile_session_320',pendingKey='cdm_mobile_pkce_320';
let session=null,refreshing=null,polling=false,timer=null,generation=0;
function getStored(key){try{if(key===authKey){const current=sessionStorage.getItem(key);if(current)return JSON.parse(current);const saved=JSON.parse(localStorage.getItem(key)||'null');return saved?.refresh?{access:null,refresh:saved.refresh,expires:0}:null;}return JSON.parse(sessionStorage.getItem(key)||'null');}catch{return null;}}
function putStored(key,v){let ok=false;try{sessionStorage.setItem(key,JSON.stringify(v));ok=true;}catch{}if(key===authKey&&v.refresh){try{localStorage.setItem(key,JSON.stringify({refresh:v.refresh}));ok=true;}catch{}}return ok;}
function removeStored(key){try{sessionStorage.removeItem(key);}catch{}if(key===authKey)try{localStorage.removeItem(key);}catch{}}
function status(s){byId('status').textContent=s;}
function ui(){byId('statusBox').classList.toggle('connected',!!session);byId('login').hidden=!!session;byId('logout').hidden=!session;byId('refresh').disabled=!session;}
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
function clearValues(){values.clear();for(const d of items)render(d,null);renderHero();}
function b64(a){return btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function random(){return b64(crypto.getRandomValues(new Uint8Array(32)));}
async function login(){
 if(!secure){status('Per i dati in tempo reale apri la versione HTTPS tramite Nabu Casa. Questo indirizzo HTTP resta utilizzabile per i collegamenti.');return;}
 try{const state=random(),verifier=random(),challenge=b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));if(!putStored(pendingKey,{state,verifier,created:Date.now()}))throw Error('session');const q=new URLSearchParams({client_id:client,redirect_uri:redirect,response_type:'code',state,code_challenge:challenge,code_challenge_method:'S256'});location.assign('/auth/authorize?'+q.toString());}catch{status('Impossibile iniziare il collegamento. Riapri in Safari e riprova.');}
}
async function tokenRequest(params){const r=await fetch('/auth/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(params),cache:'no-store',credentials:'omit',redirect:'error'});if(!r.ok){let e={};try{e=await r.json();}catch{}if(e.error==='invalid_grant'||e.error==='invalid_client'||r.status===401)throw Error('auth');throw Error('network');}return r.json();}
function saveToken(t,old){if(!t.access_token||!Number(t.expires_in))throw Error('token');session={access:t.access_token,refresh:t.refresh_token||old?.refresh||null,expires:Date.now()+Number(t.expires_in)*1000};putStored(authKey,session);ui();}
async function ensureToken(){if(!session)throw Error('auth');if(session.access&&session.expires>Date.now()+60000)return session.access;if(refreshing)return refreshing;if(!session.refresh)throw Error('auth');const old=session,gen=generation;refreshing=(async()=>{const t=await tokenRequest({grant_type:'refresh_token',client_id:client,refresh_token:old.refresh});if(gen!==generation)throw Error('ended');saveToken(t,old);return session.access;})().finally(()=>refreshing=null);return refreshing;}
async function logout(){const old=session;generation++;session=null;removeStored(authKey);removeStored(pendingKey);clearInterval(timer);timer=null;clearValues();ui();status('Sessione locale chiusa.');if(old?.refresh)try{const r=await fetch('/auth/revoke',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({token:old.refresh}),cache:'no-store',credentials:'omit',redirect:'error'});if(!r.ok)throw Error();}catch{status('Sessione locale chiusa; revoca sul server non verificata.');}}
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
 for(const d of items)render(d,values.get(d[0]));renderHero();
 status(count?'Collegato · '+count+'/'+items.length+' valori · '+new Date().toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit',second:'2-digit'}):'Nessun dato disponibile · verifica accesso e connessione');
 }catch(e){if(gen!==generation)return;clearValues();if(e.message==='auth'||e.message==='token'){session=null;removeStored(authKey);ui();status('Sessione scaduta. Collega nuovamente Home Assistant.');}else status('Connessione non disponibile. Riprova.');}
 finally{polling=false;ui();}
}
function start(){clearInterval(timer);timer=setInterval(update,20000);update();}
byId('login').onclick=login;byId('logout').onclick=logout;byId('refresh').onclick=update;document.addEventListener('visibilitychange',()=>{if(!document.hidden)update();});
const heroWeatherLabels={sunny:'Soleggiato',clear_night:'Sereno',partlycloudy:'Parzialmente nuvoloso',cloudy:'Nuvoloso',rainy:'Pioggia',pouring:'Pioggia intensa',fog:'Nebbia',snowy:'Neve',windy:'Vento',lightning:'Temporale','lightning-rainy':'Temporale',hail:'Grandine',exceptional:'Condizioni eccezionali'};
function renderHero(){const w=values.get('weather'),s=values.get('sunstate'),hero=byId('hero');if(!hero)return;const night=s?.state==='below_horizon';const day=s?.state==='above_horizon';const pic=night?window.CDM_HOUSE?.night:window.CDM_HOUSE?.day;if(pic&&hero.dataset.photo!==pic){hero.dataset.photo=pic;byId('housePhoto').src=pic;}hero.dataset.night=String(night);let t=w?.attributes?.temperature;byId('heroWeather').textContent=w&&heroWeatherLabels[w.state]?heroWeatherLabels[w.state]+(typeof t==='number'?' · '+fmt(t,1)+' °C':''):'Meteo non disponibile';byId('heroSun').textContent=night?'Notte':day?'Giorno':'Casa';for(const [id,k] of [['heroDay','salone'],['heroNight','notte']]){let x=values.get(k)?.state;byId(id).textContent=x!=null&&x!==''&&Number.isFinite(Number(x))?fmt(Number(x),1)+' °C':'—';}}
function clock(){byId('heroClock').textContent=new Date().toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'});byId('heroDate').textContent=new Date().toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'});}
clock();setInterval(clock,30000);

(async()=>{
 clearValues();
 if(!secure){session=null;ui();status('Modalità locale HTTP · collegamenti disponibili. Per i dati in tempo reale usa Nabu Casa in HTTPS.');byId('login').textContent='Come attivare i dati live';return;}
 const q=new URLSearchParams(location.search);
 if(q.has('code')||q.has('error')){
 const pending=getStored(pendingKey);removeStored(pendingKey);history.replaceState(null,'',redirect);
 if(!q.has('code')||!pending||q.get('state')!==pending.state||Date.now()-pending.created>600000){status('Accesso non confermato o scaduto. Riprova.');ui();return;}
 try{saveToken(await tokenRequest({grant_type:'authorization_code',code:q.get('code'),client_id:client,code_verifier:pending.verifier}));start();return;}catch{status('Accesso non riuscito. Riprova.');ui();return;}
 }
 const saved=getStored(authKey);if(saved&&(saved.refresh||saved.access&&saved.expires)){session=saved;putStored(authKey,saved);ui();start();}else{ui();status('Accedi una volta con Home Assistant per visualizzare i dati reali.');}
})();
