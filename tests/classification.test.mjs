import test from 'node:test';
import assert from 'node:assert/strict';
import {fleetExperiment,reviewQueue} from '../src/js/fleet-model.js';
import {classifiers,summarize,frontier,rank} from '../src/js/classification-model.js';

const fleet=classifiers(fleetExperiment());
const rule={threshold:.1,capacity:4};
test('Opening decision hides labels until reveal',()=>{
  assert.ok(fleet.decide('logistic',rule,false).every(r=>!('fault' in r)));
  const day=fleet.decide('logistic',rule,true).filter(r=>r.day===87 && r.flagged).sort(rank);
  assert.deepEqual(day.map(r=>r.review),[true,true,true,true,false]);
  assert.equal(day[4].id,'D29-87');
  assert.equal(day[4].fault,1);
});
test('Hand example counts and denominators',()=>{
  const rows=Array.from({length:1000},(_,i)=>({fault:i<10,review:i<8||i>=980}));
  assert.deepEqual(summarize(rows),{hit:8,miss:2,clear:970,extra:20,blocked:0,precision:8/28,recall:.8});
});
for(const [method,counts] of Object.entries({logistic:[21,51,40,1040],temperature:[19,74,42,1017],tree:[18,75,43,1016]})){
  test(method+' matrix and threshold sweep with daily limits',()=>{
    const rows=fleet.decide(method,rule,true);
    const {hit,extra,miss,clear}=summarize(rows);
    assert.deepEqual([hit,extra,miss,clear],counts);
    for(const point of frontier(rows,4)){
      const {precision,recall}=summarize(reviewQueue(rows,{threshold:point.threshold,capacity:4}));
      assert.deepEqual(point,{threshold:point.threshold,precision,recall});
    }
  });
}
test('Ties, zero slots, empty queue and absence of faults',()=>{
  const rows=['B','A'].map(device=>({device,id:device,day:1,score:.1,fault:0}));
  assert.equal(reviewQueue(rows,{threshold:.1,capacity:1}).find(r=>r.review).device,'A');
  assert.deepEqual(frontier(rows,2),[{threshold:.1,precision:0,recall:null}]);
  assert.deepEqual(frontier(rows,0),[]);
  for(const settings of [{threshold:.11,capacity:2},{threshold:0,capacity:0}]){
    const result=summarize(reviewQueue(rows,settings));
    assert.equal(result.recall,null);
    assert.equal(result.precision,null);
  }
});
