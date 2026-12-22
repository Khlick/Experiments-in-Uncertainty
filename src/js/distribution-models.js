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
// A positive coating contribution with mean 20 and SD 10 micrometres.
const sigma=Math.sqrt(Math.log1p(.25));
const logZ=x=>(Math.log1p(x/20)+sigma**2/2)/sigma;
export const processes = {
  Normal:{draw:()=>10*normal(),pdf:x=>gaussian(x/10)/10,cdf:x=>cdf(x/10)},
  Multiplicative:{
    draw:()=>20*Math.expm1(sigma*normal()-sigma**2/2),
    pdf:x=>x<=-20?0:gaussian(logZ(x))/((x+20)*sigma),
    cdf:x=>x<=-20?0:cdf(logZ(x))
  },
  Uniform:{
    draw:()=>bound*(2*Math.random()-1),
    pdf:x=>Math.abs(x)<=bound ? 1/(2*bound) : 0,
    cdf:x=>Math.min(1,Math.max(0,(x+bound)/(2*bound)))
  }
};

export function empirical(sorted,limit) {
  return sorted.filter(v=>v<=limit).length;
}

// The last bucket in each array holds the overflow, never a fabricated position.
export function rodBins(){
  return {counts:Array(16).fill(0),gaps:Array(41).fill(0),total:0};
}
export function measureRod(positions,cut,order=1){
  const count=positions.filter(d=>d<=cut).length;
  const distance=positions[order-1]??Infinity;
  return {count,distance,k:Math.min(count,15),bin:distance>20?40:Math.max(0,Math.ceil(2*distance)-1)};
}
export function addRod(bins,measurement){
  bins.counts[measurement.k]++;
  bins.gaps[measurement.bin]++;
  bins.total++;
}

// The kth arrival exceeds length d when at most k-1 defects have appeared.
export function arrivalSurvival(rate,d,k){
  return poisson(rate*d,k-1).reduce((a,b)=>a+b,0);
}
export function arrivalDensity(rate,d,k){
  return rate*poisson(rate*d,k-1).at(-1);
}

// Hours remaining conditional on a working roller at the selected age.
export function remaining(age,hours,shape,scale=1000){
  return Math.exp((age/scale)**shape-((age+hours)/scale)**shape);
}
