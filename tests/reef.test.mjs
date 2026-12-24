import test from 'node:test';
import assert from 'node:assert/strict';
import {tiles,mean,exposureSE,poisson} from '../src/js/reef-model.js';
import {sequence} from '../src/js/spectrum-model.js';

test('Equal tiles preserve cover across scales and count row boundaries correctly',()=>{
  const a=[1,1,0,0,1,1,0,1,0,1,0,0,1,0,0,0];
  assert.deepEqual(tiles(a,4,2),[1,.25,.5,0]);
  for(const side of [1,2,4])assert.equal(mean(tiles(a,4,side)),mean(a));
});

test('Enumerating two-frame resamples gives the sample SD of pixel means',()=>{
  const draws=[0,0,0,.8,.8,0,.8,.8];
  const se=exposureSE([[0,3,9],[2,7,9]],4,()=>draws.shift());
  assert.ok(Math.abs(se[0]-Math.sqrt(2/3))<1e-12);
  assert.ok(Math.abs(se[1]-Math.sqrt(8/3))<1e-12);
  assert.equal(se[2],0);
  assert.equal(draws.length,0);
});

test('Shot noise disappears in darkness and has variance equal to its mean',()=>{
  const rng=sequence(987);
  assert.equal(poisson(0,rng),0);
  const a=Array.from({length:50000},()=>poisson(16,rng));
  assert.ok(Math.abs(mean(a)-16)<.1);
  assert.ok(Math.abs(mean(a.map(v=>(v-16)**2))-16)<.4);
});
