import test from 'node:test';
import assert from 'node:assert/strict';
import {binomial,beta,coinRuns,fractionSpread} from '../src/js/probability.js';
import {cutoff,gaussian,studentDensity} from '../src/js/sampling.js';

test('five pups, two reference distributions',()=>{
  const tail=p=>binomial(5,p).slice(4).reduce((a,b)=>a+b);
  assert.equal(tail(.5),6/32);
  assert.ok(Math.abs(tail(.8)-.73728)<1e-12);
});

test('central probability cutoffs including smallest supported df',()=>{
  assert.equal(cutoff(gaussian,.95).toFixed(5),'1.95996');
  assert.equal(cutoff(studentDensity(4),.95).toFixed(5),'2.77645');
  assert.equal(cutoff(studentDensity(3),.99).toFixed(5),'5.84091');
});

test('uniform prior and four females in five give Beta(5,2)',()=>{
  const pdf=beta(1+4,1+1);
  assert.equal(pdf(.5),30/32);
  let mass=0,mean=0;
  for(let i=0;i<10000;i++) {
    const p=(i+.5)/10000;
    mass+=pdf(p)/10000;
    mean+=p*pdf(p)/10000;
  }
  assert.ok(Math.abs(mass-1)<1e-7);
  assert.ok(Math.abs(mean-5/7)<1e-7);
});

test('fairness at a fixed fifth flip counts both directions',()=>{
  const p=binomial(5,.5);
  assert.equal(p[0]+p[5],2/32);
  assert.equal(p[0]+p[1]+p[4]+p[5],12/32);
});

test('constructed litter has distinct equal-odds and empirical reference counts',()=>{
  const p=binomial(28,.5);
  const tail=p.slice(19).reduce((a,b)=>a+b);
  assert.equal(p[19],6906900/2**28);
  assert.equal((tail*100).toFixed(2),'4.36');
  assert.equal((tail*200).toFixed(2),'8.72');
  assert.ok(tail+p[18]>.05);
  for(const k of [0,14,19,28]){
    const mean=binomial(28,k/28).reduce((s,v,i)=>s+i*v,0);
    assert.ok(Math.abs(mean-k)<1e-10);
  }
});

test('changing the comparison count preserves the original and hidden coin histories',()=>{
  const rows=[[1,1]];
  const flips=[.1,.1,.9,.9];
  const visible=coinRuns(rows,3,2,()=>flips.shift());
  assert.deepEqual(visible,[[1,1],[1,2],[0,0]]);
  assert.equal(fractionSpread(visible,2).observed,.5);
  assert.equal(fractionSpread(coinRuns(rows,1,2),2).observed,null);
  rows[0].push(2);
  assert.deepEqual(coinRuns(rows,3,3,()=>.9),[[1,1,2],[1,2,2],[0,0,0]]);
});

test('quadrupling the run length halves the theoretical standard error',()=>{
  const rows=[Array(400).fill(0)];
  assert.deepEqual(fractionSpread(rows,0),{model:null,observed:null});
  assert.equal(fractionSpread(rows,100).model,.05);
  assert.equal(fractionSpread(rows,400).model,.025);
});

test('two or more failures exclude exactly zero and one failure',()=>{
  const tail=binomial(10,.1).slice(2).reduce((a,b)=>a+b);
  assert.ok(Math.abs(tail-(1-.9**10-10*.1*.9**9))<1e-12);
});

test('one litter count, its upper tail and both symmetric extremes',()=>{
  const mass=binomial(28,.5);
  // Count sequences with 0 through 9 males by choosing male positions.
  let ways=1, sum=1;
  for(let k=1;k<=9;k++){
    ways=ways*(29-k)/k;
    sum+=ways;
  }
  assert.equal(mass[19],ways/2**28);
  const upper=mass.slice(19).reduce((a,b)=>a+b);
  assert.equal(upper,sum/2**28);
  assert.deepEqual([mass[19],upper,2*upper].map(p=>(100*p).toFixed(2)),['2.57','4.36','8.72']);
});
