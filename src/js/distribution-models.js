import {normal,gaussian} from './sampling.js';
import {cdf} from './intervals.js';

export function poisson(lambda,last) {
  const mass = [Math.exp(-lambda)];
  for (let k=1;k<=last;k++) mass.push(mass[k-1]*lambda/k);
  return mass;
}

// Inspect the first 20 m. The first arrival past 20 ends the simulation.
export function defects(rate,random=Math.random) {
  const positions = [];
  let d = 0;
  while (d<20) {
    d -= Math.log(1-random())/rate;
    if (d<=20) positions.push(d);
  }
  return positions;
}

export const bound = 10*Math.sqrt(3);
export const processes = {
  Normal:{draw:()=>10*normal(),pdf:x=>gaussian(x/10)/10,cdf:x=>cdf(x/10)},
  Uniform:{
    draw:()=>bound*(2*Math.random()-1),
    pdf:x=>Math.abs(x)<=bound ? 1/(2*bound) : 0,
    cdf:x=>Math.min(1,Math.max(0,(x+bound)/(2*bound)))
  }
};

export function empirical(sorted,limit) {
  return sorted.filter(v=>v<=limit).length;
}
