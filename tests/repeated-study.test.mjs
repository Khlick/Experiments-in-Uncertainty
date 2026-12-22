import test from 'node:test';
import assert from 'node:assert/strict';
import {coverageRates,accuracy,estimateStudy,resampleStudy,endpointLimit,interval,experiments} from '../src/js/repeated-study.js';
import {parts} from '../src/js/contents.js';
import {existsSync} from 'node:fs';

test('all index subjects have compact labels and working page paths',()=>{
  for(const chapter of parts.flatMap(part=>part.chapters)){
    for(const lesson of chapter.lessons){
      assert.ok(lesson.title&&!lesson.title.includes('?'));
      assert.ok(existsSync(new URL('../'+lesson.href,import.meta.url)),lesson.href);
    }
  }
});

test('empirical RMSE includes systematic error and scatter',()=>{
  const {bias,se,rmse}=accuracy([1,3,5],2);
  assert.equal(bias,1);
  assert.ok(Math.abs(se**2-8/3)<1e-12);
  assert.ok(Math.abs(rmse**2-11/3)<1e-12);
  assert.equal(estimateStudy([1,3,5],false),3);
  assert.equal(resampleStudy([1,3,5],false,()=>.99),5);
});
test('exact enumeration of bootstrap maxima retains the largest value in 19 of 27 draws',()=>{
  const data=[.2,.3,.8],values=[];
  for(let i=0;i<27;i++){
    let j=i;
    values.push(resampleStudy(data,true,()=>{const u=j%3/3;j=Math.floor(j/3);return u;}));
  }
  assert.equal(values.filter(v=>v===.8).length,19);
  assert.equal(interval(values.sort(),95)[1],.8);
  for(const n of [5,20,100]) for(const level of [80,90,95]){
    const threshold=(1-level/100)**(1/n);
    assert.ok(Math.abs(endpointLimit(threshold,n,level)-1)<1e-12);
    assert.ok(endpointLimit(threshold-.001,n,level)<1);
  }
});
test('Cauchy density has half its mass within one unit of its center',()=>{
  let p=0;
  for(let i=0;i<10000;i++) p+=experiments.cauchy.pdf((i+.5)/5000-1)/5000;
  assert.ok(Math.abs(p-.5)<1e-8);
});

test('endpoint coverage divides captured studies by all studies at each level',()=>{
  const studies=Array.from({length:1000},(_,i)=>({
    value:((i+.5)/1000)**(1/20),covered:[]
  }));
  for(const level of [80,90,95]){
    assert.deepEqual(coverageRates(studies,20,level),{hits:0,rate:0,endpointRate:level/100});
  }
});
