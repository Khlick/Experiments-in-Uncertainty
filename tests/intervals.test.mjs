import test from 'node:test';
import assert from 'node:assert/strict';
import {estimate,jackknife,intervals} from '../src/js/intervals.js';
import {runs,average} from '../src/js/runs.js';

const close = (a,b) => assert.ok(Math.abs(a-b)<1e-9,a+' vs '+b);

test('jackknife restores each cycle and uses the even median after omission',()=>{
  for (const row of runs) {
    const jack = jackknife(row,'Mean');
    close(jack.se,5/Math.sqrt(33));
    close(jack.acceleration,0);
    jack.values.forEach((v,i) => close(v,20+(20-row[i])/32));
  }
  assert.deepEqual(jackknife([1,3,8],'Median').values,[5.5,4.5,2]);
  close(estimate([2,3,6,10],'Median'),4.5);
});

test('all 3125 ordered resamples match SciPy 1.17.1 BCa with midrank ties',()=>{
  const row = [1,2,3,4,15];
  let sums = [0];
  for (const _ of row) sums = sums.flatMap(s => row.map(v => s+v));
  const sorted = sums.map(s => s/5).sort((a,b)=>a-b);
  const jack = jackknife(row,'Mean');
  close(jack.acceleration,.10119900222773413);
  const ci = intervals(sorted,average(row),jack.acceleration);
  close(ci.adjusted[0],.06720951061451273);
  close(ci.adjusted[1],.9960293184227503);
  close(ci.percentile[0],1.8);
  close(ci.percentile[1],10.2);
  close(ci.basic[0],-.2);
  close(ci.basic[1],8.2);
  close(ci.bca[0],2);
  close(ci.bca[1],12.4);
});

test('symmetric estimates agree, undefined BCa never produces spurious limits',()=>{
  const ci = intervals([1,2,3,4,5],3,0);
  ci.bca.forEach((v,i) => close(v,ci.percentile[i]));
  const jack = jackknife([1,1,1],'Mean');
  assert.equal(jack.acceleration,null);
  assert.equal(intervals([1,1,1],1,jack.acceleration).bca,null);
  assert.equal(intervals([1,2,3],4,0).bca,null);
});
