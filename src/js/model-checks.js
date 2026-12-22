import {runs,average} from './runs.js';
import {record} from './rod-model.js';
import {lagSignal,correlogram} from './autocorrelation.js';
import {sequence} from './spectrum-model.js';

export function example(key){
  if(key==='machine')return runs[2];
  if(key==='rod')return record(314).dark.slice(0,128);
  return lagSignal('mix',Array(120).fill(0));
}
export function fitNormal(values){
  const mu=average(values);
  return {mu,sd:Math.sqrt(average(values.map(x=>(x-mu)**2)))};
}
export function check(values,fit,stat){
  const z=values.map(x=>(x-fit.mu)/fit.sd);
  if(stat==='upper')return Math.max(...z);
  if(stat==='max')return Math.max(...z.map(Math.abs));
  if(stat==='moment')return average(z.map(v=>v**4));
  if(stat==='lag')return correlogram(z,1).correlations[1];
  const sorted=z.slice().sort((a,b)=>a-b);
  return sorted[Math.ceil(.9*z.length)-1]-sorted[Math.ceil(.1*z.length)-1];
}
export function normalRecords(values,seed){
  const {mu,sd}=fitNormal(values),r=sequence(seed);
  return ()=>values.map(()=>mu+sd*Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r()));
}
