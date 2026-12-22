import test from 'node:test';
import assert from 'node:assert/strict';
import {testDesign} from '../src/js/inference.js';
import {coinPath,firstCrossing,stoppingRule,tailBoundary} from '../src/js/stop-rule.js';

test('power and cutoff agree with standard normal quantiles',()=>{
  const d=testDesign(100,1,5,5);
  assert.ok(Math.abs(d.cutoff-20.82242681)<1e-6);
  assert.ok(Math.abs(d.power-.63876)<.00002);
  assert.ok(testDesign(154,1,5).power<.8);
  assert.ok(testDesign(155,1,5).power>.8);
  assert.equal(testDesign(50,1,5,4).power,testDesign(200,1,5,8).power);
  for(const n of [10,300]) for(const sd of [2,10]) for(const alpha of [1,20]){
    const p=testDesign(n,3,alpha,sd).power;
    assert.ok(p>alpha/100&&p<=1);
  }
});

test('enumerate all 1024 histories at two looks without using the path recursion',()=>{
  // At five flips only five tails reject. At ten flips nine or ten tails reject.
  let hits=0;
  const rule=stoppingRule(10,5,.05);
  for(let i=0;i<1024;i++){
    let bits=i;
    const row=coinPath(10,()=>{const bit=bits%2;bits>>=1;return bit*.75;});
    const first=row[5]===5?5:row[10]>=9?10:-1;
    assert.equal(firstCrossing(row,rule),first);
    if(first>=0) hits++;
  }
  assert.equal(hits,37);
  assert.equal(rule.risk,hits/1024);
  assert.equal(tailBoundary(5,.01),6);
  assert.equal(tailBoundary(5,1/32),5);
});

test('all planned schedules include the final check and control adjusted risk',()=>{
  assert.equal(tailBoundary(100,.05),59);
  assert.ok(Math.abs(stoppingRule(100,100,.05).risk-.04431304)<1e-7);
  for(let a=1;a<=20;a++){
    const alpha=a/100,final=stoppingRule(100,100,alpha).risk;
    for(const step of [5,10,20,50,100]){
      const naive=stoppingRule(100,step,alpha).risk;
      const adjusted=stoppingRule(100,step,alpha*step/100).risk;
      assert.ok(naive>=final-1e-12);
      assert.ok(adjusted<=alpha+1e-12);
      if(step===100) assert.equal(naive,adjusted);
    }
  }
});
