import test from 'node:test';
import assert from 'node:assert/strict';
import {N,fs,days,times,wave,signal,fft,ifft,band,amplitudes,periodogram,welch,background,sequence,resample,threshold,summarize} from '../src/js/spectrum-model.js';

const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-10,`${actual} vs ${expected}`);
test('FFT matches direct DFT, reconstructs phases and correctly scales DC and Nyquist',()=>{
  const y=signal({phase:Math.PI/2}).map((v,i)=>v+2+.1*(-1)**i);
  const F=fft(y),a=amplitudes(y),inv=ifft(F);
  for(const k of [0,1,8,24,40,256]){
    close(F.re[k],y.reduce((s,v,j)=>s+v*Math.cos(2*Math.PI*k*j/N),0));
    close(F.im[k],y.reduce((s,v,j)=>s-v*Math.sin(2*Math.PI*k*j/N),0));
  }
  close(a[0],2);close(a[N/2],.1);close(a[24],.32);
  y.forEach((v,i)=>close(inv.re[i],v));
  assert.throws(()=>fft([1,2,3]));
});

test('analytic IFFT retains daily modulation only with both sidebands',()=>{
  const envelope=times.map(t=>.35*(1+.9*wave(1,t-.25)));
  const data=times.map((t,i)=>envelope[i]*wave(3,t)+.65*wave(1,t));
  const full=band(data,f=>f>=2&&f<=4,true),solo=band(data,f=>f===3,true);
  times.forEach((t,i)=>{
    close(Math.hypot(full.re[i],full.im[i]),envelope[i]);
    close(Math.hypot(solo.re[i],solo.im[i]),.35);
    close(solo.im[i],.35*Math.sin(6*Math.PI*t));
  });
});

test('window correction recovers a bin-centered tone and Parseval power',()=>{
  const y=signal();
  for(const taper of [false,true]){
    const {gain,meanSquare,power,amplitude,w}=periodogram(y,taper);
    close(gain,taper ? .5:1);close(meanSquare,taper ? .375:1);
    close(amplitude[3*days],.32);
    close(power.reduce((a,b)=>a+b,0)*fs/N,y.reduce((s,v,i)=>s+(v*w[i])**2,0)/(N*meanSquare));
    close(power.reduce((a,b)=>a+b,0)*fs/N,(.65**2+.32**2+.14**2)/2);
  }
  const frames=welch(signal({frequency:3.125}),256,true,true);
  assert.deepEqual(frames.map(f=>f.start),[0,128,256]);
  assert.ok(frames[0].amplitude[12]<.32);
  frames.at(-1).average.forEach((v,k)=>close(v,frames.reduce((s,f)=>s+f.power[k],0)/3));
  assert.equal(welch(y,128,false,false).length,4);
});

test('block draws retain order across wraparound, with replacement',()=>{
  const r=resample([0,1,2,3,4,5],3,()=>.9);
  assert.deepEqual(r.starts,[5,5]);
  assert.deepEqual(r.values,[5,0,1,5,0,1]);
});

test('Mt. Fuji uses finite-simulation ranks, strict ties and maxima over the searched family',()=>{
  assert.equal(threshold(Array(98).fill(1),.01),null);
  const rows=Array.from({length:999},(_,i)=>[i+1,2*(i+1)]);
  const local=summarize(rows,[990,1981],.01,false),global=summarize(rows,[991,1981],.01,true);
  assert.equal(local[0].cutoff,990);
  assert.equal(local[0].pass,false);
  assert.equal(local[1].pass,true);
  assert.equal(local[1].p,.01);
  assert.equal(global[0].cutoff,1980);
  assert.equal(global[0].pass,false);
});

test('clean and noisy null floors use the same one-sided scale as the mixture',()=>{
  const observed=amplitudes(signal()).slice(1,65).map(v=>v<1e-12?0:v);
  const zero=amplitudes(background(0,.6)).slice(1,65);
  const clean=summarize(Array(999).fill(zero),observed,.01,false);
  assert.deepEqual(clean.flatMap((t,i)=>t.pass?[(i+1)/days]:[]),[1,3,5]);
  const random=sequence(2);
  const noise=background(.45,.6,random);
  const rows=Array.from({length:999},()=>amplitudes(resample(noise,8,random).values).slice(1,65));
  const noisy=amplitudes(signal().map((v,i)=>v+noise[i])).slice(1,65);
  const demo=summarize(rows,noisy,.01,false);
  assert.ok(demo.every(t=>t.cutoff>0));
  assert.deepEqual(demo.flatMap((t,i)=>t.pass?[(i+1)/days]:[]),[1,3,5]);
});

import {lagSpectrum,lagSignal} from '../src/js/autocorrelation.js';

test('The nonwrapping lag sum matches every DFT bin and preserves mean square',()=>{
  const z=background(1,0,sequence(42)).slice(0,120);
  for(const data of [Array(120).fill(2),z.slice(0,119),...['daily','mix','white','memory'].map(m=>lagSignal(m,z))]){
    const {bins,meanSquare,df}=lagSpectrum(data,24);
    bins.forEach(b=>close(b.fromLags,b.direct));
    close(df*bins.reduce((s,b)=>s+b.direct,0),meanSquare);
  }
  const {bins,df}=lagSpectrum(lagSignal('mix',z),24);
  close(bins[5].direct*df,.65**2/2);
  close(bins[15].direct*df,.32**2/2);
});

test('Welch cumulative power agrees across all window and overlap settings',()=>{
  const noise=background(.45,.5,sequence(12));
  const data=signal({frequency:3.125}).map((v,i)=>v+noise[i]);
  for(const length of [128,256,512]) for(const hann of [false,true]) for(const overlap of [false,true]){
    let total=0;
    welch(data,length,hann,overlap).forEach((frame,i)=>{
      total+=frame.weightedPower;
      close(total/(i+1),frame.average.reduce((s,v)=>s+v,0)*fs/length);
    });
  }
});

test('The seeded five-cycle peak passes the local test only',()=>{
  const random=sequence(2),raw=background(.45,.6,random);
  const observed=amplitudes(signal().map((v,i)=>v+raw[i])).slice(1,65);
  const rows=Array.from({length:999},()=>amplitudes(resample(raw,8,random).values).slice(1,65));
  const local=summarize(rows,observed,.01,false),global=summarize(rows,observed,.01,true);
  close(local[39].p,.005);
  close(global[39].p,.146);
  assert.ok(local[39].pass&&!global[39].pass);
  assert.ok(global.every((t,i)=>t.p>=local[i].p&&t.cutoff>=local[i].cutoff));
});
