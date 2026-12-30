import test from 'node:test';
import assert from 'node:assert/strict';
import {readings,compare,evaluateSplit,brier} from '../src/js/generalization-model.js';
import {simulateFleet,fleetExperiment} from '../src/js/fleet-model.js';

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
