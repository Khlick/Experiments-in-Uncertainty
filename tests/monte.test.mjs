import test from 'node:test';
import assert from 'node:assert/strict';
import {averageTemp,hotChance,sampleTime,posterior,density,propose,diagnostics,summary} from '../src/js/monte-model.js';
import {trajectory} from '../src/js/thermal-model.js';

test('uniform and biased camera timing recover the same integrals',()=>{
  const n=20000;
  for(const q of [.1,.5,.8,.95]){
    const rows=Array.from({length:n},(_,i)=>sampleTime((i+.5)/n,q));
    const expected=g=>summary(rows.map(g)).mean;
    assert.ok(Math.abs(expected(r=>r.weight)-1)<1e-10);
    assert.ok(Math.abs(expected(r=>r.weight*r.T)-averageTemp)<1e-5);
    assert.ok(Math.abs(expected(r=>r.contribution)-hotChance)<1/n);
    if(q===.8) assert.ok(expected(r=>Number(r.event))>7*hotChance);
  }
});

test('Metropolis rule preserves density flow and repeats rejections',()=>{
  assert.equal(posterior.wins,13);
  assert.equal(posterior.mean,14/17);
  const up=propose(.5,.5,.75,.9);
  const down=propose(.75,.5,.25,.99);
  assert.equal(up.value,.75);
  assert.equal(down.value,.75);
  assert.ok(Math.abs(density(.5)*up.ratio-density(.75)*down.ratio)<1e-12);
  assert.equal(propose(.9,.5,.9,0).value,.9);
});

test('posterior walk approaches known mean, narrow steps show much stronger lag dependence',()=>{
  function simulate(width){
    let seed=98761,p=.4;
    const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
    return diagnostics(Array.from({length:21000},()=>p=propose(p,width,rand(),rand()).value).slice(1000));
  }
  const run=simulate(.25),slow=simulate(.005);
  assert.ok(Math.abs(run.mean-14/17)<.01);
  assert.ok(run.ess>slow.ess && run.se>0);
  assert.ok(slow.acf[30]>.8 && run.acf[30]<.1);
  assert.equal(diagnostics(Array(1000).fill(.5)).ess,undefined);
  assert.equal(diagnostics([]).mean,undefined);
});

test('each adaptive explanation matches its actual trials and accepted result',()=>{
  for(const row of trajectory(20,'RK4',.001).slice(1)){
    const accepted=row.trials.at(-1);
    assert.equal(accepted.next,row.T);
    assert.equal(accepted.h,row.h);
    assert.ok(row.trials.slice(0,-1).every(r=>r.error>.001));
    assert.equal(accepted.error,Math.abs(accepted.coarse-accepted.next)/15);
  }
});
