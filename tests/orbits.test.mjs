import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {position,mu,au,integrate,scenarios,correctedPath,difference,length} from '../src/js/orbit-model.js';

const data=JSON.parse(readFileSync(new URL('../src/data/clipper.json',import.meta.url)));

test('Horizons states cover both flybys and the forecast on one grid',()=>{
  for(const key of Object.keys(data.targets)){
    assert.equal(data[key].length,data.clipper.length);
    assert.ok(data[key].every(r=>r.length===(key==='clipper'?6:3)&&r.every(Number.isFinite)));
  }
  const idx=t=>Math.floor((Date.parse(t)-Date.parse(data.start))/1000/data.step);
  assert.ok(idx(data.retrieved)+364<data.clipper.length);
  assert.ok(idx(data.tracking)>0);
  for(const [day,body] of [['2025-03-01','mars'],['2026-12-03','earth']]){
    const i=idx(day);
    const ranges=data.clipper.slice(i,i+6).map((s,j)=>length(difference(position(s),data[body][i+j])));
    assert.ok(Math.min(...ranges)<150000);
  }
});

test('A circular orbit converges at second order and zero spread follows the nominal path',()=>{
  const speed=Math.sqrt(mu/au), initial=[au,0,0,0,speed,0];
  const miss=n=>length(difference(integrate(initial,Math.PI*au/(2*speed),Math.PI*au/(2*speed*n)).at(-1),[0,au,0]));
  assert.ok(miss(40)/miss(80)>3.95 && miss(40)/miss(80)<4.05);
  const i=data.clipper.length-370;
  for(const p of scenarios(data,i,0))assert.deepEqual(p.at(-1),position(data.clipper[i+360]));
});

test('Both satellites stay near their planets and the final forecast retains 90 days',()=>{
  for(const [moon,parent,min,max] of [['moon','earth',340000,420000],['europa','jupiter',630000,710000]]){
    assert.ok(data[moon].every((p,i)=>{
      const r=length(difference(p,data[parent][i]));
      return min<r && r<max;
    }));
  }
  const final=Math.floor((Date.parse(data.retrieved)-Date.parse(data.start))/21600000)+366*4;
  for(const i of [0,final]){
    const nominal=position(data.clipper[i+360]);
    const turn=scenarios(data,i,0,1);
    const speed=scenarios(data,i,1,0);
    assert.deepEqual(turn[0].at(-1),nominal);
    for(const path of [turn[6],speed[0]]){
      assert.equal(path.length,91);
      assert.deepEqual(path[0],position(data.clipper[i]));
      assert.ok(length(difference(path.at(-1),nominal))>1000);
    }
  }
});

test('Illustrative corrections leave the nominal path unchanged until a burn',()=>{
  const end=Math.floor((Date.parse('2030-04-11T23:59:59Z')-Date.parse(data.start))/1000/data.step);
  const empty=correctedPath(data,end,new Map());
  assert.equal(empty.length,end+1);
  assert.deepEqual(empty[0],position(data.clipper[0]));
  assert.deepEqual(empty[end],position(data.clipper[end]));
  const i=Math.floor((Date.parse('2026-12-24T00:00Z')-Date.parse(data.start))/1000/data.step);
  const burns=new Map([[i,{axis:'forward',amount:10}]]);
  const edited=correctedPath(data,end,burns);
  for(let j=0;j<=i;j++)assert.deepEqual(edited[j],position(data.clipper[j]));
  const later=i+120;
  const gap=length(difference(edited[later],position(data.clipper[later])));
  // 10 m/s for 30 days is about 26,000 km if the paths stayed parallel.
  assert.ok(gap>10000 && gap<50000);
  const reverse=correctedPath(data,end,new Map([[i,{axis:'forward',amount:-10}]]));
  assert.ok(length(difference(reverse[later],edited[later]))>20000);
  const zero=correctedPath(data,end,new Map([[i,{axis:'side',amount:0}]]));
  assert.deepEqual(zero[end],position(data.clipper[end]));
});
