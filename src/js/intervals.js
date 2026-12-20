import {average} from './runs.js';
import {quantile} from './inference.js';
import {gaussian} from './sampling.js';

// Input is sorted. Omitting one observation changes an odd sample to even.
export function estimate(row,stat) {
  return stat==='Mean' ? average(row) : quantile(row,.5);
}

export function jackknife(row,stat) {
  const values = row.map((_,i) => estimate(row.filter((_,j) => i!==j),stat));
  const center = average(values);
  const deviations = values.map(v => center-v);
  const squares = deviations.reduce((s,d) => s+d*d,0);
  const cubes = deviations.reduce((s,d) => s+d**3,0);
  return {
    values, center,
    se:Math.sqrt((row.length-1)/row.length*squares),
    acceleration:Math.min(...values)===Math.max(...values) ? null : cubes/(6*squares**1.5)
  };
}

// Simpson integration of the standard normal density from zero.
export function cdf(z) {
  const end = Math.min(9,Math.abs(z)), step = end/512;
  let sum = gaussian(0)+gaussian(end);
  for (let i=1;i<512;i++) sum += (i%2 ? 4 : 2)*gaussian(i*step);
  return Math.max(0,Math.min(1,.5+Math.sign(z)*sum*step/3));
}

function normalQuantile(p) {
  let lo = -9, hi = 9;
  for (let i=0;i<42;i++) {
    const mid = (lo+hi)/2;
    if (cdf(mid)<p) lo = mid;
    else hi = mid;
  }
  return (lo+hi)/2;
}

export function intervals(sorted,observed,acceleration,level=95) {
  const tail=(100-level)/200;
  const percentile = [tail,1-tail].map(p => quantile(sorted,p));
  const basic = [2*observed-percentile[1],2*observed-percentile[0]];
  const result = {percentile,basic,bca:null};
  // Midrank correction, with tolerance for roundoff in resampled means.
  const tol = 32*Number.EPSILON*Math.max(1,Math.abs(observed));
  const rank = sorted.reduce((s,v) =>
    s+(Math.abs(v-observed)<=tol ? .5 : Number(v<observed)),0)/sorted.length;
  if (rank===0 || rank===1 || acceleration===null) return result;
  const z0 = normalQuantile(rank);
  const zcrit=normalQuantile(1-tail);
  if(1-acceleration*(z0+Math.sign(acceleration)*zcrit)<=0) return result;
  const adjusted = [-zcrit,zcrit].map(z => {
    const u = z0+z;
    return cdf(z0+u/(1-acceleration*u));
  });
  return {...result,z0,adjusted,bca:adjusted.map(p => quantile(sorted,p))};
}
