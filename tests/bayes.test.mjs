import test from 'node:test';
import assert from 'node:assert/strict';
import {positiveShare,maizeUpdate,maize} from '../src/js/bayes-model.js';

test('positive predictive value uses both sources of a match',()=>{
  assert.ok(Math.abs(positiveShare(.001,.99,.01)-99/1098)<1e-12);
  assert.ok(Math.abs(positiveShare(1/12000000,1,1/12000000)-.5)<1e-7);
  assert.equal(positiveShare(.001,.99,0),1);
  assert.ok(Math.abs(positiveShare(.0001,1,.0001)-10000/19999)<1e-12);
});
test('Darwin early heights and sign likelihood',()=>{
  assert.equal(maize.reduce((s,r)=>s+r[1],0),302.875);
  assert.equal(maize.reduce((s,r)=>s+r[2],0),263.625);
  const result=maizeUpdate(15,1);
  assert.equal(result.wins,13);
  assert.equal(result.mean,14/17);
  assert.equal(result.above,1-137/65536);
  // Integrated Beta(14,3) density
  const F=x=>120*x**14-224*x**15+105*x**16;
  assert.ok(Math.abs(F(result.low)-.025)<1e-10);
  assert.ok(Math.abs(F(result.high)-.975)<1e-10);
  assert.equal(maizeUpdate(2,1).above,.5);
  assert.equal(maizeUpdate(0,20).mean,.5);
});
