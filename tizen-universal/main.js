(function(){"use strict";
var field=document.getElementById("url"),status=document.getElementById("status"),key="cdm.universal.entry";
try{field.value=localStorage.getItem(key)||"";}catch(e){}
function validate(raw){try{var u=new URL(raw.trim());if(u.protocol!=="https:"||!u.hostname||u.username||u.password||u.search||u.hash)return null;return u.href;}catch(e){return null;}}
document.getElementById("connect").addEventListener("submit",function(e){e.preventDefault();var u=validate(field.value);if(!u){status.textContent="Usa un indirizzo HTTPS valido.";return;}try{localStorage.setItem(key,u);}catch(err){}location.assign(u);});
document.getElementById("clear").addEventListener("click",function(){try{localStorage.removeItem(key);}catch(e){}field.value="";status.textContent="Indirizzo rimosso. Per scollegare la sessione accedi al logout di Home Assistant.";field.focus();});
document.addEventListener("keydown",function(e){var ids=["url","open","clear"],i=ids.indexOf(document.activeElement.id);if(e.keyCode===38||e.keyCode===40||((e.keyCode===37||e.keyCode===39)&&i!==0)){e.preventDefault();document.getElementById(ids[(i+(e.keyCode===38||e.keyCode===37?2:1)+3)%3]).focus();}});
field.focus();
}());
