'use strict';
const cacheName='cdm-mobile-shell-300a1';
const paths=['./index.html','./style.css','./app.js','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
const urls=paths.map(p=>new URL(p,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(urls))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('cdm-mobile-shell-')&&k!==cacheName).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=e.request.url;
  if(url===self.registration.scope){e.respondWith(fetch(e.request).catch(()=>caches.match(urls[0])));return;}
  if(!urls.includes(url))return;
  e.respondWith(fetch(e.request).catch(()=>caches.match(url)));
});