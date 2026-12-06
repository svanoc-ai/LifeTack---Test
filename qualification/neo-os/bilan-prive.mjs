import {summaryFromLifeTrack} from './source-journee.mjs';

export function preparePrivateReport(state, date) {
  const {version, date: day, kcal, protein, steps} = summaryFromLifeTrack(state, date);
  return {version, date: day, kcal, protein, steps};
}

export function createPrivateReportQueue(storage, account, deliver) {
  if (typeof account !== 'string' || !/^[\w-]{1,128}$/.test(account)) {
    throw new TypeError('Compte de synchronisation invalide.');
  }
  const key = 'neo:bilan-prive:v1:' + account;
  const read = () => JSON.parse(storage.getItem(key) ?? '{}');
  const save = reports => storage.setItem(key, JSON.stringify(reports));
  let serial = Promise.resolve();

  function stage(state, date) {
    const report = preparePrivateReport(state, date);
    save({...read(), [date]:report});
    return report;
  }

  function flush(onlyDate) {
    const run = serial.then(async () => {
      const confirmed = [];
      for (const [date, staged] of Object.entries(read())) {
        if (onlyDate !== undefined && date !== onlyDate) continue;
        const snapshot = JSON.stringify(staged);
        const report = preparePrivateReport({days: {[date]: staged}}, date);
        const receipt = await deliver(account, report);
        if (!receipt || receipt.account !== account ||
            Object.keys(report).some(field => receipt.report?.[field] !== report[field])) {
          throw new Error('Bilan en attente : la relecture ne correspond pas.');
        }
        const current = read();
        if (JSON.stringify(current[date]) === snapshot) {
          delete current[date];
          save(current);
        }
        confirmed.push(date);
      }
      return confirmed;
    });
    serial = run.catch(() => {});
    return run;
  }

  return {stage, flush};
}
