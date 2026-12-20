import test from 'node:test';
import assert from 'node:assert/strict';
import {chain,stiffness,loads,factor,solve,multiply,iterate,inner,residual,leastSquares,calibration} from '../src/js/linear-model.js';

const K=chain(stiffness);
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-11, `${x} vs ${y}`);

test('spring solution balances every node and both wall reactions',()=>{
  const u=solve(factor(K),loads);
  close(u[1],228/139);
  multiply(K,u).forEach((v,i)=>close(v,loads[i]));
  close(stiffness[0]*u[0]+stiffness[3]*u[2],4);
});

test('partial pivoting restores reversed equations and PA = LU',()=>{
  const A=K.slice().reverse();
  assert.match(factor(A,false).error,/Zero pivot/);
  const F=factor(A);
  F.order.forEach((row,i)=>A[row].forEach((v,j)=>close(inner(F.L[i],F.U.map(r=>r[j])),v)));
  const u=solve(F,loads.slice().reverse());
  multiply(K,u).forEach((v,i)=>close(v,loads[i]));
  assert.ok(factor([[1,2],[2,4]]).error);
});

test('both sweeps converge on the anchored chain',()=>{
  const end=seq=>iterate(K,loads,seq).at(-1).norm;
  assert.ok(end(true)<end(false) && end(false)<.01);
});

test('QR recovers the force and leaves only perpendicular error',()=>{
  const a=solve(factor(K),[0,1,0]), A=a.map(v=>[v]);
  close(leastSquares(A,a.map(v=>2*v))[0],2);
  const y=a.map((v,i)=>2*v+[.06,-.04,.08][i]);
  const fit=leastSquares(A,y);
  close(fit[0],2.03408315565032);
  close(inner(a,residual(A,fit,y)),0);
});

test('centering preserves slope at large offsets and flags repeated loads',()=>{
  const points=[1,2,3,4,5,6].map(t=>[1e12+t,2*t+3]);
  const {centered,normal}=calibration(points);
  close(centered[1],2);
  assert.ok(!normal || Math.abs(normal[1]-2)>.01);
  assert.equal(calibration([[2,1],[2,4]]).centered,null);
});
