import test from 'node:test';
import assert from 'node:assert/strict';
import {allocations} from '../src/js/study-budget.js';

test('budget planner matches exhaustive balanced allocation across all slider settings',()=>{
  for(let budget=360;budget<=1200;budget+=10){
    for(let cost=10;cost<=100;cost+=5){
      for(let sd=0;sd<=8;sd++){
        const plans=allocations(budget,sd,cost);
        let minimum=Infinity;
        for(let a=3;a<=12;a++){
          for(let m=10;m<=100;m++){
            if(a*cost+a*m<=budget) minimum=Math.min(minimum,(m*sd*sd+16)/(a*m));
          }
        }
        assert.ok(Math.abs(Math.min(...plans.map(d=>d.se**2))-minimum)<1e-10);
        for(const d of plans){
          assert.ok(d.spent<=budget);
          assert.ok(d.m===100 || d.spent+d.a>budget);
        }
      }
    }
  }
});

test('the example changes allocation when animals have no shared variation',()=>{
  for(const [sd,a,m,se] of [[6,7,14,'2.30'],[0,3,100,'0.23']]){
    const [best]=allocations(450,sd,50).sort((x,y)=>x.se-y.se);
    assert.deepEqual([best.a,best.m,best.se.toFixed(2)],[a,m,se]);
  }
});
