import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {field,trueSE,resample,mean} from '../src/js/image-model.js';
import {nearest} from '../src/js/study-model.js';

test('Broad Street removal redistributes only its original marks',()=>{
  const {marks,pumps}=JSON.parse(readFileSync(new URL('../src/data/soho.json',import.meta.url)));
  const counts=Array(12).fill(0);
  for(const mark of marks){
    const ranking=pumps.map(([x,y],i)=>({i,d:(mark[0]-x)**2+(mark[1]-y)**2})).sort((a,b)=>a.d-b.d);
    const active=pumps.filter((_,i)=>i!==8);
    const assigned=pumps.indexOf(active[nearest(mark,active)]);
    assert.equal(assigned,ranking[ranking[0].i===8?1:0].i);
    if(ranking[0].i===8) counts[assigned]++;
  }
  assert.deepEqual(counts,[82,7,3,0,0,7,45,66,0,0,0,110]);
});
test('one sign contributes to w² pixels and yields the predicted SE by symmetry',()=>{
  for(const w of [1,2,4,8]){
    let i=0;
    const a=field(w,()=>i++===0?1:0);
    const low=50-5*w;
    assert.equal(a.filter(v=>v!==low).length,w*w);
    assert.equal((mean(a)-low)/2*Math.sqrt(a.length),trueSE(w));
  }
});
test('blocks wrap in both directions and whole images preserve the mean',()=>{
  const a=Array.from({length:1024},(_,i)=>i);
  const copy=resample(a,2,()=>1023/1024);
  assert.deepEqual([copy[0],copy[1],copy[32],copy[33]],[1023,992,31,0]);
  assert.equal(mean(resample(a,32,()=>.333)),mean(a));
  assert.equal(mean(resample(a,1,()=>0)),0);
});
