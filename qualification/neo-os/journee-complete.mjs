import {buildDailySummary} from './bilan.mjs';

const prefix = 'neo-recette:bilan:';

export function stageFixture(storage, date, correction = false) {
  const values = {kcal: correction ? 2075 : 2040, protein: 172, steps: 5100};
  const summary = {...buildDailySummary(date, values), fictif: true};
  storage.setItem(prefix + date, JSON.stringify(summary));
  return summary;
}

export function createFixtureSender(storage, send) {
  let pending = Promise.resolve();
  return date => {
    buildDailySummary(date, {});
    const process = async () => {
      const key = prefix + date;
      const snapshot = storage.getItem(key);
      if (snapshot === null) return false;
      const payload = JSON.parse(snapshot);
      if (payload.fictif !== true || payload.date !== date) {
        throw new Error('Bilan fictif de recette attendu.');
      }
      const summary = {...buildDailySummary(date, payload), fictif: true};
      await send(date, summary);
      if (storage.getItem(key) === snapshot) storage.removeItem(key);
      return true;
    };
    const result = pending.then(process);
    pending = result.catch(() => {});
    return result;
  };
}
