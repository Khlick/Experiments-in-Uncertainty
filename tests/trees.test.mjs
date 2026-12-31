import test from 'node:test';
import assert from 'node:assert/strict';
import {training,validation,impurity,split,best,candidates,grow,errors,leaf} from '../src/js/tree-model.js';

test('Opening split and weighted entropy use the observed group sizes',()=>{
  assert.deepEqual([0,.5,1].map(p=>impurity(p)),[0,1,0]);
  assert.equal(impurity(.5,'gini'),.5);
  const opening=split(training,'t',8.5);
  assert.deepEqual(opening.children.map(g=>[g.faults,g.rows.length]),[[3,8],[5,8]]);
  const e=best(training);
  assert.equal(candidates(training).length,30);
  assert.equal(e.key,'t');
  assert.equal(e.cut,13.5);
  assert.ok(Math.abs(e.gain-(1-13/16*impurity(5/13)))<1e-12);
  assert.equal(e.gain,split(training,'v',3.5).gain);
  const g=best(training,'gini');
  assert.equal(g.key,'v');
  assert.equal(g.cut,6.5);
  assert.deepEqual(g.children.map(c=>c.faults),[1,7]);
});
test('Ties, repeated measurements and empty sides',()=>{
  assert.equal(split(training,'t',1),null);
  assert.equal(split(training,'v',17),null);
  const same=[0,1].map(fault=>({t:2,v:2,fault}));
  assert.equal(best(same),null);
  assert.equal(errors(grow(same,4),same),1);
  const root=grow(training,1);
  assert.equal(leaf(root,{t:13.5}),root.children[1]);
});
test('A weaker first split improves the two-level training result but hurts validation',()=>{
  const counts=tree=>[errors(tree,training),errors(tree,validation)];
  assert.deepEqual(counts(grow(training,2)),[3,2]);
  assert.deepEqual(counts(grow(training,4)),[0,4]);
  assert.deepEqual(counts(grow(training,2,'entropy',{key:'t',cut:4.5})),[2,4]);
});
test('Every manual cut partitions the sixteen observations consistently',()=>{
  for(const rule of ['entropy','gini'])for(const s of candidates(training,rule)){
    let prev=8;
    for(let d=1;d<=4;d++){
      const tree=grow(training,d,rule,s);
      for(const row of training)assert.ok(leaf(tree,row).rows.includes(row));
      assert.ok(errors(tree,training)<=prev);
      prev=errors(tree,training);
    }
  }
});
