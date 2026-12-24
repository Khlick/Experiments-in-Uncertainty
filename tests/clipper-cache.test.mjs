import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadTrajectory,validate} from '../src/js/clipper-data.js';
import {parseVectors,publish,serve} from '../worker/horizons.js';

const local=JSON.parse(readFileSync(new URL('../src/data/clipper.json',import.meta.url)));
const now=Date.parse(local.retrieved);
const url='https://example.org/clipper.json';
const snapshot=async()=>Response.json(local);

test('A valid current Worker response replaces the repository download',async()=>{
  let calls=0;
  const result=await loadTrajectory(url,async()=>{calls++;return snapshot();},now);
  assert.equal(calls,1);
  assert.equal(result.source,'Cloudflare cache');
  assert.equal(result.data.tracking,local.tracking);
});
test('An empty, unavailable or malformed cache uses the bundled snapshot',async()=>{
  for(const endpoint of ['',url]){
    for(const error of [new Response(null,{status:503}), Response.json({...local,moon:[]})]){
      const result=await loadTrajectory(endpoint,path=>path===url?error:snapshot(),now);
      assert.equal(result.source,'Repository snapshot');
    }
  }
});
test('An older valid cache remains usable when the static site copy is unavailable',async()=>{
  const result=await loadTrajectory(url,path=>path===url?snapshot():new Response(null,{status:404}),now+5*86400000);
  assert.equal(result.source,'Older Cloudflare cache');
});
test('Reject incomplete coverage and unexpected spacing',()=>{
  assert.throws(()=>validate({...local,step:100}));
  assert.throws(()=>validate({...local,clipper:local.clipper.slice(1)}));
  const header='Ecliptic of J2000.0 KM-S GEOMETRIC JDUT $$SOE';
  assert.throws(()=>parseVectors(header+'0,t,1,2,3,4,5,6\n$$EOE','earth','2026-01-01'),/spacing/);
});
test('Publish all five series together, retaining the previous value on bad input',async()=>{
  let body;
  const kv={
    getWithMetadata:async()=>({metadata:{tracking:local.tracking,retrieved:local.retrieved}}),
    put:async(_,s)=>{body=s;},
    get:async()=>body
  };
  const {targets,start,step,tracking,retrieved}=local;
  const info={targets,start,step,tracking,retrieved};
  const series=Object.fromEntries(Object.keys(targets).map(k=>[k,JSON.stringify(local[k])]));
  await assert.rejects(publish(kv,info,{}));
  await assert.rejects(publish(kv,{...info,tracking:'2024-01-01'},series));
  assert.equal((await serve(new Request(url),kv)).status,503);
  await publish(kv,info,series);
  assert.deepEqual(await (await serve(new Request(url),kv)).json(),local);
  assert.equal((await serve(new Request(url,{method:'POST'}),kv)).status,405);
  assert.equal((await serve(new Request(url+'/refresh'),kv)).status,404);
});
