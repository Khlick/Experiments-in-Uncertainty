import test from 'node:test';
import assert from 'node:assert/strict';
import {initialRod,advanceRod} from '../src/js/heat-steps.js';

test('one step reads all neighbors before replacing the profile',()=>{
  const start=initialRod(12,100);
  assert.equal(start.length,25);
  assert.deepEqual(advanceRod(start,12,false,.25).slice(11,14),[40,60,40]);
  assert.deepEqual(advanceRod(start,12,true,.25).slice(11,14),[40,100,40]);
  assert.deepEqual(advanceRod(start,12,false,.1).slice(11,14),[28,84,28]);
  assert.equal(start[12],100);
});
test('off-center pulse cools while a held source approaches two linear segments',()=>{
  for(const held of [false,true]){
    let row=initialRod(4,120);
    for(let i=0;i<5000;i++) row=advanceRod(row,4,held,.45,{0:{mode:"fixed",temp:20},24:{mode:"fixed",temp:20}});
    row.forEach((t,i)=>{
      const target=held?20+100*Math.min(i/4,(24-i)/20):20;
      assert.ok(Math.abs(t-target)<1e-8);
    });
  }
});

test('endpoint pulse conserves heat with insulation and loses heat to air',()=>{
  for(const i of [0,24]){
    const start=initialRod(i,100);
    const next=advanceRod(start,i,false,.25);
    assert.equal(next[i],60);
    assert.equal(next.reduce((s,t,j)=>s+(t-20)*(j===0||j===24?.5:1),0),40);
    assert.equal(advanceRod(start,i,false,.25,{[i]:{mode:'air'}})[i],56);
    assert.equal(advanceRod(start,i,true,.25)[i],100);
  }
});
