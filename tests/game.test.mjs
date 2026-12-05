import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, WORLDS, countFor, newGame, place, complete, remaining, crop, parseSave, shuffle } from '../build/game.js';
test('20 worlds and four difficulty sizes', () => {
  assert.equal(new Set(WORLDS).size, 20);
  assert.deepEqual(LEVELS.map((_, i) => countFor(i)), [12,48,108,192]);
});
test('shuffle returns all unique pieces and does not mutate input', () => {
  const input = [0,1,2,3]; assert.deepEqual(shuffle(input, () => 0), [1,2,3,0]); assert.deepEqual(input,[0,1,2,3]);
  for (const n of [12,48,108,192]) assert.equal(new Set(newGame(n).order).size,n);
});
test('wrong slots, invalid pieces and duplicate placement leave game unchanged', () => {
  let g = newGame(12); assert.equal(place(g,1,2),g); assert.equal(place(g,-1,-1),g); g=place(g,1,1); assert.equal(place(g,1,1),g); assert.equal(remaining(g).length,11);
});
test('all levels can be completed in shuffled order', () => {
  for (let l=0;l<4;l++) { let g=newGame(countFor(l)); assert.equal(complete(g),false); for (const id of g.order) g=place(g,id,id); assert.equal(complete(g),true); assert.deepEqual(remaining(g),[]); }
});
test('crop reaches exact corners at all sizes', () => {
  for (const {cols, rows} of LEVELS) { assert.equal(crop(0,cols,rows).position,'0% 0%'); assert.equal(crop(cols*rows-1,cols,rows).position,'100% 100%'); }
});
test('saved games resume; malformed and duplicate data is rejected', () => {
  const g=place(newGame(12),3,3), save={world:0,level:0,games:{'0:0':g},unlocked:[]};
  assert.deepEqual(parseSave(JSON.stringify(save)),save); assert.deepEqual(parseSave('{'),{world:0,level:0,games:{},unlocked:[]});
  assert.deepEqual(parseSave(JSON.stringify({world:99,level:-1,games:{'0:0':{order:g.order,placed:[3,3]},'1:0':{order:[0],placed:[]}}})),{world:0,level:0,games:{},unlocked:[]});
});

test('collection stays unlocked after resetting a completed game',()=>{let g=newGame(12);for(const id of g.order)g=place(g,id,id);const old=parseSave(JSON.stringify({world:0,level:0,games:{'0:0':g}}));assert.deepEqual(old.unlocked,[0]);old.games['0:0']=newGame(12);assert.deepEqual(parseSave(JSON.stringify(old)).unlocked,[0]);});
