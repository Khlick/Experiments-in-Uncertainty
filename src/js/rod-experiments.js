import {band,sequence} from './spectrum-model.js';
import {noise,rate,rodPower,pulse,detector} from './rod-model.js';

export const edges = [0,1,3,5,10];
export function components(seed) {
  const base = noise(2048,.32,.88,seed);
  const pieces = edges.slice(1).map((hi,i) =>
    band(base,f=>f>edges[i] && f<=hi).re);
  return {pieces,background:noise(2048,.16,0,seed+101),control:noise(2048,.16,0,seed+201)};
}

export function equalize({pieces,background,control},gains) {
  const dark = background.map((v,j)=>pieces.reduce((sum,row,i)=>sum+row[j]*gains[i],v));
  const power = data => rodPower(data,256,true,true).psd.slice(0,41);
  const total = power(dark), floor = power(control);
  const difference = total.map((v,i)=>v-floor[i]);
  return {dark,control,total,floor,difference};
}

// Each flash is a complete two-second record. The count is simulation truth.
export function flashes(seed,lambda) {
  const random=sequence(seed);
  return Array.from({length:80},(_,i)=>{
    let probability=1, count=-1;
    do { probability*=random(); count++; } while(probability>Math.exp(-lambda));
    const trace=noise(128,.24,.75,seed+503*(i+1)).map((v,j)=>v+count*.65*pulse(j/rate-.25));
    return {trace,count,amplitude:detector(trace,'template')};
  });
}

export function resampleFlashes(rows,random) {
  const indices=rows.map(()=>Math.floor(random()*rows.length));
  const mean=rows[0].trace.map((_,j)=>indices.reduce((s,i)=>s+rows[i].trace[j],0)/indices.length);
  return {indices,mean,amplitude:detector(mean,'template')};
}

// Stationary AR(1) innovations have equal variance after correcting sample zero.
export function whitenedFit(trace,rho) {
  const transform=(v,i,a)=>i?v-rho*a[i-1]:Math.sqrt(1-rho*rho)*v;
  const template=trace.map((_,i)=>pulse(i/rate-.25)).map(transform);
  const values=trace.map(transform);
  return template.reduce((sum,v,i)=>sum+v*values[i],0)/template.reduce((sum,v)=>sum+v*v,0);
}
