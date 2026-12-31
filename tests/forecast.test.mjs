import test from 'node:test';
import assert from 'node:assert/strict';
import {fleetExperiment} from '../src/js/fleet-model.js';
import {costRule,classifiers} from '../src/js/classification-model.js';
import {partition} from '../src/js/forecast-categories.js';

test('fleet ensembles agree across lessons and keep the validation labels hidden',()=>{
  const a=classifiers(fleetExperiment()),b=classifiers(fleetExperiment());
  for(const key of ['bag','forest']){
    const hidden=a.decide(key,{},false),shown=b.decide(key,{},true);
    assert.equal(hidden.length,1152);
    assert.ok(hidden.every((r,i)=>!('fault' in r)&&r.score>=0&&r.score<=1&&r.score===shown[i].score));
    assert.ok(new Set(hidden.map(r=>r.score)).size>10);
  }
});
test('cost rules include break-even scores and ration slots each day',()=>{
  const rows=[.1,1/11,.2].map((score,i)=>({id:i,device:'D'+i,score,day:i===2?2:1,fault:i===1?0:1}));
  assert.equal(costRule(rows,10,2,false).inspected,2);
  assert.equal(costRule(rows,10,2,true).total,1);
  assert.equal(costRule(rows,10,1,true).waiting,1);
  assert.equal(costRule(rows,10,1,true).total,0);
  assert.equal(costRule(rows,10,0,false).total,20);
  const fleet=classifiers(fleetExperiment()).decide('logistic',{},true);
  assert.equal(costRule(fleet,10,4,false).total,472);
  assert.equal(costRule(fleet,10,48,false).total,471);
});
test('binary Murphy partition pools identical categories and equals direct squared loss',()=>{
  for(const [a,b,score] of [[.5,.5,.25],[.2,.8,.16],[.8,.2,.52],[0,0,.5]]){
    const d=partition([{p:a,count:10,faults:2},{p:b,count:10,faults:8}]);
    assert.equal(d.categories,a===b?1:2);
    assert.ok(Math.abs(d.resolution-(a===b?0:.09))<1e-12);
    assert.ok(Math.abs(d.score-score)<1e-12);
    assert.ok(Math.abs(d.uncertainty-d.resolution+d.reliability-score)<1e-12);
  }
});
