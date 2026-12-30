import test from 'node:test';
import assert from 'node:assert/strict';
import {simulateFleet,fitFleet,scoreFleet,fleetExperiment,reviewQueue} from '../src/js/fleet-model.js';

const records=simulateFleet();
const experiment=fleetExperiment();
const {tables,model,decide,evaluate}=experiment;

test('A seeded fleet has one complete device-day per key and shared site events',()=>{
  assert.equal(new Set(records.map(r=>r.id)).size,7200);
  assert.deepEqual(records,simulateFleet());
  assert.notEqual(records[0].temperature,simulateFleet({seed:2})[0].temperature);
  assert.ok(records.every(r=>r.labelAt===r.cutoff+24&&Number.isFinite(r.temperature+r.vibration)));
  const events=records.filter(r=>r.event);
  assert.equal(new Set(events.map(r=>r.event)).size,25);
  assert.equal(events.length,25*20);
  const reference=simulateFleet({reference:true});
  assert.ok(reference.every(r=>r.event===null));
  assert.equal(reference.filter(r=>r.period==='train'&&r.fault).length,197);
});

test('Dates respect label availability and unseen devices never enter development',()=>{
  assert.deepEqual(Object.values(tables).map(t=>t.length),[3360,1152,1152,288]);
  for(const [earlier,later] of [['train','validation'],['validation','future']]){
    assert.ok(tables[earlier].at(-1).cutoff+24<tables[later][0].cutoff);
  }
  const known=new Set(tables.train.map(r=>r.device));
  assert.equal(known.size,48);
  assert.ok(tables.unseen.every(r=>!known.has(r.device)));
  assert.ok([...tables.validation,...tables.future].every(r=>known.has(r.device)));
  assert.throws(()=>decide('reserved'),RangeError);
  const changed=records.map(r=>r.period==='train'?r:{...r,temperature:1e8,vibration:-1e9,fault:1-r.fault});
  assert.deepEqual(fitFleet(changed),model);
});

test('An intercept-only balanced fit gives one half even with constant features',()=>{
  const x=[0,1,0,1].map(fault=>({temperature:2,vibration:3,period:'train',fault}));
  assert.equal(scoreFleet(fitFleet(x),x[0]),.5);
  assert.throws(()=>fitFleet([]),RangeError);
});

test('Changing the queue preserves scores and hides labels until evaluation',()=>{
  const first=decide('validation',{threshold:0}),second=decide('validation',{threshold:1});
  assert.equal(first.filter(r=>r.review).length,96);
  assert.equal(second.filter(r=>r.review).length,0);
  assert.equal(decide('unseen',{threshold:0}).filter(r=>r.review).length,24);
  for(const [i,r] of first.entries()){
    assert.equal(r.score,second[i].score);
    assert.equal(r.score,tables.validation[i].score);
    assert.ok(!('fault' in r||'event' in r||'labelAt' in r));
    assert.ok(Object.isFrozen(r));
  }
  const {rows,hit,miss,extra,clear,cost}=evaluate('validation');
  assert.deepEqual([hit,miss,extra,clear,cost],[21,40,51,1040,472]);
  assert.equal(rows.filter(r=>r.fault).length,hit+miss);
  assert.equal(evaluate('validation',{capacity:0}).cost,610);
});

test('Threshold equality counts, ties are stable and capacity resets daily',()=>{
  const rows=['B','A','C','D'].map((device,i)=>({device,id:device,score:i===3 ? .49 : .5,day:i<2?1:2}));
  const result=reviewQueue(rows,{threshold:.5,capacity:1});
  assert.deepEqual(result.filter(r=>r.review).map(r=>r.id),['A','C']);
  assert.equal(result.filter(r=>r.flagged).length,3);
  assert.deepEqual(reviewQueue([]),[]);
  for(const settings of [{threshold:-1},{threshold:1.01},{capacity:-1},{capacity:.5}]){
    assert.throws(()=>reviewQueue(rows,settings),RangeError);
  }
});
