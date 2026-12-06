import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, WORLDS, countFor, newGame, swap, complete, correctCount, crop, parseSave, shuffle } from '../build/game.js';
test('20 worlds and four difficulty sizes', () => {
  assert.equal(new Set(WORLDS).size, 20);
  assert.deepEqual(LEVELS.map((_, i) => countFor(i)), [12,48,108,192]);
});
test('new board contains every piece and is never already solved', () => {
  const input = [0,1,2,3]; assert.deepEqual(shuffle(input, () => 0), [1,2,3,0]); assert.deepEqual(input,[0,1,2,3]);
  for (const n of [12,48,108,192]) { const g=newGame(n,()=>0.999999); assert.deepEqual([...g.order].sort((a,b)=>a-b),Array.from({length:n},(_,i)=>i)); assert.equal(complete(g),false); }
});
test('any two distinct slots exchange pieces, invalid swaps do not mutate', () => {
  const g={order:[2,0,1]}; assert.deepEqual(swap(g,0,1),{order:[0,2,1]}); assert.deepEqual(g.order,[2,0,1]);
  for (const [a,b] of [[0,0],[-1,0],[0,3],[0.5,1]]) assert.equal(swap(g,a,b),g);
});
test('all levels can be solved using swaps and exact-position progress', () => {
  for(let l=0;l<4;l++){let g=newGame(countFor(l));assert.equal(complete(g),false); for(let slot=0;slot<g.order.length;slot++)g=swap(g,slot,g.order.indexOf(slot));assert.equal(complete(g),true);assert.equal(correctCount(g),countFor(l));}
});
test('crop reaches exact corners at all sizes', () => {
  for(const {cols,rows} of LEVELS){assert.equal(crop(0,cols,rows).position,'0% 0%');assert.equal(crop(cols*rows-1,cols,rows).position,'100% 100%');}
});
test('saved boards resume and invalid permutations are rejected',()=>{
  const g=swap(newGame(12),0,1),save={world:0,level:0,games:{'0:0':g},unlocked:[]};assert.deepEqual(parseSave(JSON.stringify(save)),save);assert.deepEqual(parseSave('{'),{world:0,level:0,games:{},unlocked:[]});assert.deepEqual(parseSave(JSON.stringify({games:{'0:0':{order:Array(12).fill(0)}}})).games,{});
});
test('legacy saves migrate with placed pieces preserved; completed worlds stay unlocked',()=>{
  const order=Array.from({length:12},(_,i)=>11-i),old=parseSave(JSON.stringify({games:{'0:0':{order,placed:[3,7]},'1:0':{order,placed:order}}}));assert.equal(old.games['0:0'].order[3],3);assert.equal(old.games['0:0'].order[7],7);assert.equal(new Set(old.games['0:0'].order).size,12);assert.deepEqual(old.unlocked,[1]);old.games['1:0']=newGame(12);assert.deepEqual(parseSave(JSON.stringify(old)).unlocked,[1]);
});
