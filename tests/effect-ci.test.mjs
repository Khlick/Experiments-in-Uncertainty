import test from 'node:test';
import assert from 'node:assert/strict';
import {acceleration,omitEach,effectDomain} from '../src/js/effect-ci.js';
import {intervals} from '../src/js/intervals.js';
import {average} from '../src/js/runs.js';

test('reusing all ordered resamples at 90% matches independent NormalDist calculations',()=>{
  const row=[1,2,3,4,15];
  let sums=[0];
  for(const _ of row) sums=sums.flatMap(s=>row.map(v=>s+v));
  const values=sums.map(v=>v/5).sort((a,b)=>a-b);
  const a=acceleration([omitEach(row,average)]);
  const before=intervals(values,5,a);
  const ci=intervals(values,5,a,90);
  assert.ok(Math.abs(ci.adjusted[0]-.10234680431371611)<1e-8);
  assert.ok(Math.abs(ci.adjusted[1]-.9851217277123429)<1e-8);
  assert.equal(ci.basic[1],10-ci.percentile[0]);
  assert.deepEqual(intervals(values,5,a),before);
});

test('two independent groups use separate centers, undefined omissions disable BCa',()=>{
  assert.equal(acceleration([[1,2,3],[8,9]]),0);
  assert.equal(acceleration([[2,2],[4,4]]),null);
  assert.equal(acceleration([[2,null,3]]),null);
});

test('effect zoom includes reflected endpoints and pending draws within physical bounds',()=>{
  const [lo,hi]=effectDomain([5,5.1],5,[4.6,5.2],5.4);
  assert.ok(lo>4 && lo<4.6 && hi>5.4);
  assert.equal(effectDomain([1,1],1,null,null,-1,1)[1],1);
  assert.equal(effectDomain([0,.05],0,[-.05,.01],null,0)[0],0);
});
