import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {position,mu,au,integrate,scenarios,difference,length} from '../src/js/orbit-model.js';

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
