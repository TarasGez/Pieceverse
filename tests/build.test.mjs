import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import vm from 'node:vm';
import { SCENES, sceneImage } from '../build/game.js';

test('all 20 distinct mystery scenes, manifest and PWA icons are in production build', async()=>{
  const paths=SCENES.map((_,i)=>sceneImage(i));
  assert.deepEqual((await readdir('dist/scenes')).sort(),paths.map(p=>p.split('/').pop()).sort());
  assert.equal(paths.filter(p=>p.endsWith('.webp')).length,10);
  const scenes=new Set();
  for(const path of paths){
    const image=await readFile('dist/'+path);
    if(path.endsWith('.webp')){
      assert.equal(image.toString('ascii',0,4),'RIFF');
      assert.equal(image.toString('ascii',8,12),'WEBP');
      assert.deepEqual(image,await readFile('public/'+path));
    }else{
      const svg=image.toString('utf8');
      assert.match(svg,/^<svg .*width="960" height="720"/);
      assert.match(svg,/<\/svg>$/);assert.match(svg,/radialGradient/);
    }
    scenes.add(image.toString('base64'));
  }
  assert.equal(scenes.size,20);
  const manifest=JSON.parse(await readFile('dist/manifest.webmanifest','utf8'));assert.equal(manifest.display,'standalone');assert.equal(manifest.start_url,'./');
  for(const icon of manifest.icons){const data=await readFile(`dist/${icon.src}`);const [w,h]=icon.sizes.split('x').map(Number);assert.equal(data.readUInt32BE(16),w);assert.equal(data.readUInt32BE(20),h);}
});
test('service worker precaches all files, cleans stale versions and returns cached data offline',async()=>{
  const handlers={}, cacheData=new Map(), deleted=[], old='pieceverse-old';let cacheName='';let fetchCalls=0;let skipped=0;let failInstall=false;let claimed=0;
  const root='https://example.test/Pieceverse/';const norm=req=>new URL(typeof req==='string'?req:req.url,root).href;
  const cache={addAll:async requests=>{if(failInstall)throw new Error('incomplete cache');for(const request of requests){assert.equal(request.cache,'reload');const path='./'+norm(request).slice(root.length);await readFile(`dist/${path==='./'?'index.html':path}`);cacheData.set(norm(request),{cached:path});}},match:async req=>cacheData.get(norm(req))};
  const self={location:{origin:'https://example.test'},registration:{scope:root},skipWaiting:async()=>{skipped++;},clients:{claim:async()=>{claimed++;}},addEventListener:(name,fn)=>{handlers[name]=fn;}};
  const caches={open:async key=>{cacheName=key;return cache;},keys:async()=>[old,cacheName,'unrelated'],delete:async key=>deleted.push(key)};
  vm.runInNewContext(await readFile('dist/sw.js','utf8'),{self,caches,URL,Request,fetch:async()=>{fetchCalls++;throw new Error('offline');}});
  let result;const run=async(name)=>{handlers[name]({waitUntil:p=>{result=p;}});await result;};failInstall=true;await assert.rejects(run('install'),/incomplete cache/);assert.equal(skipped,0);assert.deepEqual(deleted,[]);failInstall=false;await run('install');assert.equal(cacheData.size,28);assert.equal(skipped,1);assert.deepEqual(deleted,[]);await run('activate');assert.deepEqual(deleted,[old]);assert.equal(claimed,1);
  const request=async(url,mode='same-origin')=>{let response;handlers.fetch({request:{url,method:'GET',mode},respondWith:p=>{response=p;}});return response;};
  assert.deepEqual(await request(root+'scenes/20.svg'),{cached:'./scenes/20.svg'});assert.deepEqual(await request(root+'scenes/01.webp'),{cached:'./scenes/01.webp'});assert.equal(fetchCalls,0);
  assert.deepEqual(await request(root+'unknown','navigate'),{cached:'./index.html'});assert.equal(fetchCalls,1);
  assert.equal(await request('https://outside.test/'),undefined);
});
