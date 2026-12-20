import test from 'node:test';
import assert from 'node:assert/strict';
import {permutationCounts,anova,antCounts} from '../src/js/inference.js';

test('observed F splits its bin, with ties and overflow included in the upper tail',()=>{
  const f = anova(antCounts).f;
  const counts = permutationCounts(f);
  counts.add(f-.001);
  assert.equal(counts.p,.5);
  for (const value of [0,f,f-1e-14,f+.001,10,23]) counts.add(value);
  assert.equal(counts.total,7);
  assert.equal(counts.tail,5);
  assert.equal(counts.p,6/8);
  assert.equal(counts.bins.at(-1).count,2);
  assert.equal(counts.bins.filter(b=>b.low>=f).reduce((s,b)=>s+b.count,0),counts.tail);
});
