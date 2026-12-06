import { cp, mkdir, readdir, readFile, writeFile, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
await rm('dist',{recursive:true,force:true}); await mkdir('dist');
await cp('build','dist',{recursive:true}); await cp('public','dist',{recursive:true}); await cp('index.html','dist/index.html');
const files = (await readdir('dist',{recursive:true,withFileTypes:true})).filter(x=>x.isFile()).map(x=>`${x.parentPath.replace(/^dist\/?/,'')}/${x.name}`.replace(/^\//,'')).sort();
const hash=createHash('sha256'); for (const file of files) hash.update(file).update(await readFile(`dist/${file}`));
const version=hash.digest('hex').slice(0,16);
await writeFile('dist/sw.js',`const CACHE='pieceverse-${version}';\nconst ASSETS=${JSON.stringify(['./',...files.map(x=>'./'+x)])};\nself.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS))));\nself.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('pieceverse-')&&key!==CACHE)await caches.delete(key);await self.clients.claim()})()));\nself.addEventListener('fetch',event=>{const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;event.respondWith((async()=>{const cache=await caches.open(CACHE);const cached=await cache.match(event.request);if(cached)return cached;try{return await fetch(event.request)}catch(error){if(event.request.mode==='navigate'){const index=await cache.match('./index.html');if(index)return index;}throw error;}})());});\n`);
console.log(`Built ${files.length} assets; cache ${version}`);
