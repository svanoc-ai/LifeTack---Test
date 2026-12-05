import {buildDailySummary} from './bilan.mjs';

export function fixtureUrl(date, type) {
  if (type !== 'day') throw Error('Sélectionne le résumé journalier.');
  const summary = buildDailySummary(date, {});
  const url = new URL('https://neo-os-qualification.firebaseapp.com/');
  url.hash = new URLSearchParams({bilan: summary.date}).toString();
  return url.href;
}
