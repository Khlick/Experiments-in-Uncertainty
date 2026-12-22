import {sampleTime,propose,diagnostics,summary} from './monte-model.js';
import {sequence} from './spectrum-model.js';
export function budget(n,q,seed){
  const rand=sequence(seed);
  let uniform=0,weighted=0,mid=0,trace=0;
  const rates=[],probes=[];
  for(let i=1;i<=n;i++){
    const u=rand();
    uniform+=sampleTime(u,.1).contribution;
    weighted+=sampleTime(u,q).contribution;
    mid+=sampleTime((i-.5)/n,.1).contribution;
    rates.push([uniform/i,weighted/i]);
    const z=Array.from({length:16},()=>rand()<.5?-1:1);
    const product=z.map((v,j)=>2*v-(z[j-1]||0)-(z[j+1]||0));
    trace+=z.reduce((s,v,j)=>s+v*product[j],0);
    probes.push(trace/i);
  }
  return {rates,probes,mid:mid/n};
}
export function chains(n,width,warm,seed){
  return [.05,.35,.65,.95].map((start,i)=>{
    const rand=sequence(seed+i*15017);
    let x=start;
    const values=Array.from({length:n+warm},()=>x=propose(x,width,rand(),rand()).value);
    const retained=values.slice(warm);
    return {start,values,...diagnostics(retained),naive:summary(retained).se};
  });
}
