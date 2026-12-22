import test from 'node:test';
import assert from 'node:assert/strict';
const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b);
import {check,fitNormal,example} from '../src/js/model-checks.js';
test('Known moments and invariant lag correlation',()=>{
const v=[-1,1,-1,1];near(check(v,fitNormal(v),'moment'),1);near(check(v,fitNormal(v),'quantile'),2);
near(check(v,{mu:3,sd:4},'lag'),-.75);
near(fitNormal(example('machine')).mu,20);
});
