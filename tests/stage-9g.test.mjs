import test from 'node:test';
import assert from 'node:assert/strict';
const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b);
import {pulse,roc,detector} from '../src/js/rod-model.js';
test('Known pulse and tied ROC',()=>{
for(const method of ['area','peak','template'])near(detector(Array.from({length:128},(_,i)=>.65*pulse(i/64-.25)),method),.65);
assert.deepEqual(roc([{hit:true,score:0},{hit:false,score:0}]),[[0,0],[1,1]]);
});
