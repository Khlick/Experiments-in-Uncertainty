import test from 'node:test';
import assert from 'node:assert/strict';
import {boundary,correlationDomain} from '../src/js/rejection.js';
import {pairDraw} from '../src/js/pair-flight.js';
import {information} from '../src/js/association.js';

test('permutation boundaries respect the plus-one correction and ties',()=>{
  const scores=Array.from({length:99},(_,i)=>i-49);
  assert.equal(boundary(scores,true),47);
  assert.equal(boundary(scores,false),45);
  assert.equal(boundary(scores.slice(1),true),null);
  assert.equal(boundary(Array(100).fill(0),false),0);
  assert.equal(boundary([...scores,50],false,false),45);
});
test('correlation zoom respects both endpoints and pending draws',()=>{
  assert.deepEqual(correlationDomain(false,[.1],.2),[-1,1]);
  assert.deepEqual(correlationDomain(true,[1],1),[.995,1]);
  assert.deepEqual(correlationDomain(true,[-1],-1),[-1,-.995]);
  assert.deepEqual(correlationDomain(true,[.4],.3,-1),[-1,.54]);
});
test('a bootstrap samples occupied joint cells proportional to counts',()=>{
  const cells=[[0,0],[0,0],[0,0],[1,1]];
  const draws=[.1,.4,.6,.9].map(r=>pairDraw(cells,()=>r)[1].rows[0]);
  assert.deepEqual(information(draws,2).joint,[[3,0],[0,1]]);
});

test('changing alpha matches the permutation decision without changing draws',()=>{
  const scores=Array.from({length:199},(_,i)=>i-99);
  const saved=scores.slice();
  for(const alpha of [1,3,5,10,17,20]) {
    for(const twoSided of [false,true]) {
      const c=boundary(scores,twoSided,true,alpha);
      for(const threshold of [0,65,80,90,92,95,96,97,98,99,100]) {
        const hits=scores.filter(v=>(twoSided?Math.abs(v):v)>=threshold).length;
        assert.equal(threshold>c,(hits+1)/(scores.length+1)<=alpha/100);
      }
    }
  }
  assert.deepEqual(scores,saved);
});
