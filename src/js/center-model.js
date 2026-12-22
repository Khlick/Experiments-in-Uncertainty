export function centers(values){
  const sorted=[...values].sort((a,b)=>a-b);
  const n=values.length;
  const lo=sorted[Math.floor((n-1)/2)], hi=sorted[Math.floor(n/2)];
  const mean=values.reduce((s,v)=>s+v,0)/n;
  return {mean,median:(lo+hi)/2,lo,hi};
}

export function errors(values,prediction){
  let absolute=0,squared=0,left=0,right=0;
  for(const v of values){
    const delta=v-prediction;
    absolute+=Math.abs(delta);
    squared+=delta*delta;
    if(delta<0) left-=delta;
    else right+=delta;
  }
  return {absolute,squared,left,right};
}
