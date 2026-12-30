import test from 'node:test';
import assert from 'node:assert/strict';
import {fleetExperiment} from '../src/js/fleet-model.js';
import {adjust,bins,replicate} from '../src/js/calibration-model.js';
import {brier} from '../src/js/generalization-model.js';

const fleet=fleetExperiment();
const rows=fleet.evaluate('validation').rows;
test('Odds transforms preserve ranking and endpoints',()=>{
  const order=f=>rows.slice().sort((a,b)=>adjust(a.score,f)-adjust(b.score,f)).map(r=>r.id);
  for(const f of [.5,2]){
    assert.deepEqual(order(f),order(1));
    assert.equal(adjust(0,f),0);
    assert.equal(adjust(1,f),1);
  }
  assert.ok(Math.abs(adjust(.2,2)-1/3)<1e-12);
});
test('Perfect probabilities including right endpoint and empty bins',()=>{
  const data=[0,.1,1].map(score=>({score,fault:Number(score===1)}));
  const g=bins(data,10,0,1);
  assert.equal(g[0].n,1);
  assert.equal(g[1].n,1);
  assert.equal(g[2].rate,null);
  assert.equal(g.at(-1).rate,1);
  assert.equal(brier(rows,r=>r.fault),0);
});
test('Changing groups preserves totals and changes sparse estimates',()=>{
  for(const width of [5,10,20])for(const offset of [0,width/2]){
    const g=bins(rows,width,offset,1);
    assert.equal(g.reduce((s,b)=>s+b.n,0),1152);
    assert.equal(g.reduce((s,b)=>s+b.hits,0),61);
  }
  assert.equal(bins(rows,5,0,1)[7].n,1);
  assert.equal(bins(rows,20,10,1)[2].n,4);
});
test('Replaying the training fleet gives identical paired losses',()=>{
  const {fixed,refit}=replicate(3040,fleet.model,140/3360);
  assert.deepEqual(fixed,refit);
  assert.equal(fixed.sensor,brier(rows,r=>r.score));
  assert.ok(fixed.gain>0);
});
