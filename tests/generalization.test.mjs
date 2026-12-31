import {repeatedFits,components,backgrounds} from '../src/js/generalization-model.js';
import {response} from '../src/js/study-model.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readings,compare,evaluateSplit,brier} from '../src/js/generalization-model.js';
import {simulateFleet,fleetExperiment} from '../src/js/fleet-model.js';

test('Pointwise loss matches direct averaging with two equally likely noise values',()=>{
  for(const degree of ['1','3','9']){
    const fits=repeatedFits(3040,degree,25,1,100);
    const {total}=components(fits,9.8,1);
    const direct=fits.flatMap(f=>[-1,1].map(e=>(response(9.8)+e-f(9.8))**2));
    assert.ok(Math.abs(total-direct.reduce((a,b)=>a+b)/direct.length)<1e-10);
    assert.equal(components(fits.slice(0,1),5,1).variance,0);
  }
  const clean=components(repeatedFits(3040,'1',25,0,20),9.8,0);
  assert.ok(clean.variance<1e-20&&clean.bias2>1&&clean.noise===0);
});
test('The shortcut learns only from training backgrounds',()=>{
  for(const [a,b,correct] of [[9,9,18],[9,5,10],[9,1,2],[1,1,18],[5,8,10]]){
    const {train,test}=backgrounds(a,b);
    assert.equal(test.filter(r=>r.correct).length,correct);
    assert.equal(train.filter(r=>r.grass).length,10);
    assert.deepEqual(train,backgrounds(a,0).train);
  }
});

const records=simulateFleet();
test('Hand calculation and invalid tomorrow log',()=>{
  assert.equal(brier([.1,.2,.7,.8].map((p,i)=>({p,fault:Number(i===2)})),r=>r.p).toFixed(3),'0.195');
  assert.equal(evaluateSplit(records,'leak').error,0);
});
test('A fresh sweep cannot move the fit',()=>{
  const pair=readings(3040);
  const a=compare(pair,'9'),b=compare({...pair,later:readings(3041).later},'9');
  assert.equal(a.at(3),b.at(3));
  assert.notEqual(a.later,b.later);
  assert.equal(Array.from({length:100},(_,i)=>readings(3040+i)).filter(d=>compare(d,'9').later<compare(d,'3').later).length,29);
});
for(const mode of ['random','devices','later']){
  test(mode+' isolates labels and protects the final evaluation',()=>{
    const {train,test,model}=evaluateSplit(records,mode);
    const ids=new Set(test.map(r=>r.id));
    assert.ok(train.every(r=>!ids.has(r.id)));
    assert.ok([...train,...test].every(r=>r.day<=95&&r.day!==71));
    const changed=records.map(r=>ids.has(r.id)?{...r,fault:1-r.fault}:r);
    assert.deepEqual(evaluateSplit(changed,mode).model,model);
    if(mode==='devices')assert.ok(test.every(t=>train.every(r=>t.device!==r.device)));
    if(mode==='later'){
      assert.deepEqual(model,fleetExperiment().model);
      assert.ok(train.every(r=>r.day<=70)&&test.every(r=>r.day>=72));
    }
  });
}
