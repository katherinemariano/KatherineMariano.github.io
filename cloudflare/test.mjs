import worker from './worker.js';
import {timingSafeEqual} from 'node:crypto';
import assert from 'node:assert/strict';
crypto.subtle.timingSafeEqual=timingSafeEqual;
const env={EDITOR_PASSWORD:'dummy',SESSION_KEY:'test-only',GITHUB_TOKEN:'fake',LOGIN_LIMIT:{limit:async()=>({success:true})}};
globalThis.fetch=async()=>Response.json({object:{sha:'parent'},tree:{sha:'tree'},sha:'v1',content:btoa('{"entries":[]}')});
const mf={dispatchFetch:(url,opts)=>worker.fetch(new Request(url,opts),env),dispose:()=>{}};
const call=(body,token='')=>mf.dispatchFetch('https://worker.test/',{method:'POST',headers:{Origin:'https://katherinemariano.github.io','Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body)});
try{
const login={action:'login',username:'katherinemariano',password:'dummy'};
assert.equal((await call({...login,password:'bad'})).status,401);
assert.equal((await call({action:'publish'})).status,401);
const r=await call(login);assert.equal(r.status,200);
const {access}=await r.json();
assert.equal((await call({action:'publish',version:'old'},access)).status,409);
assert.equal((await call({action:'publish',version:'v1',entry:{kind:'code'}},access)).status,400);
const sample={entries:[{kind:'writing',id:'story'},{kind:'photography',id:'pic',photo:'assets/media/photos/pic.jpg'}],resume:'assets/media/documents/a.pdf'};
let tree;
globalThis.fetch=async(url,options)=>{
 if(url.endsWith('/git/trees')){
 tree=JSON.parse(options.body).tree;
 return Response.json({tree:[{path:'portfolio.json',sha:'new'}],sha:'t'});
 }
 return Response.json({object:{sha:'parent'},tree:{sha:'tree'},sha:'v1',content:btoa(JSON.stringify(sample))});
};
for(const entry of [...sample.entries,{kind:'resume'}]){
 const body={action:'delete',version:'v1',entry};
 assert.equal((await call(body)).status,401);
 assert.equal((await call({...body,version:'old'},access)).status,409);
 const result=await (await call(body,access)).json();
 assert.deepEqual(result.data.entries,sample.entries.filter(e=>e.id!==entry.id));
 assert.equal(result.data.resume,entry.kind==='resume'?undefined:sample.resume);
 assert.equal(tree.length,entry.kind==='writing'?1:2);
}
assert.equal((await call({action:'delete',version:'v1',entry:{kind:'writing',id:'pic'}},access)).status,400);
console.log('PASS');
}finally{await mf.dispose()}
