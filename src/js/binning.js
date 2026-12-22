import {quantile} from './inference.js';
import {average} from './runs.js';

export const sturges=n=>Math.ceil(1+Math.log2(n));

export function suggestedWidths(data){
  const sorted=[...data].sort((a,b)=>a-b);
  const n=data.length,mean=average(data);
  const sd=Math.sqrt(data.reduce((s,v)=>s+(v-mean)**2,0)/(n-1));
  return {
    sturges:(sorted.at(-1)-sorted[0])/sturges(n),
    scott:3.5*sd/Math.cbrt(n),
    fd:2*(quantile(sorted,.75)-quantile(sorted,.25))/Math.cbrt(n)
  };
}

// Odd-sample medians have discrete support. Keep missing levels as gaps.
export function estimateBars(sorted,domain,support){
  let [lo,hi]=domain;
  if(!sorted.length) return {lo,hi,bars:[]};
  const first=sorted[0],last=sorted.at(-1);
  if(support){
    const levels=[...new Set(support)].sort((a,b)=>a-b);
    const step=Math.min(...levels.slice(1).map((v,i)=>v-levels[i]));
    const width=Number.isFinite(step)?step:1;
    const counts=new Map();
    for(const v of sorted) counts.set(v,(counts.get(v)||0)+1);
    const bars=Array.from(counts,([center,count])=>({center,count,width}));
    return {lo:Math.min(lo,first-width*.6),hi:Math.max(hi,last+width*.6),bars};
  }
  const k=first===last?1:sturges(sorted.length);
  const width=k===1?(hi-lo)/3:(last-first)/k;
  const bars=Array.from({length:k},(_,i)=>({center:k===1?first:first+(i+.5)*width,width,count:0}));
  for(const v of sorted) bars[Math.min(k-1,Math.floor((v-first)/width))].count++;
  return {lo,hi,bars};
}

export function empiricalSD(values){
  const center=average(values);
  return Math.sqrt(average(values.map(v=>(v-center)**2)));
}

export function perturb(values,noise,h){
  return values.map((v,i)=>v+h*noise[i]).sort((a,b)=>a-b);
}
