import assert from 'node:assert/strict';
import {privateReportTransport} from './transport-prive.mjs';
const date='2026-12-10', owner='test-owner', reader='test-reader';
const prefix='http://127.0.0.1:8787/v1/projects/demo-neo/databases/(default)/documents/';
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
function token(uid) {
  const iat=Math.trunc(Date.now()/1000);
  return encode({alg:'none',typ:'JWT'})+'.'+encode({sub:uid,user_id:uid,iat,exp:iat+3600,aud:'demo-neo',iss:'https://securetoken.google.com/demo-neo'})+'.';
}
async function grant(collection,uid,active,expiresAt) {
  const r=await fetch(prefix+collection+'/'+uid,{method:'PATCH',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({fields:{
    active:{booleanValue:active},date:{stringValue:date},owner:{stringValue:owner},expiresAt:{timestampValue:expiresAt},
  }})});
  assert.equal(r.status,200);
}
const future = new Date(Date.now()+3600000).toISOString();
const expired = new Date(Date.now()-1000).toISOString();
const client = uid => privateReportTransport({project:'demo-neo',owner,token:()=>token(uid)});
const w=client(owner), r=client(reader);
const fixture={version:1,date,kcal:2040,protein:172.5,steps:null};
await assert.rejects(w.deliver(owner,fixture),/403/);
await grant('privateReportWriters',owner,true,future);
assert.deepEqual((await w.deliver(owner,fixture)).report,fixture);
const corrected={...fixture,kcal:2075,steps:0};
assert.deepEqual((await w.deliver(owner,corrected)).report,corrected);
await assert.rejects(r.read(date),/403/);
await grant('privateReportReaders',reader,true,future);
await grant('privateReportWriters',owner,false,future);
assert.deepEqual(await r.read(date),corrected);
await assert.rejects(r.read('2026-12-11'),/403/);
await assert.rejects(r.deliver(owner,fixture),/403/);
await grant('privateReportReaders',reader,true,expired);
await assert.rejects(r.read(date),/403/);
const query=await fetch(prefix+'privateReports/'+owner+'/days',{headers:{Authorization:'Bearer '+token(reader)}});
assert.equal(query.status,403);
console.log('OK · portée, correction, valeurs nulles et décimales, lecture seule et expiration.');
