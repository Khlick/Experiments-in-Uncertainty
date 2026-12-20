import test from 'node:test';
import assert from 'node:assert/strict';
import {position,velocity,turn,distance,record,interpolate,slope,panels,eligible} from '../src/js/calculus.js';

const near=(x,y,tol=1e-9)=>assert.ok(Math.abs(x-y)<tol,x+' vs '+y);
const sum=blocks=>blocks.reduce((v,b)=>v+b.area,0);
test('the trip reverses and returns to zero',()=>{
  near(velocity(turn),0);
  near(position(6),0);
  near(distance(6),640/27);
  near(distance(3),11.7);
});
test('all fits reproduce uneven noisy knots and reject duplicate times',()=>{
  const data=record(8,true,.2);
  assert.deepEqual(record(8,true,.2),data);
  for(const method of ['linear','poly','spline','pchip']){
    const f=interpolate(data,method);
    for(const [x,y] of data) near(f(x),y);
    assert.throws(()=>interpolate([[0,1],[0,2]],method),RangeError);
  }
  near(interpolate(record(6,false,0),'linear')(3.5),11.45);
  near(interpolate(record(3,true,0),'poly')(3.5),11.8125);
});
test('natural end curvature and monotone cubic slopes',()=>{
  const d=[[0,0],[1,1],[2,0]];
  near(interpolate(d,'spline')(.5),.6875);
  near(interpolate(d,'pchip')(.5),.75);
  const f=interpolate([[0,0],[1,1],[2,1],[4,3]],'pchip');
  for(let i=100;i<=200;i++) near(f(i/100),1);
});
test('centered uneven derivative is exact for a quadratic and ends use one side',()=>{
  const d=[[0,0],[1,1],[4,16]];
  near(slope(d,1,'central'),2);
  near(slope(d,0,'backward'),1);
  near(slope(d,2,'forward'),5);
  near(slope(record(6,false,0),3,'central'),.8);
});
test('quadrature respects panel restrictions and polynomial exactness',()=>{
  const data=record(6,false,0).map(([t])=>[t,t**3]);
  for(const rule of ['simpson','three']){
    near(sum(panels(data,rule)),324);
    assert.ok(!eligible(record(6,true,0),rule));
    assert.throws(()=>panels(data.slice(1),rule),RangeError);
    near(sum(panels(record(6,false,0).map(([t])=>[t,velocity(t)]),rule)),0);
  }
  near(sum(panels(record(18,false,0).map(([t])=>[t,Math.abs(velocity(t))]),'simpson')),640/27);
  const rates=[[0,0],[1,1],[3,3]];
  near(sum(panels(rates,'left')),2);
  near(sum(panels(rates,'right')),7);
  near(sum(panels(rates,'mid',t=>t)),4.5);
  near(sum(panels(rates,'trap')),4.5);
});
