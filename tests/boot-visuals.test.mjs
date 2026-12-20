import test from 'node:test';
import assert from 'node:assert/strict';
import {fit} from '../src/js/association.js';
import {replicate,limitsAt,percentileInterval} from '../src/js/regression-bootstrap.js';
import {paired,pooledDraw,antCounts} from '../src/js/inference.js';
import {pairedModel} from '../src/js/two-sample.js';

const rows=[[0,1],[1,4],[2,4]];
const model=fit(rows);
function draws() {
  const values=[.9,.9,.1];
  return ()=>values.shift();
}

test('pairs move intact and constant-x samples are flagged',()=>{
  const b=replicate(rows,model,false,draws());
  assert.deepEqual(b.sample,[rows[2],rows[2],rows[0]]);
  assert.ok(Math.abs(b.slope-1.5)<1e-12);
  assert.ok(Math.abs(b.intercept-1)<1e-12);
  assert.equal(replicate(rows,model,false,()=>0),null);
});

test('residual resampling fixes x and adds sampled errors to the original fit',()=>{
  const b=replicate(rows,model,true,draws());
  assert.deepEqual(b.sample,[[0,1],[1,2.5],[2,4]]);
  assert.ok(Math.abs(b.slope-1.5)<1e-12);
  assert.ok(Math.abs(b.intercept-1)<1e-12);
});

test('pointwise limits preserve intercept and slope pairing',()=>{
  const lines=[{intercept:0,slope:2},{intercept:2,slope:0}];
  assert.deepEqual(limitsAt(lines,1),[2,2]);
  assert.deepEqual(limitsAt(lines,0),[.05,1.95]);
});

test('pooled ANOVA draws with replacement at original group sizes',()=>{
  const {groups}=pooledDraw(antCounts,()=>0);
  assert.deepEqual(groups,antCounts.map(row=>row.map(()=>18)));
});

test('animated pair identities recover sampled changes',()=>{
  const data=paired(0);
  const b=pairedModel(data.differences,()=>.2).step();
  assert.deepEqual(b.effectRows[0],b.indices.map(i=>data.matched[i]-data.before[i]));
  assert.equal(b.nullValue,-1);
});

test('intercept interval matches the pointwise band at zero',()=>{
  const lines=Array.from({length:101},(_,i)=>({intercept:100-i,slope:2*i}));
  const intercepts=lines.map(b=>b.intercept);
  assert.deepEqual(percentileInterval(intercepts),[2.5,97.5]);
  assert.deepEqual(limitsAt(lines,0),percentileInterval(intercepts));
  assert.deepEqual(percentileInterval(lines.map(b=>b.slope)),[5,195]);
  assert.deepEqual(limitsAt(lines,.5),[100,100]);
  assert.equal(intercepts.at(-1),0);
});
