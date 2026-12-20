import test from 'node:test';
import assert from 'node:assert/strict';
import {catalyst,tests,boxes,pairedModel,center} from '../src/js/two-sample.js';
import {paired} from '../src/js/inference.js';

test('catalyst summaries match independent t calculations',()=>{
  const [s,w]=tests(catalyst(8,89.91,1.712),catalyst(8,92.86,14.965,true));
  assert.equal(s.df,14);
  assert.ok(Math.abs(s.se-w.se)<1e-12);
  assert.ok(Math.abs(w.p-.072920298374)<1e-9);
  assert.equal(s.p.toFixed(4),'0.0603');
  const [p,q]=tests(catalyst(8,89.91,1.712),catalyst(4,92.86,14.965,true));
  assert.ok(p.se<q.se);
});

test('null boxes impose a common center, effects keep both original samples',()=>{
  const a=[1,2,6],b=[4,5,7,12];
  for(const stat of ['Mean','Median']) {
    for(const method of ['Big Box','Two Box']) {
      const model=boxes(a,b,stat,method,()=>0);
      const [x,y]=model.sources;
      assert.ok(Math.abs(center(x,stat)-center(y,stat))<1e-12);
      if(method==='Big Box') assert.deepEqual(x,a.concat(b));
      else assert.ok(Math.abs(y.at(-1)-y[0]-8)<1e-12);
      const result=model.step();
      assert.deepEqual(result.nullRows.map(row=>row.length),[3,4]);
      assert.equal(result.effect,3);
    }
  }
});

test('all possible nonzero paired sign patterns give two extreme cases',()=>{
  const d=paired(0).differences;
  let hits=0;
  for(let i=0;i<256;i++) {
    let k=0,j=0;
    const model=pairedModel(d,()=>d[j++] && (i>>k++ & 1) ? .75 : .25);
    if(Math.abs(model.step().nullValue)>=model.observed) hits++;
  }
  assert.equal(hits,2);
});
