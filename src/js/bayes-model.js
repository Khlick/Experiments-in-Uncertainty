import {binomial} from './probability.js';

// Darwin, table 6/97. Pot, crossed height and selfed height in inches.
export const maize=[
  [1,23.5,17.375],[1,12,20.375],[1,21,20],
  [2,22,20],[2,19.125,18.375],[2,21.5,18.625],
  [3,22.125,18.625],[3,20.375,15.25],[3,18.25,16.5],
  [3,21.625,18],[3,23.25,16.25],[4,21,18],
  [4,22.125,12.75],[4,23,15.5],[4,12,18]
];

export function positiveShare(prior,sensitivity,falseRate){
  const hit=prior*sensitivity;
  return hit/(hit+(1-prior)*falseRate);
}

// For positive integer shapes, the beta CDF is a binomial upper tail.
function cdf(p,a,b){
  return binomial(a+b-1,p).slice(a).reduce((sum,v)=>sum+v,0);
}
export function maizeUpdate(n,strength){
  const wins=maize.slice(0,n).filter(([,cross,self])=>cross>self).length;
  const a=strength+wins,b=strength+n-wins;
  function quantile(q){
    let lo=0,hi=1;
    for(let i=0;i<40;i++){
      const mid=(lo+hi)/2;
      if(cdf(mid,a,b)<q) lo=mid;
      else hi=mid;
    }
    return (lo+hi)/2;
  }
  return {wins,a,b,mean:a/(a+b),above:1-cdf(.5,a,b),low:quantile(.025),high:quantile(.975)};
}


// Pray et al., Table 2. Antigen test outcomes relative to RT-PCR.
export const campuses = {
  symptoms: {tp:32, fn:8, fp:2, tn:185},
  none: {tp:7, fn:10, fp:14, tn:840}
};

export function screeningModel(group, changes={}) {
  const {tp,fn,fp,tn}=campuses[group];
  const n=tp+fn+fp+tn;
  const {prevalence,sensitivity,specificity}={
    prevalence:(tp+fn)/n, sensitivity:tp/(tp+fn), specificity:tn/(tn+fp), ...changes
  };
  const cases=n*prevalence, others=n-cases;
  const hit=cases*sensitivity, falseAlarm=others*(1-specificity);
  return {n, prevalence,sensitivity,specificity,cases,others,hit,falseAlarm,
    ppv:hit+falseAlarm ? hit/(hit+falseAlarm) : null};
}

// Adjacent beta-binomial masses have a simple ratio. Normalize once.
export function predictiveCounts(n,a,b) {
  const weights=[1];
  for(let k=0;k<n;k++) weights.push(weights[k]*(n-k)/(k+1)*(a+k)/(b+n-k-1));
  const sum=weights.reduce((x,y)=>x+y);
  return weights.map(w=>w/sum);
}
