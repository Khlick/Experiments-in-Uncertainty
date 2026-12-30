import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {arrival} from '../src/js/clipper-data.js';
import {correctedPath} from '../src/js/orbit-model.js';
import {plans,arrivalExperiment} from '../src/js/arrival-target.js';

const data=JSON.parse(readFileSync(new URL('../src/data/clipper.json',import.meta.url)));
const end=Math.floor((arrival-Date.parse(data.start))/(1000*data.step));
const evaluate=arrivalExperiment(data,end);

test('The diamond contains all and only affordable half-unit pairs',()=>{
  const grid=new Set([...plans()].map(pair=>pair.join()));
  assert.equal(grid.size,761);
  for(let a=-19;a<=19;a++)for(let b=-19;b<=19;b++){
    assert.equal(grid.has([a/2,b/2].join()),Math.abs(a)+Math.abs(b)<=19);
  }
  assert.throws(()=>evaluate(-5,5),RangeError);
});

test('Grid search reaches the target and matches a full flight replay',()=>{
  let best=Infinity,choice;
  for(const [u,v] of plans()){
    const gap=evaluate(u,v);
    assert.ok(Number.isFinite(gap));
    if(gap<best){best=gap;choice=[u,v];}
  }
  assert.ok(evaluate(0,0)>5000 && best<=5000);
  const [u,v]=choice;
  const full=correctedPath(data,end,new Map([
    [end-960,{amount:4,axis:'forward'}],[end-956,{amount:2,axis:'side'}],
    [end-720,{amount:u,axis:'forward'}],[end-480,{amount:v,axis:'side'}]
  ]));
  const history=evaluate(u,v,true);
  assert.deepEqual(history.slice(0,241),evaluate(0,0,true).slice(0,241));
  assert.equal(history.at(-1),best);
  assert.equal(best,Math.hypot(...full[end].map((value,k)=>value-data.clipper[end][k])));
});
