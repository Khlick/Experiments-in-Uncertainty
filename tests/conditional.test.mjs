import test from 'node:test';
import assert from 'node:assert/strict';
import {localSummary,responseAt,responsePairs,windowModel} from '../src/js/conditional.js';
import {batches} from '../src/js/study-model.js';

test('a sample window includes ties and distinguishes zero variance from undefined',()=>{
  const pairs=[[1,2],[1,2],[2,5]];
  assert.equal(localSummary(pairs,1,1).variance,0);
  assert.equal(localSummary(pairs,2,2).variance,null);
  assert.equal(localSummary(pairs,3,4).mean,null);
  assert.equal(localSummary(pairs,1,2).variance,3);
});

test('uniform window moments match independent midpoint integration including clipped edges',()=>{
  for(const kind of ['Curve','Fan','Line','Flat']){
    for(const [center,width] of [[5,8],[1,3],[8.5,4],[4,.1]]){
      const window=windowModel(kind,center,width);
      const n=20000;
      let sum=0,squares=0;
      for(let i=0;i<n;i++){
        const x=window.lo+(window.hi-window.lo)*(i+.5)/n;
        const {mean,sd}=responseAt(kind,x);
        sum+=mean;
        squares+=mean**2+sd**2;
      }
      assert.ok(Math.abs(window.mean-sum/n)<1e-7);
      assert.ok(Math.abs(window.variance-(squares/n-(sum/n)**2))<1e-7);
    }
    const pairs=responsePairs(kind);
    assert.equal(pairs.length,90);
    assert.ok(pairs.every(([x,y])=>x>=1&&x<=9&&y>=0&&y<10));
  }
  assert.equal(windowModel('Curve',5,8).mean.toFixed(2),'3.63');
});

test('shifting the window raises both bench means while lowering the pooled mean',()=>{
  const sets=batches(2);
  const at=x=>[sets.flat(),...sets].map(data=>localSummary(data,x-.5,x+.5));
  const left=at(5),right=at(6);
  assert.deepEqual(left.map(d=>d.count),[10,5,5]);
  assert.deepEqual(right.map(d=>d.count),[7,2,5]);
  assert.equal(left[0].mean,12.5);
  assert.equal(right[0].mean.toFixed(2),'11.70');
  for(const i of [1,2]) assert.ok(right[i].mean>left[i].mean);
  assert.equal(localSummary(batches(6).flat(),4.5,5.5).count,0);
});
