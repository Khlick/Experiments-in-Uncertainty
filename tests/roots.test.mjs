import test from 'node:test';
import assert from 'node:assert/strict';
import {examples,solve,basin,equation} from '../src/js/roots.js';

test('expression parser handles precedence, products and chain rule',()=>{
  assert.deepEqual(equation('-x^2+3*x')(2),[2,-1]);
  assert.deepEqual(equation('(x+1)^3')(2),[27,27]);
  assert.deepEqual(equation('exp(-x)-x')(0),[1,-2]);
  assert.deepEqual(equation('sqrt(x)+log(x)')(1),[1,1.5]);
  assert.throws(()=>equation('2x'));
  assert.throws(()=>equation('x+'));
  assert.throws(()=>equation('x.constructor(1)'));
});
test('three methods find the robot turnaround',()=>{
  const f=equation(examples[0][1]);
  for(const method of ['bisect','newton','secant']){
    const {rows}=solve(f,method,2,5);
    assert.ok(Math.abs(rows.at(-1).x-10/3)<1e-6);
    assert.ok(Math.abs(rows.at(-1).y)<1e-6);
    if(method==='bisect') rows.forEach(({x,width},i)=>{
      assert.equal(width,1.5/2**i);
      assert.ok(Math.abs(x-10/3)<=width);
    });
  }
});
test('termination distinguishes missing brackets, cycles and false convergence',()=>{
  const run=(i,method,options)=>{
    const [,source,a,b]=examples[i];
    return solve(equation(source),method,a,b,options);
  };
  assert.match(run(4,'bisect').status,/sign change/);
  assert.match(run(5,'newton').status,/cycle/);
  assert.match(run(6,'newton').status,/tangent/);
  assert.match(run(8,'secant').status,/secant/);
  assert.match(run(7,'newton',{rule:'step',tol:.01}).status,/Step test only/);
  assert.match(run(0,'newton',{limit:1}).status,/limit/);
  assert.equal(solve(equation('x-1'),'bisect',3,1).rows[0].x,1);
});
test('Newton destinations can differ from the nearest root',()=>{
  assert.equal(basin(.45).root,-1);
  assert.equal(basin(-.45).root,1);
  assert.equal(basin(.1).root,0);
});
