const summaryFields = ['version','date','kcal','protein','steps'];

export function privateReportTransport({project, owner, token, fetcher = fetch, full = false}) {
  if (!['demo-neo','neo-os-qualification'].includes(project) || !/^[\w-]{1,128}$/.test(owner)) {
    throw Error('Cible LifeTrack invalide.');
  }
  const fields = full ? ['version','date','exportText'] : summaryFields;
  const collection = full ? 'fullReports' : 'privateReports';
  const host = project === 'demo-neo' ? 'http://127.0.0.1:8787' : 'https://firestore.googleapis.com';
  const base = 'projects/'+project+'/databases/(default)/documents';
  const endpoint = host+'/v1/';
  const name = date => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw Error('Date ISO attendue.');
    return base+'/'+collection+'/'+owner+'/days/'+date;
  };
  const decode = output => Object.fromEntries(fields.map(key => {
    const field = output.fields[key];
    return [key,field.stringValue ?? (field.integerValue !== undefined ? Number(field.integerValue) : field.doubleValue ?? null)];
  }));
  async function request(path, init) {
    return fetcher(endpoint+path,{
      headers:{Authorization:'Bearer '+await token(),'Content-Type':'application/json'},
      cache:'no-store',redirect:'error',...init,
    });
  }
  async function readDocument(date) {
    const res = await request(name(date));
    if (res.status === 404) return null;
    if (!res.ok) throw Error('Lecture Firestore HTTP '+res.status);
    return res.json();
  }
  async function deliver(account, report) {
    if (account !== owner) throw Error('Le compte actif ne correspond pas au bilan.');
    if (full && (report.version !== 2 || typeof report.exportText !== 'string'
      || !report.exportText.trim() || new TextEncoder().encode(report.exportText).length > 65536
      || !report.exportText.split(/\r?\n/, 1)[0].endsWith(' — '+report.date))) {
      throw Error('Export LifeTrack complet invalide ou daté différemment.');
    }
    const current = await readDocument(report.date);
    const matches = data => data && fields.every(key => decode(data)[key] === report[key]);
    if (matches(current)) return {account,report:decode(current)};
    const encoded = Object.fromEntries(fields.map(key => {
      const value = report[key];
      if (value === null) return [key,{nullValue:null}];
      if (typeof value === 'string') return [key,{stringValue:value}];
      return [key,Number.isSafeInteger(value) ? {integerValue:String(value)} : {doubleValue:value}];
    }));
    const currentDocument = current ? {updateTime:current.updateTime} : {exists:false};
    const res = await request(base+':commit',{
      method:'POST',
      body:JSON.stringify({writes:[{update:{name:name(report.date),fields:encoded},currentDocument}]}),
    });
    if (!res.ok) throw Error('Écriture Firestore HTTP '+res.status);
    const stored = await readDocument(report.date);
    if (!matches(stored)) throw Error('Bilan en attente : la relecture ne correspond pas.');
    return {account,report:decode(stored)};
  }
  async function read(date) {
    const result = await readDocument(date);
    return result && decode(result);
  }
  return {deliver,read};
}
