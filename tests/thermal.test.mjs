import test from 'node:test';
import assert from 'node:assert/strict';
import {trajectory,step,exact,diffusion,centerExact} from '../src/js/thermal-model.js';

test('Euler crosses, sustains or amplifies deviations at the predicted thresholds',()=>{
  assert.equal(step(100,10,'Euler'),20);
  assert.equal(step(100,10,'Midpoint'),60);
  assert.equal(step(100,15,'Euler'),-20);
  assert.equal(step(step(100,20,'Euler'),20,'Euler'),100);
  assert.ok(step(100,25,'Euler') < -60);
});

test('fixed-step cooling has the expected global orders and stops at 60 s',()=>{
  for(const [method,ratio] of [['Euler',2],['Midpoint',4],['RK4',16]]){
    const error=h=>Math.abs(trajectory(h,method).at(-1).T-exact(60));
    assert.ok(Math.abs(error(.25)/error(.125)/ratio-1)<.05);
    assert.equal(trajectory(17,method).at(-1).t,60);
  }
});

test('step doubling retries and charges every rejected trial',()=>{
  for(const tol of [1,.01,.000001]){
    const rows=trajectory(20,'RK4',tol);
    assert.equal(rows.at(-1).t,60);
    assert.ok(rows[1].retries>0);
    for(const [i,row] of rows.entries()) if(i){
      assert.ok(row.error<=tol);
      assert.equal(row.calls-rows[i-1].calls,12*(1+row.retries));
    }
  }
});

test('fixed edges and smooth center converge under joint mesh refinement',()=>{
  for(const d of [1,2]){
    function error(n){
      const {frames,center}=diffusion(n,d,8/n**2);
      const last=frames.at(-1);
      last.forEach((v,k)=>{
        if(k%(n+1)===0||k%(n+1)===n||d===2&&(k<=n||k>=n*(n+1))) assert.equal(v,0);
      });
      return Math.abs(20+last[center]-centerExact(4,d));
    }
    assert.ok(error(16)<error(8)/3);
  }
});

test('alternating disturbance grows on the plate but stays bounded on the rod',()=>{
  const run=(d,h)=>diffusion(16,d,h,true).frames;
  assert.equal(run(1,.125).length,33);
  assert.ok(run(2,.125).length<33);
  assert.ok(run(2,.03125).every(frame=>frame.every(v=>v>=0&&v<=80.1)));
});
