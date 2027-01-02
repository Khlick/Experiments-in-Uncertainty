import test from 'node:test';
import assert from 'node:assert/strict';
import {comparison,familyCounts} from '../src/js/rod/flash-family.js';
import {field,summarize} from '../src/js/rod/field.js';
import {dark,response} from '../src/js/rod/physiology.js';
import {flash,stream} from '../src/js/rod/capture.js';
import {photonGuide} from '../src/js/rod/cascade.js';
import {discState} from '../src/js/rod/disc-state.js';

test('nested targeted flashes preserve previous sites and lifetimes, with one shared response',()=>{
  const options={mean:0,isolated:8,seed:717};
  let previous=[];
  for(const count of familyCounts){
    const patch=field({...options,count});
    assert.equal(patch.responding,1);
    assert.equal(patch.captures,count);
    const {signals,finish,ready}=summarize(patch);
    const trace=patch.select(8,finish);
    assert.deepEqual(trace.captures.slice(0,previous.length),previous);
    previous=trace.captures;
    assert.ok(ready>0&&ready<=finish);
    assert.deepEqual(signals[8],Float32Array.from(trace.frames,f=>f.suppression));
    const step=photonGuide(trace,count-1).find(s=>s.key==='current');
    if(count===300)assert.equal(step.id,'7rh9');
    const f=trace.frames.find(f=>f.time===step.time);
    assert.equal(f.suppression,Math.max(...trace.frames.map(f=>f.suppression)));
    const site=discState(f,trace,count-1);
    assert.equal(site.disc,trace.captures.at(-1).disc);
    assert.equal(site.c,f.cGMP[site.bin]);
  }
  for(const count of [0,1.5,301])assert.throws(()=>field({...options,count}));
});

// Bocchero & Pahlberg (2023), doi:10.1523/ENEURO.0390-23.2023.
// Approximate WT markers read from Fig. 4B (log axes), not raw records.
// Cangiano et al. (2012), PMC3476636 Fig. 5, 36 °C, voltage half-response.
// Mean over all trials including misses. Peak the mean trace, not vice versa.
test('mouse flash family compared with published normalized responses',()=>{
  const points=comparison;
  const cache=new Map();
  function peaks(mean){
    if(cache.has(mean))return cache.get(mean);
    const n=96,seed=4594,random=stream(1203);
    const current=new Float64Array(101),voltage=current.slice();
    for(const discs of flash(mean,n,seed).rods){
      const trace=response(discs,{seed:Math.floor(random()*2**32),duration:.5,summaryOnly:true});
      trace.frames.forEach((f,i)=>{
        current[i]+=f.suppression/dark.current/n;
        voltage[i]+=(dark.voltage-f.voltage)/n;
      });
    }
    const peak={current:Math.max(...current),voltage:Math.max(...voltage)};
    cache.set(mean,peak);
    return peak;
  }
  const rows=points.map(([dose,observed])=>({dose,observed,model:peaks(dose).current}));
  const rmse=Math.sqrt(rows.reduce((a,r)=>a+(r.observed-r.model)**2,0)/rows.length);
  const halfVoltage=peaks(10.6).voltage/peaks(300).voltage;
  rows.forEach(({model},i)=>assert.equal(+model.toFixed(2),points[i][2]));
  assert.equal(+halfVoltage.toFixed(2),.56);
  assert.equal(+peaks(15.6).current.toFixed(2),.41);
  console.table(rows);
  console.log({rmse,halfVoltage,at15:peaks(15.6).current,at20:peaks(19.8).current});
  // Regression tolerances for this teaching model, not statistical tests.
  assert.ok(rmse<.1);
  assert.ok(Math.abs(halfVoltage-.5)<.12);
  assert.ok(rows.every((r,i)=>r.model<=1&&(!i||r.model>rows[i-1].model)));
});

// Out-of-range stress check. In Fig. 4A the brightest example reaches
// half recovery near 0.45 s. Document the slower model, do not fit to one rod.
test('bright-flash recovery discrepancy is reproducible',()=>{
  const n=12,mean=new Float64Array(201);
  // Independent Poisson counts add. Each field stays within the 300 R* UI limit.
  const a=flash(275,n,32765),b=flash(275,n,7567);
  for(let i=0;i<n;i++){
    const trace=response([...a.rods[i],...b.rods[i]],{summaryOnly:true,duration:1,seed:2681+i});
    trace.frames.forEach((f,j)=>mean[j]+=f.suppression/n);
  }
  const half=Math.max(...mean)/2;
  const ms=5*mean.findLastIndex(v=>v>=half);
  assert.ok(ms>=610&&ms<=625);
});
