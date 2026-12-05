import assert from 'node:assert/strict';
import {summaryFromLifeTrack} from './source-journee.mjs';

const date = '2026-12-05';
const fixture = {days: {
  '2026-12-04': {kcal: 1900, protein: 160, steps: 4200},
  [date]: {kcal: 2135, protein: 171.5, steps: 0, notes: 'Privé'}
}};
assert.deepEqual(summaryFromLifeTrack(fixture, date), {
  version: 1, date, kcal: 2135, protein: 171.5, steps: 0
});
assert.equal(summaryFromLifeTrack(fixture, '2026-12-04').steps, 4200);
assert.throws(() => summaryFromLifeTrack(fixture, '2026-12-06'), /Aucune journée/);
assert.throws(() => summaryFromLifeTrack({days: {[date]: {notes: 'Privé'}}}, date), /Aucune mesure/);
assert.throws(() => summaryFromLifeTrack(fixture, '2026-02-30'), RangeError);
console.log('OK · date choisie, valeurs de LifeTrack, zéro, notes exclues et journées absentes.');
