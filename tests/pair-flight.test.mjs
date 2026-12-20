import test from 'node:test';
import assert from 'node:assert/strict';
import {pairDraw,flight} from '../src/js/pair-flight.js';

const points=[[1,3],[2,6],[3,8],[4,11]];
test('permutations keep x fixed and use each y once, bootstrap copies whole rows',()=>{
  const [nullDraw,effect]=pairDraw(points,()=>0);
  assert.deepEqual(nullDraw.rows,[[1,6],[2,8],[3,11],[4,3]]);
  assert.deepEqual(effect.indices,[0,0,0,0]);
  assert.deepEqual(effect.rows,points.map(()=>points[0]));
});
test('only defined statistics drop and land in the indicated bin',()=>{
  const [draw,effect]=pairDraw(points,()=>0);
  const render=flight(points,{...draw,value:1.25},false,'slope',[145,190],0);
  assert.match(render(.8),/slope = 1.25/);
  assert.match(render(.999),/cx="14[45].*cy="18/);
  const omitted=flight(points,{...effect,value:null},true,'slope',null,0);
  assert.match(omitted(.96),/Undefined/);
});
