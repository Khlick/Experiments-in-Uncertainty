import test from 'node:test';
import assert from 'node:assert/strict';
import {components,equalize,flashes,resampleFlashes,whitenedFit} from '../src/js/rod-experiments.js';
import {pulse,detector} from '../src/js/rod-model.js';
import {fft,sequence} from '../src/js/spectrum-model.js';

test('EQ changes only the requested band and preserves the saturating spectrum',()=>{
  const pair=components(451);
  const base=equalize(pair,[0,0,0,0]);
  const high=equalize(pair,[0,0,0,2]);
  assert.deepEqual(base.dark,pair.background);
  assert.deepEqual(base.floor,high.floor);
  assert.ok(base.difference.some(v=>v<0));
  const {re,im}=fft(high.dark.map((v,i)=>v-base.dark[i]));
  for(let i=0;i<=1024;i++){
    const f=i/32;
    if(f<=5||f>10) assert.ok(Math.hypot(re[i],im[i])<1e-8);
  }
  assert.ok(Math.hypot(re[200],im[200])>1e-5);
});

test('The trial bootstrap keeps all time points together and preserves a linear fit',()=>{
  const rows=flashes(345,.5);
  const draw=resampleFlashes(rows,sequence(12));
  const expected=draw.indices.reduce((s,i)=>s+rows[i].amplitude,0)/80;
  assert.ok(Math.abs(expected-draw.amplitude)<1e-12);
  assert.deepEqual(resampleFlashes(rows,()=>0).indices,Array(80).fill(0));
  assert.ok(flashes(102,0).every(r=>r.count===0));
});

test('Whitening recovers a noiseless template and matches ordinary fitting for white noise',()=>{
  const trace=Array.from({length:128},(_,i)=>.65*pulse(i/64-.25));
  for(const rho of [-.95,0,.95]) assert.ok(Math.abs(whitenedFit(trace,rho)-.65)<1e-12);
  const noisy=flashes(321,.1)[0].trace;
  assert.ok(Math.abs(whitenedFit(noisy,0)-detector(noisy,'template'))<1e-12);
});
