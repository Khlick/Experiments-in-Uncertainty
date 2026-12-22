import test from 'node:test';
import assert from 'node:assert/strict';
import {measure,hours,size} from '../src/js/process-model.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,a+' vs '+b);
const bank=Array.from({length:size},(_,i)=>({
  noise:Array(hours+1).fill(0),offset:i%2?.6:-.6
}));

test('Drift averages over elapsed hours, including hour zero',()=>{
  for(let t=0;t<=120;t++){
    const m=measure(bank,'drift',47,t);
    near(m.timeMean,-.6+.005*t);
    near(m.timeTarget,m.timeMean);
    near(m.ensembleEstimate,-.6+.01*t);
    near(m.target,m.ensembleEstimate);
    assert.equal(m.trace[t],m.snapshot[47]);
  }
});

test('Balanced sensor offsets cancel across sensors and persist over time',()=>{
  for(let i=0;i<size;i++){
    const m=measure(bank,'offset',i,120);
    near(m.ensembleEstimate,0);
    near(m.timeMean,bank[i].offset);
    near(m.timeTarget,m.timeMean);
    near(m.target,0);
  }
});

test('One shared observation contributes to both means with different weights',()=>{
  const records=structuredClone(bank);
  records[4].noise[7]=.48;
  const m=measure(records,'noise',4,7);
  near(m.timeMean,.06);
  near(m.ensembleEstimate,.01);
  near(measure(records,'noise',4,6).timeMean,0);
  near(measure(records,'noise',4,8).ensembleEstimate,0);
  near(measure(records,'offset',4,7).trace[7],-.12);
  near(measure(records,'drift',4,7).trace[7],-.05);
});
