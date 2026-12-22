import test from 'node:test';
import assert from 'node:assert/strict';
const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b);
import {record,detrend,rodPower,integrateBand} from '../src/js/rod-model.js';
test('Detrend, trapezoids and Welch energy',()=>{
detrend([3,6,9,12]).forEach(v=>near(v,0));near(integrateBand([0,1,2],.5,0,1),1);
for(const n of [128,256,512]){const a=rodPower(record(1).dark,n,true,true);near(a.ms,a.psd.reduce((x,y)=>x+y)*64/n);}
});

import {blackmanPower} from '../src/js/rod-model.js';
test('Padded Blackman uses one-sample steps and preserves power',()=>{
  const a=blackmanPower(record(67).dark);
  assert.equal(a.count,756);
  near(a.psd.reduce((s,v)=>s+v,0)/16,a.ms);
});
