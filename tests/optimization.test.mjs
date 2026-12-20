import test from 'node:test';
import assert from 'node:assert/strict';
import {equation} from '../src/js/roots.js';
import {customObjective,golden,newtonMinimum,landscapes,search,deflection,lightest} from '../src/js/optimization-model.js';

test('golden search reuses evaluations and brackets the exact beam minimum',()=>{
  let count=0;
  const rows=golden(x=>{count++;return 27/x**3+x;},1,6,1e-6,50);
  assert.equal(count,rows.length+1);
  assert.ok(rows.every(r=>r.a<=3 && r.b>=3));
  assert.ok(Math.abs(rows.at(-1).x-3)<1e-6);
  assert.throws(()=>golden(Math.sin,2,1,1e-4,10));
});
test('Newton finds stationary points of different types',()=>{
  const last=(s,x)=>newtonMinimum(equation(s),x,1e-7,20).at(-1);
  assert.ok(Math.abs(last('27/x^3+x',2).x-3)<1e-6);
  assert.ok(last('0.25*x^4-x^2+0.2*x+2',0).c<0);
  assert.match(last('x^3',0).status,/Inconclusive/);
});
test('descent checks gradients and controls overshoot',()=>{
  for(const f of Object.values(landscapes)){
    const h=1e-6,[,a,b]=f(1,2);
    assert.ok(Math.abs((f(1+h,2)[0]-f(1-h,2)[0])/(2*h)-a)<1e-6);
    assert.ok(Math.abs((f(1,2+h)[0]-f(1,2-h)[0])/(2*h)-b)<1e-6);
    const rows=search(f,-2,1.8,'backtrack',.5,40);
    assert.ok(rows.every((r,i)=>!i||r.cost<=rows[i-1].cost));
  }
  assert.match(search(landscapes.valley,-2,1.8,'fixed',.17,40).at(-1).status,/leaves/);
});
test('the robust beam thickens, then loses feasibility',()=>{
  const nominal=lightest(.1,0),robust=lightest(.1,.1);
  assert.equal(nominal.b,1.92);
  assert.ok(robust.area>nominal.area);
  assert.ok(Math.abs(deflection(robust.b-.1,robust.h-.1)-.1)<1e-12);
  assert.equal(lightest(.03,0),null);
});

test('custom surface carries both partial derivatives',()=>{
  const f=customObjective('x*y + (y-1)^2 - sin(x)');
  assert.deepEqual(f(0,3),[4,2,4]);
  assert.throws(()=>equation('y+1'));
});
