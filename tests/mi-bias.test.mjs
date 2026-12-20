import test from 'node:test';
import assert from 'node:assert/strict';
import {information} from '../src/js/association.js';
import {fourOutcomes,biasSummary} from '../src/js/mi-bias.js';

test('all ordered bootstrap draws of a balanced 2 by 2 table',()=>{
  const cells=[[0,0],[1,0],[0,1],[1,1]];
  const observed=information(cells,2).bits;
  assert.equal(observed,0);
  let rows=[[]];
  for(let j=0;j<4;j++) rows=rows.flatMap(row=>cells.map(c=>[...row,c]));
  const values=Object.freeze(rows.map(row=>information(row,2).bits));
  assert.equal(values.length,256);
  assert.equal(values.filter(x=>x>0).length,172);
  const {bias,corrected,se}=biasSummary(values,observed);
  assert.ok(Math.abs(bias-0.2372884761230459)<1e-12);
  assert.equal(corrected,-bias);
  const shifted=biasSummary(values.map(x=>x-bias),observed);
  assert.ok(Math.abs(shifted.mean-observed)<1e-12);
  assert.ok(Math.abs(shifted.se-se)<1e-12);
});

test('bootstrap SE uses sample spread and needs two replicates',()=>{
  assert.equal(biasSummary([],1),null);
  assert.equal(biasSummary([1],1).se,null);
  assert.deepEqual(biasSummary([0,1,2],0.75),{mean:1,bias:0.25,corrected:0.5,se:1});
});

test('the interactive visits each sequence once and groups equivalent MI values',()=>{
  const outcomes=fourOutcomes();
  assert.equal(outcomes.length,256);
  assert.equal(new Set(outcomes.map(row=>row.picks.join(''))).size,256);
  const keys=[...new Set(outcomes.map(row=>row.key))].sort();
  assert.deepEqual(keys.map(key=>outcomes.filter(r=>r.key===key).length),[84,48,96,16,12]);
});
