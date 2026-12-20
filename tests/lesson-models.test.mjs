import test from 'node:test';
import assert from 'node:assert/strict';
import {binomial,beta} from '../src/js/probability.js';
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
