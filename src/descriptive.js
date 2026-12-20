import {quantile} from './inference.js';
import {average} from './runs.js';

// Type 1 quantiles invert the empirical staircase. Use the usual midpoint
// convention for an even sample median, including the median used in MAD.
export function inverseECDF(sorted,p) {
  return sorted[Math.max(0,Math.ceil(p*sorted.length)-1)];
}

export function describe(sorted) {
  const n = sorted.length;
  const mean = average(sorted);
  const median = quantile(sorted,.5);
  const deviations = sorted.map(v=>Math.abs(v-median)).sort((a,b)=>a-b);
  const variance = sorted.reduce((s,v)=>s+(v-mean)**2,0)/(n-1);
  const sd = Math.sqrt(variance);
  const counts = new Map();
  for (const v of sorted) counts.set(v,(counts.get(v)||0)+1);
  const peak = Math.max(...counts.values());
  const modes = [...counts].filter(([,count])=>count===peak).map(([v])=>v);
  const q1 = inverseECDF(sorted,.25), q3 = inverseECDF(sorted,.75);
  return {n,mean,median,modes,peak,counts,variance,sd,cv:mean>0 ? sd/mean : null,
    mad:quantile(deviations,.5),range:sorted.at(-1)-sorted[0],q1,q3,iqr:q3-q1};
}
