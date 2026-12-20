import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {describe,inverseECDF} from '../src/js/descriptive.js';

const waits = readFileSync(new URL('../src/data/geyser.csv',import.meta.url),'utf8')
  .trim().split(/\r?\n/).slice(1).map(row=>Number(row.split(',')[0])).sort((a,b)=>a-b);

test('Old Faithful center, spread and ECDF agree with independent summaries',()=>{
  const s = describe(waits);
  assert.deepEqual([s.n,s.median,s.modes,s.peak,s.range,s.q1,s.q3,s.iqr,s.mad],
    [299,76,[78],17,65,59,83,24,10]);
  assert.ok(Math.abs(s.variance-192.94110120985)<1e-9);
  assert.ok(Math.abs(s.sd-13.89032401385)<1e-9);
  assert.ok(Math.abs(s.cv-.19208245676)<1e-9);
  assert.equal(waits.filter(t=>t<=78).length,178);
  assert.equal(inverseECDF(waits,.9),88);
  assert.equal(waits.filter(t=>t<=88).length,272);
  const reduced = describe(waits.slice(0,-1));
  assert.deepEqual([reduced.range,reduced.q1,reduced.median,reduced.q3,reduced.mad],[55,59,76,83,10]);
});

test('empirical inverse respects ties and differs from midpoint median',()=>{
  const values = [2,2,6,6];
  assert.equal(inverseECDF(values,.5),2);
  assert.equal(inverseECDF(values,.51),6);
  assert.equal(inverseECDF(values,1),6);
  assert.equal(describe(values).median,4);
  assert.deepEqual(describe(values).modes,[2,6]);
});
