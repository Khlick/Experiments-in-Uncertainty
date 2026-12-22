import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {suggestedWidths,estimateBars,empiricalSD,perturb} from '../src/js/binning.js';

test('Old Faithful bin suggestions use the full record',()=>{
  const waits=readFileSync(new URL('../src/data/geyser.csv',import.meta.url),'utf8')
    .trim().split(/\r?\n/).slice(1).map(row=>Number(row.split(',')[0]));
  const widths=suggestedWidths(waits);
  assert.deepEqual(Object.values(widths).map(v=>v.toFixed(2)),['6.50','7.27','7.18']);
});
test('ordinary median counts sit on their data values even across a gap',()=>{
  const {bars,lo,hi}=estimateBars([1,1,2,8], [1,8], [1,1,2,3,8]);
  assert.deepEqual(bars.map(b=>[b.center,b.width,b.count]),[[1,1,2],[2,1,1],[8,1,1]]);
  assert.ok(lo<.5 && hi>8.5);
});
test('Sturges grouping counts both edges and handles identical estimates',()=>{
  const data=Array.from({length:1000},(_,i)=>i/999);
  const {bars}=estimateBars(data,[-1,2]);
  assert.equal(bars.length,11);
  assert.equal(bars.reduce((s,b)=>s+b.count,0),1000);
  assert.equal(estimateBars([20,20],[19,21]).bars[0].count,2);
  assert.equal(estimateBars([],[0,1]).bars.length,0);
});
test('noise is applied to individual picks, preserves originals and scales with units',()=>{
  const picks=[4,4,2],z=[-2,1,0];
  assert.equal(empiricalSD([2,6]),2);
  assert.deepEqual(perturb(picks,z,.5),[2,3,4.5]);
  assert.deepEqual(perturb(picks,z,0),[2,4,4]);
  assert.deepEqual(picks,[4,4,2]);
  assert.deepEqual(perturb(picks.map(x=>60*x),z,30),[120,180,270]);
});
