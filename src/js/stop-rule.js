import {binomial} from './probability.js';

// Exact one-sided binomial tests. n+1 means no possible count can reject.
export function tailBoundary(n,alpha){
  const mass=binomial(n,.5);
  let tail=0;
  for(let k=n;k>=0;k--){
    tail+=mass[k];
    if(tail>alpha) return k+1;
  }
  return 0;
}

// Split surviving paths at each flip. Remove first crossings at scheduled looks.
export function stoppingRule(n,step,alpha){
  const boundaries=Array(n+1).fill(null);
  let live=[1],risk=0;
  for(let t=1;t<=n;t++){
    const next=Array(t+1).fill(0);
    live.forEach((p,k)=>{next[k]+=p/2;next[k+1]+=p/2;});
    if(t%step===0||t===n){
      const boundary=tailBoundary(t,alpha);
      boundaries[t]=boundary;
      for(let k=boundary;k<=t;k++){
        risk+=next[k];
        next[k]=0;
      }
    }
    live=next;
  }
  return {boundaries,risk};
}

export function coinPath(n,random=Math.random){
  const counts=[0];
  for(let i=0;i<n;i++) counts.push(counts[i]+Number(random()<.5));
  return counts;
}

export function firstCrossing(counts,rule){
  return rule.boundaries.findIndex((boundary,t)=>boundary!==null&&counts[t]>=boundary);
}
