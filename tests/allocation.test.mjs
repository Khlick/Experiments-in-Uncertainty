import test from 'node:test';
import assert from 'node:assert/strict';
import {lots,experiment,assign,sequence} from '../src/js/allocation.js';

test('a lot difference can masquerade as a treatment effect',()=>{
  assert.equal(experiment(lots,6,0).difference,6);
  assert.equal(experiment(lots,6,-2).difference,4);
  assert.equal(experiment(lots.map(()=>1),6,0).difference,null);
});

test('blocked allocation removes the lot shift and preserves the direct effect',()=>{
  for (let i=0;i<20;i++) {
    const plan = assign(true);
    assert.equal(assign(false).filter(Boolean).length,6);
    const a = experiment(plan,0,0);
    assert.deepEqual(a.share,[.5,.5]);
    assert.ok(Math.abs(experiment(plan,10,-3).difference-a.difference+3)<1e-10);
  }
});

test('counterbalancing cancels period effects but can leave carryover',()=>{
  assert.equal(sequence(lots.map(()=>0),3,0).contrast,3);
  assert.equal(sequence(assign(false),3,0).contrast,0);
  assert.equal(sequence(assign(false),3,2).contrast,-1);
});
