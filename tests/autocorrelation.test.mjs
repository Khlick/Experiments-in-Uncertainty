import test from 'node:test';
import assert from 'node:assert/strict';
import {lagSignal,correlogram} from '../src/js/autocorrelation.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,a+' vs '+b);
const draws=Array(120).fill(0);

test('Noncircular pairs use the full record mean and sum of squares',()=>{
  const {centered,correlations}=correlogram([3,4,5,6],3);
  assert.deepEqual(centered,[-1.5,-.5,.5,1.5]);
  assert.deepEqual(correlations,[1,.25,-.3,-.45]);
  assert.deepEqual(correlogram([.1,.1,.1],2).correlations,[null,null,null]);
  assert.throws(()=>correlogram([2,3],2),RangeError);
});

test('Daily cycle loses one fifth of overlap per day',()=>{
  const {correlations:r,energy}=correlogram(lagSignal('daily',draws),48);
  near(energy,25.35);
  for(let half=0;half<=4;half++) near(r[12*half],(-1)**half*(1-half/10));
  const mix=correlogram(lagSignal('mix',draws),48);
  assert.ok(mix.correlations[8]<0);
  near(mix.correlations[24],.8);
});

test('Shared impulse persists only in correlated noise',()=>{
  const z=[1,0,0,1];
  const white=lagSignal('white',z),memory=lagSignal('memory',z);
  assert.deepEqual(white,[.35,0,0,.35]);
  near(memory[2],.35*.8**2);
  near(memory[3],.35*.8**3+.21);
  near((.35*.8)**2+.21**2,.35**2);
});
