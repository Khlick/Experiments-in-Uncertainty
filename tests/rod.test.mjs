import test from 'node:test';
import {discState,period,thickness,gap,clearance} from '../src/js/rod/disc-state.js';

test('disc cutaway uses the recorded capture, axial field and shared channel law',()=>{
  assert.equal(period*720,24000);
  assert.equal(thickness+gap,period);
  assert.equal(clearance,25);
  const trace=response([0,14,15,719],{baseline:.4,seed:24});
  for(const frame of trace.frames){
    const states=trace.captures.map((hit,i)=>discState(frame,trace,i));
    assert.deepEqual(states.map(s=>s.bin),[0,0,1,47]);
    for(const [i,s] of states.entries()){
      assert.equal(s.active,frame.time>=0&&frame.time<trace.captures[i].off);
      const prior=trace.frames[Math.round((frame.time+.4)*200)-1];
      assert.equal(s.releasing,Boolean(prior&&prior.cascade[i].bound>s.bound));
      assert.equal(s.c,frame.cGMP[s.bin]);
      assert.equal(s.calcium,frame.calcium[s.bin]);
      assert.ok(Math.abs(s.single+2*s.double-s.bound)<1e-10);
      const expected=(s.c/3.5)**3*(8000+3.5**3)/(8000+s.c**3);
      assert.ok(Math.abs(s.conductance-expected)<1e-10);
    }
    assert.equal(states[0].conductance,states[1].conductance);
  }
  assert.throws(()=>discState(trace.frames[0],trace,4),RangeError);
});

test('a miss has no molecular activity and preserves dark conductance',()=>{
  const trace=response([],{baseline:.4});
  for(const f of trace.frames){
    const s=discState(f,trace);
    assert.ok(!s.hit&&!s.active&&!s.bound);
    assert.ok(Math.abs(s.conductance-1)<1e-10);
  }
});
import {field,summarize,rodCount} from '../src/js/rod/field.js';

test('each retinal time course matches its rod during replay and reselection',()=>{
  const options={mean:.3,seed:450};
  const patch=field(options);
  const {signals,finish,ready}=summarize(field(options));
  assert.equal(signals.length,rodCount);
  assert.equal(signals.filter(Boolean).length,patch.responding);
  const original=patch.select(7,finish);
  assert.equal(original.frames[0].time,-.4);
  assert.ok(ready>0&&ready<=finish);
  for(const [i,signal] of signals.entries()){
    if(!signal)continue;
    const trace=patch.select(i,finish);
    assert.deepEqual(trace.captures.map(c=>c.disc),patch.rods[i]);
    assert.deepEqual(signal,Float32Array.from(trace.frames.slice(0,signal.length),f=>f.suppression));
  }
  const silent=patch.select(signals.indexOf(null),finish);
  assert.ok(silent.frames.every(f=>Math.abs(f.suppression)<1e-10));
  assert.deepEqual(patch.select(7,finish),original);
});

test('a targeted flash only activates the selected rod',()=>{
  const patch=field({isolated:31,mean:0,seed:6});
  assert.equal(patch.captures,1);
  assert.equal(patch.responding,1);
  assert.equal(patch.select(31).captures.length,1);
  assert.equal(patch.select(7).captures.length,0);
});
import assert from 'node:assert/strict';
import {flash,strengths} from '../src/js/rod/capture.js';
import {response,gating,dark} from '../src/js/rod/physiology.js';
import {trial,singlePhoton,recoveryTime} from '../src/js/rod/trial.js';
import {sequence} from '../src/js/sequence.js';

const peak=f=>Math.max(...f.map(r=>r.suppression));
const fixed={variable:false};
const one=response([360],fixed);

test('pre-flash ribbon activity leaves the post-flash electrical trace unchanged',()=>{
  const options={seed:25,baseline:.4};
  const run=response([360],options),plain=response([360],{seed:25});
  assert.equal(run.frames[0].time,-.4);
  assert.equal(run.frames[80].time,0);
  for(const f of run.frames.slice(0,80)){
    assert.equal(f.voltage,dark.voltage);
    assert.equal(f.rate,dark.release);
    assert.equal(f.suppression,0);
    assert.equal(f.cascade[0].active,false);
  }
  assert.ok(run.bursts.some(b=>b.time<0)&&run.bursts.some(b=>b.time>0));
  assert.deepEqual(run.bursts,response([360],options).bursts);
  assert.deepEqual(run.frames.slice(80),plain.frames);
  assert.equal(recoveryTime(run),recoveryTime(plain));
  assert.throws(()=>response([360],{baseline:-.4}));
});

