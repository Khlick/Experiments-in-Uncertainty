import {normal,gaussian} from './sampling.js';
import {leastSquares,inner,factor,solve} from './linear-model.js';

export const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
export function animals(count,cells,spread){
  return Array.from({length:count},()=>{
    const level=50+spread*normal();
    return Array.from({length:cells},()=>level+4*normal());
  });
}
export function redraw(groups,method,random=Math.random){
  const pick=n=>Math.floor(random()*n);
  const n=groups.length,m=groups[0].length;
  const draws=Array(n).fill(0);
  let total=0;
  for(let j=0;j<n;j++){
    const k=method==='pool'?null:pick(n);
    for(let i=0;i<m;i++){
      const row=k??pick(n);
      draws[row]++;
      total+=groups[row][method==='animal'?i:pick(m)];
    }
  }
  return {value:total/(n*m),draws};
}
export const water=[
  ['Southwark & Vauxhall',1263,40046],
  ['Lambeth',98,26107],
  ['Rest of London',1422,256423]
];
export function nearest(point,sites){
  const d=sites.map(([x,y])=>Math.hypot(x-point[0],y-point[1]));
  return d.indexOf(Math.min(...d));
}

// Clip the map to the half-plane closer to the selected pump than each rival.
export function catchment(sites,index,width,height){
  let polygon=[[0,0],[width,0],[width,height],[0,height]];
  const [x,y]=sites[index];
  sites.forEach(([u,v],j)=>{
    if(index===j) return;
    const side=([a,b])=>(a-(x+u)/2)*(u-x)+(b-(y+v)/2)*(v-y);
    const clipped=[];
    polygon.forEach((p,i)=>{
      const q=polygon[(i+1)%polygon.length],a=side(p),b=side(q);
      if(a<=0) clipped.push(p);
      if((a<=0)!==(b<=0)) clipped.push(p.map((z,k)=>z+(q[k]-z)*a/(a-b)));
    });
    polygon=clipped;
  });
  return polygon;
}

// Integrate the smaller Gaussian tail directly by composite Simpson quadrature.
export function twoTail(z){
  const a=Math.abs(z);
  if(!a) return 1;
  if(a>12) return 0;
  const h=(12-a)/128;
  let sum=gaussian(a)+gaussian(12);
  for(let i=1;i<128;i++) sum+=(i%2?4:2)*gaussian(a+i*h);
  return Math.min(1,2*h*sum/3);
}
export function pairs(means){
  const tests=[];
  means.forEach((v,i)=>{
    for(let j=i+1;j<means.length;j++) tests.push({i,j,p:twoTail((v-means[j])/Math.SQRT2)});
  });
  return tests.sort((a,b)=>a.p-b.p);
}
export function discoveries(sorted,method,alpha){
  const m=sorted.length;
  if(method==='bh'){
    for(let i=m;i>0;i--) if(sorted[i-1].p<=alpha*i/m) return i;
    return 0;
  }
  let i=0;
  while(i<m&&sorted[i].p<=alpha/(method==='holm'?m-i:method==='bonf'?m:1)) i++;
  return i;
}
export function regression(data){
  const x=mean(data.map(p=>p[0])),y=mean(data.map(p=>p[1]));
  const slope=data.reduce((s,[a,b])=>s+(a-x)*(b-y),0)/data.reduce((s,[a])=>s+(a-x)**2,0);
  return {slope,at:t=>y+slope*(t-x)};
}
export function batches(gap){
  return [0,1].map(j=>Array.from({length:15},(_,i)=>{
    const x=5+(j-.5)*gap+(i-7)*.25;
    return [x,10+1.5*x-10*j+[0,1,-1,.5,-.5][i%5]];
  }));
}
export const response=x=>2+12*x*x/(9+x*x);
export function basis(x,model){
  if(model==='hill') return [1,x*x/(9+x*x)];
  if(model==='exp') return [1,Math.exp(-x/3)];
  const u=(x-5)/5;
  const terms=[1,u];
  while(terms.length<=Number(model)) terms.push(2*u*terms.at(-1)-terms.at(-2));
  return terms;
}
// Solve the fit by QR. The small, scaled design lets us obtain prediction
// leverage by solving the Gram system once per requested input.
export function fit(data,model){
  const X=data.map(([x])=>basis(x,model));
  const coef=leastSquares(X,data.map(p=>p[1]));
  const at=x=>inner(coef,basis(x,model));
  const columns=coef.map((_,j)=>X.map(row=>row[j]));
  const gram=factor(columns.map(a=>columns.map(b=>inner(a,b))));
  function leverage(x){
    const v=basis(x,model);
    return inner(v,solve(gram,v));
  }
  return {at,leverage};
}
export const mse=(data,at)=>mean(data.map(([x,y])=>(y-at(x))**2));
export function crossValidation(data,model){
  return Math.sqrt(mean(Array.from({length:5},(_,j)=>{
    const train=data.filter((_,i)=>i%5!==j),valid=data.filter((_,i)=>i%5===j);
    return mse(valid,fit(train,model).at);
  })));
}
