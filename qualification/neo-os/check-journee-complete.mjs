import assert from 'node:assert/strict';
import {createFixtureSender,stageFixture} from './journee-complete.mjs';

const queue = new Map();
const storage = {
  setItem: (key,value) => queue.set(key,value),
  getItem: key => queue.get(key) ?? null,
  removeItem: key => queue.delete(key),
};
const remote = new Map();
const date = '2026-12-10';
stageFixture(storage,date);
stageFixture(storage,date);
assert.equal(queue.size,1);
let send = createFixtureSender(storage,async () => {throw Error('Hors ligne');});
await assert.rejects(send(date),/Hors ligne/);
assert.equal(queue.size,1);
send = createFixtureSender(storage,async (day,data) => {
  remote.set(day,data);
  if (data.kcal === 2040) stageFixture(storage,date,true);
});
assert.deepEqual(await Promise.all([send(date),send(date)]),[true,true]);
assert.equal(queue.size,0);
assert.equal(remote.size,1);
assert.equal(remote.get(date).kcal,2075);
assert.equal(await send(date),false);
assert.throws(() => stageFixture(storage,'2026-02-30'),RangeError);
console.log('OK · même date, perte réseau, reprise, correction pendant envoi et rejeu.');
