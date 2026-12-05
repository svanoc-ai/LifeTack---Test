import assert from 'node:assert/strict';
import {buildDailySummary, publishFixture} from './bilan.mjs';

assert.deepEqual(buildDailySummary('2026-12-05', {
  kcal: 0, protein: '', steps: 4500, notes: 'à exclure', recoveryNote: 'à exclure'
}), {version: 1, date: '2026-12-05', kcal: 0, protein: null, steps: 4500});
assert.throws(() => buildDailySummary('2026-02-30', {}), RangeError);
const stored = new Map();
async function receipt(id, text) {
  if (!stored.has(id)) stored.set(id, text);
  return {fields: {summary: {stringValue: stored.get(id)}}};
}
const first = await publishFixture('2026-12-05', receipt);
assert.deepEqual(await publishFixture('2026-12-05', receipt), first);
assert.equal(stored.size, 1);
await assert.rejects(publishFixture('2026-12-05', async () => ({})), /relu différent/);
console.log('OK · champs autorisés, zéro préservé, date invalide, rejeu, relecture.');
