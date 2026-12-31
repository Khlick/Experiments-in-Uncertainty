import test from 'node:test';
import assert from 'node:assert/strict';
import {training,validation,leaf} from '../src/js/tree-model.js';
import {inclusion,varianceRatio,makeForest,performance,side} from '../src/js/forest-model.js';

test('Finite sample inclusion and variance limits',()=>{
  assert.equal(inclusion(16),1-(15/16)**16);
  assert.ok(Math.abs(inclusion(100000)-(1-Math.exp(-1)))<.00001);
  assert.equal(inclusion(1),1);
  assert.equal(varianceRatio(100,0),.01);
  assert.equal(varianceRatio(100,1),1);
  assert.equal(varianceRatio(1,.4),1);
  assert.equal(varianceRatio(100,.5),.505);
});
test('Partial draws cannot enter the vote and empty out-of-bag groups stay undefined',()=>{
  const f=makeForest(),item=f.draw();
  assert.deepEqual(performance(f.state),{eligible:0,wrong:null,misses:null});
  assert.equal(item.counts[0],2);
  f.add(item);
  assert.equal(f.state.distinct,10);
  assert.equal(f.state.oob[0].eligible,0);
  f.add();
  assert.equal(f.state.oob[0].eligible,1);
});
test('Methods share resamples and count only eligible votes for each shift',()=>{
  const bag=makeForest(),forest=makeForest({randomize:true});
  const trees=[];
  for(let i=0;i<100;i++){
    bag.add();forest.add();
    assert.deepEqual(bag.state.last.ids,forest.state.last.ids);
    trees.push(forest.state.last.tree);
  }
  const votes=(list,row)=>list.filter(t=>leaf(t,row).faults>leaf(t,row).rows.length/2).length;
  training.forEach((row,i)=>{
    const subset=trees.filter(tree=>!tree.rows.some(r=>r.t===row.t&&r.v===row.v));
    assert.deepEqual(forest.state.oob[i],{eligible:subset.length,votes:votes(subset,row)});
  });
  for(const row of validation){
    assert.equal(forest.state.votes[2*row.v*side+2*row.t],votes(trees,row));
  }
  assert.notDeepEqual(bag.state.votes,forest.state.votes);
  for(const f of [bag,forest]){
    assert.equal(performance(f.state).misses,4);
    assert.equal(f.state.distinct,1054);
  }
});
test('Depth changes preserve the same draws and repeated rows count in each leaf',()=>{
  for(const size of [8,16,32]){
    const a=makeForest({size,depth:1}),b=makeForest({size,depth:6});
    for(let i=0;i<10;i++){
      const first=a.draw(),second=b.draw();
      assert.deepEqual(first.ids,second.ids);
      assert.equal(first.tree.rows.length,size);
      assert.equal(second.tree.rows.length,size);
      assert.equal(first.tree.faults,first.counts.reduce((s,n,j)=>s+n*training[j].fault,0));
    }
  }
});