test('Poisson counts, occupied rods and silent flashes are distinct',()=>{
  assert.equal(flash(0).captures,0);
  for(const mean of strengths){
    const n=30000;
    const {rods,captures,responding}=flash(mean,n,830);
    const p=1-Math.exp(-mean);
    const variance=rods.reduce((sum,r)=>sum+(r.length-mean)**2,0)/n;
    assert.ok(Math.abs(captures/n-mean)<6*Math.sqrt(mean/n));
    assert.ok(Math.abs(variance-mean)<6*Math.sqrt((mean+2*mean**2)/n));
    assert.ok(Math.abs(responding-n*p)<1+6*Math.sqrt(n*p*(1-p)));
    assert.ok(rods.every(row=>row.every(d=>d>=0&&d<720)));
  }
  for(const invalid of [-1,NaN,301])assert.throws(()=>flash(invalid));
});

test('replay preserves both failures and multiple captures irrespective of selection order',()=>{
  const t=trial(1);
  const i=t.rods.findIndex(r=>r.length>1);
  const original=t.select(i);
  assert.deepEqual(original.captures.map(r=>r.disc),t.rods[i]);
  assert.equal(peak(t.select(t.rods.findIndex(r=>!r.length)).frames),0);
  assert.deepEqual(t.select(i),original);
  assert.equal(singlePhoton().captures.length,1);
});

test('stationary darkness, small CNG open fraction and clustered ribbon output',()=>{
  const {frames,bursts}=response([],{duration:120,bins:4});
  assert.ok(frames.every(r=>r.inward===13.9&&r.voltage===-40&&r.rate===11));
  assert.equal(gating(0),0);
  assert.equal(gating(20),.5);
  assert.ok(gating(3.5)>0&&gating(3.5)<.01);
  assert.ok(bursts.every(b=>b.count===17));
  assert.ok(Math.abs(bursts.length*17/120-11)<2);
});

test('PDE activity is local, spreads through cGMP, and terminates after R*',()=>{
  const f=one.frames[12];
  assert.ok(!f.cascade[0].active&&f.pde[24]>0);
  assert.ok(f.pde[23]===0&&f.cGMP[24]<f.cGMP[23]&&f.cGMP[23]<f.cGMP[0]);
  assert.ok(f.calcium[24]<dark.calcium&&f.terminalCalcium<1);
  const {single,double,bound}=f.cascade[0];
  assert.ok(bound>1&&Math.abs(single+2*double-bound)<1e-10);
  const mirror=response([359],fixed).frames[12];
  assert.deepEqual(mirror.cGMP,f.cGMP.slice().reverse());
  assert.ok(recoveryTime(one)>.14&&recoveryTime(one)<2);
  assert.equal(recoveryTime(response([360],{duration:.05})),null);
});

test('step and grid refinement preserve the response, invalid inputs rejected',()=>{
  for(const [step,bins] of [[.00025,48],[.000125,96]]){
    const {frames}=response([360],{...fixed,step,bins});
    assert.ok(Math.abs(peak(frames)-peak(one.frames))<.005);
    assert.ok(frames.every((f,i)=>Math.abs(f.suppression-one.frames[i].suppression)<.015));
  }
  assert.throws(()=>response([720]));
  assert.throws(()=>response([1],{bins:200}));
});

test('more captures increase peak suppression sublinearly without negative concentrations',()=>{
  let last=0;
  for(const n of [1,3,10,30,100]){
    const {frames}=response(Array.from({length:n},(_,i)=>Math.floor(720*(i+.5)/n)),fixed);
    const p=peak(frames);
    assert.ok(p>last&&p<dark.current);
    assert.ok(frames.every(f=>f.inward>=0&&f.rate>=0&&f.cGMP.every(c=>c>0)&&f.calcium.every(c=>c>0)));
    last=p;
  }
  assert.ok(peak(response(Array(10).fill(360),fixed).frames)<10*peak(one.frames));
});

test('mean single-photon waveform meets mouse recording calibration targets',()=>{
  const rng=sequence(94316),n=100;
  const current=[],voltage=[],release=[];
  for(let i=0;i<n;i++){
    const {frames}=response([Math.floor(720*rng())],{seed:Math.floor(rng()*2**32),duration:.65});
    frames.forEach((r,j)=>{
      current[j]=(current[j]??0)+r.suppression/n;
      voltage[j]=(voltage[j]??0)+(dark.voltage-r.voltage)/n;
      release[j]=(release[j]??0)+(dark.release-r.rate)/n;
    });
  }
  const time=a=>a.indexOf(Math.max(...a))*5;
  assert.ok(Math.max(...current)>.45&&Math.max(...current)<.65);
  assert.ok(time(current)>=110&&time(current)<=145);
  assert.ok(Math.max(...voltage)>2&&Math.max(...voltage)<3);
  assert.ok(time(voltage)>time(current)&&time(voltage)<200);
  assert.ok(time(release)>=time(voltage)&&Math.max(...release)>0);
  const tau=200/Math.log(current[80]/current[120]);
  assert.ok(tau>170&&tau<240);
});
