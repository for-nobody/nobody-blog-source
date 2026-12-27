import worker from '../edge/worker.mjs';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const file=readFileSync(new URL('../dist/ihateit/index.html',import.meta.url));
const name='https://ihateit.for-nobody.com';
const test=(url='/',method='GET')=>worker.fetch(new Request(url.startsWith('/')?name+url:url,{
  method, headers:{'Cookie':'dummy=yes','Authorization':'dummy','Referer':'https://example.invalid/'}
}));
const realFetch=globalThis.fetch;
let count=0,last;
try{
  globalThis.fetch=async (url,init)=>{
    count++;last={url,init};
    return new Response(file,{headers:{'content-type':'text/html; charset=utf-8','Set-Cookie':'dummy=1'}});
  };
  for(const path of ['/about/','/robots.txt','/ihateit/','/ihateit/index.html','/missing.txt','https://lab.for-nobody.com/']){
    assert.equal((await test(path)).status,404);
  }
  assert.equal((await test('/','POST')).status,405);
  for(const url of ['/index.html?q=1','http://ihateit.for-nobody.com/?q=1']){
    const r=await test(url);
    assert.equal(r.status,308);assert.equal(r.headers.get('location'),name+'/?q=1');
  }
  assert.equal(count,0);
  const r=await test('/?ignored=yes');
  assert.equal(r.status,200);
  assert(file.equals(Buffer.from(await r.arrayBuffer())));
  assert(!r.headers.has('set-cookie'));
  assert.equal(last.url,'https://lab.for-nobody.com/ihateit/');
  assert.deepEqual(last.init.headers,{Accept:'text/html'});assert.equal(last.init.redirect,'manual');
  const head=await test('/','HEAD');assert.equal(head.status,200);assert.equal(head.body,null);
  for(const [status,type,data] of [[301,'text/html',file],[404,'text/html',file],[200,'text/html','<title>Blog</title>'],[200,'application/json',file]]){
    globalThis.fetch=async()=>new Response(data,{status,headers:{'Content-Type':type}});
    assert.equal((await test()).status,502);
  }
  globalThis.fetch=async()=>{throw Error('offline')};
  assert.equal((await test()).status,502);
  console.log('Worker mock OK | fixed origin, status, redirects, query, headers, errors, byte equality');
} finally {globalThis.fetch=realFetch}
