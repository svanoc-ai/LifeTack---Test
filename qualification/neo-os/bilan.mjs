const fields = ['kcal', 'protein', 'steps'];

export function buildDailySummary(date, day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new TypeError('Date ISO attendue');
  const parsed = new Date(date + 'T00:00:00Z');
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new RangeError('Date invalide');
  }
  if (!day || typeof day !== 'object') throw new TypeError('Journée absente');
  const summary = {version: 1, date};
  for (const field of fields) {
    const value = day[field];
    summary[field] = Number.isFinite(value) && value >= 0 ? value : null;
  }
  return summary;
}

export async function publishFixture(date, writeMilestone) {
  const fixture = {kcal: 2000, protein: 175, steps: 4500};
  const text = JSON.stringify(buildDailySummary(date, fixture));
  const result = await writeMilestone('bilan-fictif-' + date, text);
  if (result?.fields?.summary?.stringValue !== text) throw Error('Bilan relu différent');
  return JSON.parse(result.fields.summary.stringValue);
}
