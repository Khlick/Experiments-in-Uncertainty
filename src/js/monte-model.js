import {exact} from './thermal-model.js';
import {maizeUpdate} from './bayes-model.js';
import {beta} from './probability.js';

export const posterior=maizeUpdate(15,1);
export const density=beta(posterior.a,posterior.b);
export const averageTemp=20+80*(1-Math.exp(-6))/6;
export const hotTime=10*Math.log(80/70);
export const hotChance=hotTime/60;

// q allocates a fraction of the proposal mass to the first six seconds.
export function sampleTime(u,q){
  const early=u<q;
  const time=early?6*u/q:6+54*(u-q)/(1-q);
  const weight=early ? .1/q:.9/(1-q);
  const T=exact(time);
  return {time,T,weight,event:T>90,contribution:T>90?weight:0};
}
export function propose(current,width,u,coin){
  const candidate=current+width*(2*u-1);
  const ratio=candidate<=0||candidate>=1?0:Math.min(1,density(candidate)/density(current));
  const accepted=coin<ratio;
  return {current,candidate,ratio,coin,accepted,value:accepted?candidate:current};
}
export function summary(xs){
  const n=xs.length;
  if(!n) return {};
  const mean=xs.reduce((s,x)=>s+x,0)/n;
  const variance=n>1?xs.reduce((s,x)=>s+(x-mean)**2,0)/(n-1):undefined;
  return {mean,variance,se:n>1?Math.sqrt(variance/n):undefined};
}
export function diagnostics(xs){
  const n=xs.length,{mean,variance}=summary(xs);
  const acf=[];
  if(variance>0){
    for(let lag=0;lag<=Math.min(30,n-1);lag++){
      let total=0;
      for(let i=lag;i<n;i++) total+=(xs[i]-mean)*(xs[i-lag]-mean);
      acf.push(total/((n-1)*variance));
    }
  }
  const size=Math.floor(Math.sqrt(n)),count=n?Math.floor(n/size):0;
  if(count<16||!variance) return {mean,acf};
  const batches=Array.from({length:count},(_,i)=>summary(xs.slice(i*size,(i+1)*size)).mean);
  const longVariance=size*summary(batches).variance;
  if(!longVariance) return {mean,acf};
  return {mean,acf,size,count,ess:n*variance/longVariance,se:Math.sqrt(longVariance/n)};
}
