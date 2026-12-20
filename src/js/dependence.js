import {fit} from './association.js';

export function ranks(values) {
  const order=values.map((_,i)=>i).sort((i,j)=>values[i]-values[j]);
  const result=[];
  for(let i=0;i<order.length;) {
    let end=i+1;
    while(end<order.length && values[order[end]]===values[order[i]]) end++;
    for(let j=i;j<end;j++) result[order[j]]=(i+1+end)/2;
    i=end;
  }
  return result;
}
export function ranked(points) {
  const x=ranks(points.map(p=>p[0])),y=ranks(points.map(p=>p[1]));
  return x.map((v,i)=>[v,y[i]]);
}

// KSG estimator 1 with a strict marginal radius, in bits.
// Integer digammas reduce to harmonic sums because Euler constants cancel.
export function nearest(points,k,focus=0) {
  const n=points.length;
  if(k<1 || k>=n) throw new RangeError('Choose k below the sample size');
  const scale=[0,1].map(i=>{
    const a=points.map(p=>p[i]);
    const m=a.reduce((s,v)=>s+v,0)/n;
    return Math.sqrt(a.reduce((s,v)=>s+(v-m)**2,0)/n);
  });
  if(scale.includes(0)) return null;
  const z=points.map(([x,y])=>[x/scale[0],y/scale[1]]);
  const h=[0];
  for(let i=1;i<n;i++) h.push(h[i-1]+1/i);
  let sum=0,window;
  z.forEach(([x,y],i)=>{
    const best=Array(k).fill(Infinity);
    for(let j=0;j<n;j++) {
      if(i===j) continue;
      const d=Math.max(Math.abs(x-z[j][0]),Math.abs(y-z[j][1]));
      if(d>=best[k-1]) continue;
      let r=k-1;
      while(r && best[r-1]>d) {best[r]=best[r-1];r--;}
      best[r]=d;
    }
    const radius=best[k-1];
    let nx=0,ny=0;
    for(let j=0;j<n;j++) {
      if(i===j) continue;
      if(Math.abs(z[j][0]-x)<radius) nx++;
      if(Math.abs(z[j][1]-y)<radius) ny++;
    }
    sum+=h[nx]+h[ny];
    if(i===focus) window={nx,ny,dx:radius*scale[0],dy:radius*scale[1]};
  });
  return {bits:(h[k-1]+h[n-1]-sum/n)/Math.LN2,window};
}

export function association(points,kind) {
  if(points.every(p=>p[0]===points[0][0])) return null;
  const model=fit(kind==='Spearman'?ranked(points):points);
  return kind==='Slope'?model.slope:model.r;
}

export function saturation(points,k) {
  const basis=x=>1-Math.exp(-k*x);
  const a=points.reduce((s,[x,y])=>s+y*basis(x),0)/
    points.reduce((s,[x])=>s+basis(x)**2,0);
  const predict=x=>a*basis(x);
  return {a,predict,sse:points.reduce((s,[x,y])=>s+(y-predict(x))**2,0)};
}
