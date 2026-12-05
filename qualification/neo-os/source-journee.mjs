import {buildDailySummary} from './bilan.mjs';

export function summaryFromLifeTrack(state, date) {
  buildDailySummary(date, {});
  const days = state?.days;
  if (!days || !Object.hasOwn(days, date) || !days[date]) {
    throw new Error('Aucune journée enregistrée pour cette date.');
  }
  const summary = buildDailySummary(date, days[date]);
  if ([summary.kcal, summary.protein, summary.steps].every(value => value === null)) {
    throw new Error('Aucune mesure disponible pour cette date.');
  }
  return summary;
}
