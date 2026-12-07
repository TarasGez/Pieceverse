import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, THEMES, SCENES, sceneIds, firstIncompleteScene, sceneImage, revealedImage, newJoinedSlots, countFor, newGame, swap, groupFor, joined, complete, correctCount, crop, parseSave, shuffle } from '../build/game.js';
test('20 scenes and four difficulty sizes', () => {
  assert.equal(new Set(SCENES.map(scene=>scene.title)).size, 20);
  assert.equal(THEMES.length,5);
  assert.deepEqual(THEMES.flatMap((_,i)=>sceneIds(i)),Array.from({length:20},(_,i)=>i));
  assert.deepEqual(sceneIds(-1),[]);
  assert.deepEqual(LEVELS.map((_, i) => countFor(i)), [12,48,108,192]);
});
test('new board contains every piece and is never already solved', () => {
  const input = [0,1,2,3]; assert.deepEqual(shuffle(input, () => 0), [1,2,3,0]); assert.deepEqual(input,[0,1,2,3]);
  for (const n of [12,48,108,192]) { const g=newGame(n,()=>0.999999); assert.deepEqual([...g.order].sort((a,b)=>a-b),Array.from({length:n},(_,i)=>i)); assert.equal(complete(g),false); }
});
test('only correctly oriented edge-neighbors join, including away from their final positions', () => {
  const g={order:[5,6,2,3,9,10,0,1,4,8,7,11]};
  assert.deepEqual(groupFor(g,0,4).sort((a,b)=>a-b),[0,1,4,5]);
  assert.equal(joined(g,0,1,4),true);
  assert.equal(joined(g,1,4,4),false);
  assert.equal(joined({order:[0,1,2,3,4,5,6,7]},3,4,4),false);
  assert.equal(joined({order:[1,0,2,3]},0,1,2),false);
});
test('single tiles swap and invalid moves leave the original unchanged', () => {
  const g={order:[2,0,1,5,3,4]};
  const singles={order:[3,1,5,0,4,2]};
  assert.deepEqual(swap(singles,0,2,3),{order:[5,1,3,0,4,2]});
  for(const [a,b] of [[0,0],[-1,0],[0,6],[0.5,1]])assert.equal(swap(g,a,b,3),g);
});
test('a glued block moves intact, including overlapping old and new footprints', () => {
  const g={order:[5,6,0,3,2,1,7,4]};
  assert.deepEqual(groupFor(g,0,4).sort((a,b)=>a-b),[0,1]);
  const shifted=swap(g,0,1,4);
  assert.deepEqual(shifted.order,[0,5,6,3,2,1,7,4]);
  assert.deepEqual(groupFor(shifted,1,4).sort((a,b)=>a-b),[1,2]);
  assert.deepEqual(g.order,[5,6,0,3,2,1,7,4]);
  assert.equal(swap(g,0,3,4),g);
});
test('reject moves that would break a second glued group; exchange matching blocks intact', () => {
  const g={order:[4,5,2,3,0,1,6,7]};
  assert.equal(swap(g,0,1,4),g);
  assert.equal(swap(g,0,2,4),g);
  assert.deepEqual(swap(g,0,4,4).order,[0,1,2,3,4,5,6,7]);
});
test('two groups merge after a move and can be moved as one',()=>{
  const g={order:[4,5,0,6,3,2,1,7]};
  const merged=swap(g,2,3,4);
  assert.deepEqual(merged.order,[4,5,6,0,3,2,1,7]);
  assert.deepEqual(groupFor(merged,1,4).sort((a,b)=>a-b),[0,1,2]);
});
test('all difficulty sizes can be completed by exchanging two glued halves', () => {
  for(let l=0;l<4;l++){
    const {cols}=LEVELS[l], n=countFor(l);
    const g={order:Array.from({length:n},(_,i)=>Math.floor(i/cols)*cols+(i%cols+cols/2)%cols)};
    assert.equal(complete(g),false);
    const solved=swap(g,0,cols/2,cols);
    assert.equal(complete(solved),true);assert.equal(correctCount(solved),n);
  }
});
test('crop reaches exact corners at all sizes', () => {
  for(const {cols,rows} of LEVELS){assert.equal(crop(0,cols,rows).position,'0% 0%');assert.equal(crop(cols*rows-1,cols,rows).position,'100% 100%');}
});
test('saved boards resume and invalid permutations are rejected',()=>{
  const g=swap(newGame(12),0,1,4),save={world:0,level:0,games:{'0:0':g},unlocked:[]};assert.deepEqual(parseSave(JSON.stringify(save)),save);assert.deepEqual(parseSave('{'),{world:0,level:0,games:{},unlocked:[]});assert.deepEqual(parseSave(JSON.stringify({games:{'0:0':{order:Array(12).fill(0)}}})).games,{});
});
test('legacy saves migrate with placed pieces preserved; completed worlds stay unlocked',()=>{
  const order=Array.from({length:12},(_,i)=>11-i),old=parseSave(JSON.stringify({games:{'0:0':{order,placed:[3,7]},'1:0':{order,placed:order}}}));assert.equal(old.games['0:0'].order[3],3);assert.equal(old.games['0:0'].order[7],7);assert.equal(new Set(old.games['0:0'].order).size,12);assert.deepEqual(old.unlocked,[1]);old.games['1:0']=newGame(12);assert.deepEqual(parseSave(JSON.stringify(old)).unlocked,[1]);
});

test('only completed scenes expose gallery artwork, including after reload',()=>{
  const save=parseSave(JSON.stringify({unlocked:[3]}));
  assert.equal(revealedImage(save,0),null);
  assert.equal(revealedImage(save,3),sceneImage(3));
  assert.equal(revealedImage(parseSave(null),3),null);
});
test('join animation targets only newly formed edges, not translated existing edges',()=>{
  const g={order:[4,5,0,6,3,2,1,7]};
  const merged=swap(g,2,3,4);
  assert.deepEqual(newJoinedSlots(g,merged,4).sort((a,b)=>a-b),[1,2]);
  assert.deepEqual(newJoinedSlots(merged,merged,4),[]);
});

test('world progression returns only the first incomplete scene and never skips an unfinished level',()=>{
  const save=parseSave(null);
  assert.equal(firstIncompleteScene(save,2),8);
  assert.equal(firstIncompleteScene(save,0),0);
  save.unlocked.push(8);
  assert.equal(firstIncompleteScene(save,2),9);
  save.unlocked.push(11);
  assert.equal(firstIncompleteScene(save,2),9);
  save.unlocked.push(9,10);
  assert.equal(firstIncompleteScene(save,2),undefined);
  assert.equal(firstIncompleteScene(save,3),12);
  assert.equal(firstIncompleteScene(save,-1),undefined);
});
test('existing out-of-order saves retain progress but resume the earliest unfinished scene',()=>{
  const save=parseSave(JSON.stringify({world:11,level:0,unlocked:[8,10],games:{'9:0':{order:[2,3,0,1,6,7,4,5,10,11,8,9]}}}));
  assert.equal(firstIncompleteScene(save,2),9);
  assert.equal(firstIncompleteScene(parseSave(JSON.stringify(save)),2),9);
  assert.equal(save.games['9:0'].order[0],2);
});

test('first two levels in each world use the new WebP artwork, without changing scene identities',()=>{
  assert.deepEqual(SCENES.map((_,i)=>i).filter(i=>sceneImage(i).endsWith('.webp')),Array.from({length:20},(_,i)=>i));
  assert.equal(sceneImage(0),'./scenes/01.webp');
  assert.equal(sceneImage(19),'./scenes/20.webp');
});
