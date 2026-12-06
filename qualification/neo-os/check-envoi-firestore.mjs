import assert from 'node:assert/strict';
import {createFirestoreFixtureDelivery} from './envoi-firestore.mjs';
import {createFixtureSender,stageFixture} from './journee-complete.mjs';

const base = 'http://127.0.0.1:8787/v1/projects/demo-neo/databases/(default)/documents/pilots/qualification/dayWriters/';
const uid = 'writer-qualification';
const date = '2026-12-10';
const doc = base + uid + '/days/' + date;
const encode = data => Buffer.from(JSON.stringify(data)).toString('base64url');
function token(subject) {
  const now = Math.floor(Date.now()/1000);
  return encode({alg:'none',typ:'JWT'})+'.'+encode({sub:subject,user_id:subject,iat:now,exp:now+3600,aud:'demo-neo',iss:'https://securetoken.google.com/demo-neo',firebase:{sign_in_provider:'google.com'}})+'.';
}
async function setGrant(active) {
  const response = await fetch(base+uid,{method:'PATCH',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({fields:{active:{booleanValue:active},date:{stringValue:date}}})});
  assert.equal(response.status,200);
}
const saved = new Map();
const storage = {setItem:(k,v)=>saved.set(k,v),getItem:k=>saved.get(k)??null,removeItem:k=>saved.delete(k)};
const options = {uid,token:()=>token(uid),emulator:true};
const delivery = createFirestoreFixtureDelivery(options);
const fixture = stageFixture(storage,date);
await assert.rejects(delivery(date,fixture),/403/);
await setGrant(true);
const other = createFirestoreFixtureDelivery({...options,token:()=>token('autre')});
await assert.rejects(other(date,fixture),/403/);
await assert.rejects(delivery(date,{...fixture,kcal:2000}),/403/);
const send = createFixtureSender(storage,createFirestoreFixtureDelivery({...options,fetcher:async(...a)=>{
  const response = await fetch(...a);
  if (a[1].method === 'POST' && response.ok) throw Error('Réponse perdue');
  return response;
}}));
await assert.rejects(send(date),/Réponse perdue/);
assert.equal(saved.size,1);
const persisted = async () => (await fetch(doc,{headers:{Authorization:'Bearer owner'}})).json();
const first = await persisted();
const retry = createFixtureSender(storage,delivery);
assert.equal(await retry(date),true);
assert.equal((await persisted()).updateTime,first.updateTime);
stageFixture(storage,date,true);
assert.equal(await retry(date),true);
assert.equal((await persisted()).fields.kcal.integerValue,'2075');
assert.equal((await persisted()).name,first.name);
await setGrant(false);
await assert.rejects(delivery(date,fixture),/403/);
console.log('OK · portée, données fictives, réponse perdue, rejeu, correction, révocation.');
