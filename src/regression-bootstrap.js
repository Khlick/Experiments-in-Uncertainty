import {fit} from './association.js';
import {quantile} from './inference.js';

export function replicate(points,model,residual,random=Math.random) {
  const indices=points.map(()=>Math.floor(random()*points.length));
  const sample=indices.map((j,i)=>{
    if(!residual) return points[j];
    const x=points[i][0];
    return [x,model.predict(x)+model.residuals[j]];
  });
  if(sample.every(([x])=>x===sample[0][0])) return null;
  const {intercept,slope}=fit(sample);
  return {indices,sample,intercept,slope};
}

export function limitsAt(lines,x) {
  return percentileInterval(lines.map(b=>b.intercept+x*b.slope));
}

export function percentileInterval(values) {
  const sorted=[...values].sort((a,b)=>a-b);
  return [.025,.975].map(p=>quantile(sorted,p));
}
