import test from 'node:test';
import assert from 'node:assert/strict';
import {screeningModel,predictiveCounts,positiveShare,maizeUpdate,maize} from '../src/js/bayes-model.js';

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

test('Wisconsin antigen presets reconstruct all eight Table 2 counts',()=>{
  for(const [key,tp,fn,fp,tn] of [['symptoms',32,8,2,185],['none',7,10,14,840]]){
    const m=screeningModel(key);
    assert.deepEqual([m.hit,m.cases-m.hit,m.falseAlarm,m.others-m.falseAlarm].map(Math.round),[tp,fn,fp,tn]);
    assert.ok(Math.abs(m.ppv-tp/(tp+fp))<1e-12);
  }
});
test('Screening scenarios include impossible conditioning events',()=>{
  assert.equal(screeningModel('none',{specificity:1,prevalence:0}).ppv,null);
  assert.equal(screeningModel('none',{specificity:1}).ppv,1);
  assert.equal(screeningModel('symptoms',{sensitivity:0}).ppv,0);
  assert.equal(screeningModel('symptoms',{prevalence:1}).ppv,1);
});
test('Beta-binomial prediction agrees with uniform counts and independent SciPy tail',()=>{
  for(const mass of predictiveCounts(28,1,1)) assert.ok(Math.abs(mass-1/29)<1e-12);
  const tail=predictiveCounts(28,20,10).slice(19).reduce((a,b)=>a+b);
  assert.ok(Math.abs(tail-.5374462073675106)<1e-12);
  for(const [n,a,b] of [[1,1,2],[50,70,20],[50,1,51],[50,51,1]]){
    const mean=predictiveCounts(n,a,b).reduce((s,p,i)=>s+p*i,0);
    assert.ok(Math.abs(mean-n*a/(a+b))<1e-10);
  }
});
