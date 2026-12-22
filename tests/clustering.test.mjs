import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pairs,knox,expected,shuffle,calendars} from '../src/js/cluster-model.js';

test('exact spatial and temporal boundaries include ties and count each pair once',()=>{
  const edges=pairs([[0,0],[3,4],[0,0],[50,0]],5);
  assert.equal(edges.length/2,3);
  assert.equal(knox(edges,[1,2,1,1],0),1);
  assert.equal(knox(edges,[1,2,1,1],1),3);
  assert.equal(knox([],[],0),0);
});

test('expected count matches exhaustive permutation with repeated dates',()=>{
  const edges=pairs([[0,0],[1,0],[2,0],[5,0]],1);
  const dates=[1,1,2,4];
  function orders(a){
    if(!a.length) return [[]];
    return a.flatMap((v,i)=>orders(a.filter((_,j)=>i!==j)).map(rest=>[v,...rest]));
  }
  const all=orders(dates);
  for(const lag of [0,1,3]){
    const total=all.reduce((s,d)=>s+knox(edges,d,lag),0);
    assert.equal(expected(edges,dates,lag),total/24);
  }
  assert.deepEqual(shuffle(dates).sort(),dates);
});

test('Soho examples agree with direct distance and time counts',()=>{
  const {marks}=JSON.parse(readFileSync(new URL('../src/data/soho.json',import.meta.url)));
  const {wave,mixed}=calendars(marks);
  assert.deepEqual([...wave].sort(),[...mixed].sort());
  let s=0,t=0,a=0,b=0;
  marks.forEach(([x,y],i)=>{
    for(let j=i+1;j<marks.length;j++){
      const close=Math.abs(wave[i]-wave[j])<=1;
      if(close) t++;
      if(Math.hypot(x-marks[j][0],y-marks[j][1])>80) continue;
      s++;
      if(close) a++;
      if(Math.abs(mixed[i]-mixed[j])<=1) b++;
    }
  });
  const edges=pairs(marks,80);
  assert.deepEqual([s,a,b],[5928,2936,1888]);
  assert.equal(expected(edges,wave,1),s*t/129795);
  assert.equal(knox(edges,wave,10),s);
  assert.equal(knox(edges,mixed,1),b);
});
