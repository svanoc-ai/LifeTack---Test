const productionHost = 'https://firestore.googleapis.com';
const keys = ['version','date','fictif','kcal','protein','steps'];

export function createFirestoreFixtureDelivery({uid, token, fetcher = fetch, emulator = false}) {
  if (!/^[\w-]{1,128}$/.test(uid)) throw Error('Identifiant de recette invalide.');
  const host = emulator ? 'http://127.0.0.1:8787' : productionHost;
  const project = emulator ? 'demo-neo' : 'neo-os-qualification';

  return async (date, summary) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || summary.date !== date || summary.fictif !== true) {
      throw Error('Bilan fictif de recette attendu.');
    }
    const fields = Object.fromEntries(keys.map(key => {
      const value = summary[key];
      const field = typeof value === 'string' ? {stringValue:value}
        : typeof value === 'boolean' ? {booleanValue:value} : {integerValue:String(value)};
      return [key,field];
    }));
    const path = host+'/v1/projects/'+project+'/databases/(default)/documents/pilots/qualification/dayWriters/'+uid+'/days/'+date;
    const headers = {Authorization:'Bearer '+await token(),'Content-Type':'application/json'};
    const request = (url, init) => fetcher(url,{headers,cache:'no-store',redirect:'error',...init});
    const read = async () => {
      const response = await request(path);
      if (response.status === 404) return null;
      if (!response.ok) throw Error('Lecture Firestore HTTP '+response.status);
      return response.json();
    };
    const matches = data => keys.every(key => {
      const field = fields[key];
      const type = Object.keys(field)[0];
      return data?.fields?.[key]?.[type] === field[type];
    });
    const current = await read();
    if (matches(current)) return;
    const documents = '/v1/projects/'+project+'/databases/(default)/documents';
    const currentDocument = current ? {updateTime:current.updateTime} : {exists:false};
    const result = await request(host+documents+':commit',{
      method:'POST',
      body:JSON.stringify({writes:[{update:{name:path.slice(host.length+4),fields},currentDocument}]}),
    });
    if (!result.ok) throw Error('Écriture Firestore HTTP '+result.status);
    if (!matches(await read())) throw Error('Le bilan relu diffère du bilan envoyé.');
  };
}
