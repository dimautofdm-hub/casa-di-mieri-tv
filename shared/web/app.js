(function () {
"use strict";
var $=function(id){return document.getElementById(id);};
var token="", entities=[], onlyStars=false, busy=false, conversation=null;
var profile={version:1,homeName:"La mia casa",favorites:[],agent:""};
var key="cdm.portable.profile.v1";
function validate(p) {
  if(!p||Object.keys(p).sort().join(",")!=="agent,favorites,homeName,version"||p.version!==1||typeof p.homeName!=="string"||!p.homeName.trim()||p.homeName.length>80||!Array.isArray(p.favorites)||p.favorites.length>500||typeof p.agent!=="string"||p.agent.length>255||!/^(conversation\.[a-z0-9_]+)?$/.test(p.agent))throw Error("Profilo non valido");
  if(p.favorites.some(function(x){return typeof x!=="string"||x.length>255||!/^[a-z0-9_]+\.[a-z0-9_]+$/.test(x);})||new Set(p.favorites).size!==p.favorites.length)throw Error("Preferiti non validi");
  return {version:1,homeName:p.homeName.trim(),favorites:p.favorites.slice(),agent:p.agent};
}
try{var stored=localStorage.getItem(key);if(stored)profile=validate(JSON.parse(stored));}catch(e){}
function store(){try{localStorage.setItem(key,JSON.stringify(profile));}catch(e){status("Profilo conservato solo in questa sessione.");} $("title").textContent=profile.homeName;$("name").value=profile.homeName;}
function status(msg){$("status").textContent=msg;}
function api(path,body){
 if(location.protocol!=="https:"||!token)return Promise.reject(Error("Connessione HTTPS e token richiesti."));
 var opt={method:body?"POST":"GET",headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json","Accept":"application/json"},redirect:"error",cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"};
 if(body)opt.body=JSON.stringify(body);
 return fetch(location.origin+path,opt).then(function(r){if(!r.ok)throw Error(r.status===401||r.status===403?"Accesso negato.":"Richiesta non riuscita.");return r.json();});
}
function domain(e){return e.entity_id.split(".")[0];}
function name(e){return e.attributes&&e.attributes.friendly_name||e.entity_id;}
function button(text,fn){var b=document.createElement("button");b.type="button";b.textContent=text;b.addEventListener("click",fn);return b;}
function option(select,val,label){var o=document.createElement("option");o.value=val;o.textContent=label;select.appendChild(o);}
function render(){
 var query=$("search").value.toLowerCase(),filter=$("domain").value, container=$("cards");container.textContent="";
 entities.filter(function(e){return (!onlyStars||profile.favorites.indexOf(e.entity_id)>=0)&&(!filter||domain(e)===filter)&&(!query||name(e).toLowerCase().indexOf(query)>=0||e.entity_id.indexOf(query)>=0);}).sort(function(a,b){return name(a).localeCompare(name(b));}).forEach(function(e){
 var c=document.createElement("article"),h=document.createElement("h3"),v=document.createElement("p");c.className="card";h.textContent=name(e);v.textContent=e.state+(e.attributes.unit_of_measurement?" "+e.attributes.unit_of_measurement:"");c.appendChild(h);c.appendChild(v);
 c.appendChild(button(profile.favorites.indexOf(e.entity_id)>=0?"Rimuovi preferito":"Preferito",function(){var i=profile.favorites.indexOf(e.entity_id);if(i>=0)profile.favorites.splice(i,1);else if(profile.favorites.length<500)profile.favorites.push(e.entity_id);else return status("Limite preferiti raggiunto.");store();render();}));
 if(["light","switch"].indexOf(domain(e))>=0&&["on","off"].indexOf(e.state)>=0){c.appendChild(button(e.state==="on"?"Spegni":"Accendi",function(){if(busy||!confirm((e.state==="on"?"Spegnere ":"Accendere ")+name(e)+"?"))return;busy=true;api("/api/services/"+domain(e)+"/"+(e.state==="on"?"turn_off":"turn_on"),{entity_id:e.entity_id}).then(function(){return refresh();}).catch(function(err){status(err.message);}).then(function(){busy=false;});}));}container.appendChild(c);
 });
}
function refresh(){
 return api("/api/states").then(function(rows){
 if(!Array.isArray(rows))throw Error("Risposta Home Assistant non valida.");
 entities=rows.filter(function(e){return e&&typeof e.entity_id==="string"&&typeof e.state==="string"&&e.attributes;});
 var sel=$("domain"),prev=sel.value;sel.textContent="";option(sel,"","Tutte");Array.from(new Set(entities.map(domain))).sort().forEach(function(d){option(sel,d,d);});if(Array.from(sel.options).some(function(o){return o.value===prev;}))sel.value=prev;
 var agents=$("agent");agents.textContent="";option(agents,"","Predefinito");entities.filter(function(e){return domain(e)==="conversation";}).forEach(function(e){option(agents,e.entity_id,name(e));});
 if(Array.from(agents.options).some(function(o){return o.value===profile.agent;}))agents.value=profile.agent;else agents.value="";
 render();status("Collegato · "+entities.length+" entità.");
 });
}
$("login").addEventListener("submit",function(e){e.preventDefault();if(busy)return;token=$("token").value.trim();$("token").value="";busy=true;refresh().then(function(){$("connect").hidden=true;$("dashboard").hidden=false;$("refresh").hidden=false;}).catch(function(err){token="";status(err.message);}).then(function(){busy=false;});});
$("refresh").addEventListener("click",function(){if(!busy){busy=true;refresh().catch(function(e){status(e.message);}).then(function(){busy=false;});}});
$("logout").addEventListener("click",function(){if(busy)return;token="";entities=[];conversation=null;$("answer").textContent="";$("cards").textContent="";$("dashboard").hidden=true;$("refresh").hidden=true;$("connect").hidden=false;status("Disconnesso.");});
$("search").addEventListener("input",render);$("domain").addEventListener("change",render);
$("all").addEventListener("click",function(){onlyStars=false;render();});$("starred").addEventListener("click",function(){onlyStars=true;render();});
$("agent").addEventListener("change",function(){profile.agent=$("agent").value;conversation=null;store();});
$("ask").addEventListener("submit",function(e){e.preventDefault();if(busy)return;var q=$("question").value.trim();if(!q)return;var body={text:q};if($("agent").value)body.agent_id=$("agent").value;if(conversation)body.conversation_id=conversation;busy=true;api("/api/conversation/process",body).then(function(r){conversation=r.conversation_id||null;var speech=r.response&&r.response.speech&&r.response.speech.plain;$("answer").textContent=speech&&speech.speech||"Nessuna risposta testuale.";$("question").value="";}).catch(function(err){status(err.message);}).then(function(){busy=false;});});
$("saveName").addEventListener("click",function(){var v=$("name").value.trim();if(v&&v.length<=80){profile.homeName=v;store();}});
$("export").addEventListener("click",function(){$("profile").value=JSON.stringify(profile,null,2);});
$("import").addEventListener("click",function(){try{if($("profile").value.length>150000)throw Error("Profilo troppo grande.");var p=validate(JSON.parse($("profile").value));if(!confirm("Importare il profilo per questa casa?"))return;profile=p;conversation=null;store();if(Array.from($("agent").options).some(function(o){return o.value===profile.agent;}))$("agent").value=profile.agent;else $("agent").value="";render();status("Profilo importato.");}catch(e){status("Profilo non valido.");}});
store();
}());
