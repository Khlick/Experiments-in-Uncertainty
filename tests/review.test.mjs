import test from 'node:test';
import assert from 'node:assert/strict';
import {baseline,pool,history,evaluate,monitor} from '../src/js/review-model.js';
import {simulateFleet,fleetExperiment} from '../src/js/fleet-model.js';

test('Distance changes with history and joint direction',()=>{
  const rows=simulateFleet().filter(r=>r.period==='train');
  const local=baseline(rows.filter(r=>r.device==='D22'));
  assert.ok(baseline(rows).distance(6,1.8,false)>2);
  assert.ok(local.distance(6,1.8,false)<2);
  assert.ok(local.distance(6,1.8,true)<2);
  assert.ok(local.distance(6,-1,true)>3);
  assert.ok(Math.abs(-1-local.y)<2*Math.sqrt(local.b));
  for(const [t,v] of [[6,1.8],[6,-1],[10,1.8]]){
    assert.ok(Math.abs(Math.hypot(...local.components(t,v))-local.distance(t,v,true))<1e-12);
  }
  assert.equal(local.components(6,-1)[1].toFixed(2),'3.65');
});
test('Constant and collinear channels have no inverse covariance',()=>{
  const flat=baseline([1,2,3].map(vibration=>({temperature:1,vibration})));
  assert.equal(flat.distance(1,2,false),null);
  assert.equal(flat.distance(1,2,true),null);
  assert.equal(baseline([1,2,3].map(v=>({temperature:v,vibration:v*2}))).distance(2,1,true),null);
});
test('Repeated reports do not create incidents or expose pending labels',()=>{
  assert.equal(pool(4,4,false,false).hits,undefined);
  const burst=pool(4,4,false,true);
  assert.equal(burst.precision,1);
  assert.deepEqual(burst.lags,[1,null,null]);
  assert.deepEqual(pool(4,4,true,true).lags,[1,2,null]);
  assert.equal(pool(1,0,false,true).precision,null);
  assert.deepEqual(pool(1,5,true,true).lags,[1,2,3]);
});
const cohort=history(3040,fleetExperiment().model);
const defaults={policy:'model',slots:4,missCost:10,drift:'none'};
const run=(settings={},view)=>evaluate(cohort,{...defaults,...settings},view);
test('Matched policy costs reproduce the hand calculation',()=>{
  assert.equal(run().cost,472);
  assert.equal(run({policy:'rule'}).cost,473);
  assert.equal(run({missCost:11}).cost-run({policy:'rule',missCost:11}).cost,1);
});
test('Review decisions are independent of labels and of access to outcomes',()=>{
  for(const policy of ['rule','model','audit','assist']){
    const pick=r=>r.decisions.filter(d=>d.review).map(d=>d.device+'-'+d.day);
    const partial=run({policy},'reviewed'),pending=run({policy},'pending');
    assert.equal(partial.cost,null);
    assert.equal(partial.missed,null);
    assert.equal(pending.extra,null);
    assert.ok(pending.decisions.every(d=>d.fault===null));
    assert.deepEqual(pick(partial),pick(pending));
    assert.deepEqual(pick(partial),pick(run({policy,drift:'rise'})));
    assert.equal(run({policy,slots:0}).cost,610);
    for(let day=72;day<=95;day++)assert.ok(partial.decisions.filter(d=>d.day===day&&d.review).length<=4);
  }
});
test('Site-wide loss removes scores together and preserves incidents',()=>{
  const outage=run({drift:'blind',policy:'assist'});
  const missing=outage.decisions.filter(d=>d.score===null);
  assert.equal(missing.length,16*12);
  assert.ok(missing.every(d=>d.abstain&&d.day>=84&&d.signal===null));
  assert.equal(outage.missed+outage.hits,61);
  assert.equal(run({drift:'rise'}).missed+run({drift:'rise'}).hits,89);
  assert.equal(run({policy:'audit',drift:'blind'}).reviews>0,true);
});

test('review errors do not change the queue or leak hidden outcomes',()=>{
  const perfect=run(),blind=run({error:1});
  assert.equal(blind.overlooked,perfect.hits);
  assert.equal(blind.extra,perfect.extra);
  assert.equal(blind.cost,72+610);
  assert.equal(blind.missed,61);
  const pending=run({error:1},'pending');
  assert.equal(pending.overlooked,null);
  assert.ok(pending.decisions.every(r=>!r.overlooked));
  const partial=run({error:1},'reviewed');
  assert.equal(partial.overlooked,perfect.hits);
  assert.equal(partial.missed,null);
  const small=run({policy:'assist',slots:4,error:.25});
  const large=run({policy:'assist',slots:10,error:.25});
  assert.ok(large.handled>small.handled&&large.missed<=small.missed);
  assert.equal(run({policy:'assist',slots:0}).handled,0);
});

test('drift compares only cases with both a forecast and a verified outcome',()=>{
  const track=(settings,view)=>monitor(run(settings,view).decisions);
  assert.ok(track({},'pending').every(b=>!b.n&&b.actual===null&&b.expected===null));
  assert.equal(track({},'reviewed').reduce((n,b)=>n+b.n,0),72);
  assert.deepEqual(track({drift:'blind'}).map(b=>b.n),[288,288,192,192]);
  const original=track({}),rise=track({drift:'rise'});
  assert.deepEqual(original.slice(0,2),rise.slice(0,2));
  assert.deepEqual(original.map(b=>b.expected),rise.map(b=>b.expected));
  assert.equal(Math.round(rise.reduce((n,b)=>n+b.actual*b.n,0)),89);
});
