export const position=t=>t*(6-t)*(1+t/10);
export const velocity=t=>6-.8*t-.3*t*t;
export const turn=10/3;
export const distance=t=>t<=turn?position(t):2*position(turn)-position(t);

// A reproducible bounded offset for each sample index.
export function noise(i){
  let x=Math.imul(i+1,0x9e3779b1);
  x=Math.imul(x^(x>>>16),0x85ebca6b);
  return ((x^(x>>>13))>>>0)/2**31-1;
}
export function record(n,uneven,amplitude){
  return Array.from({length:n+1},(_,i)=>{
    const t=6*(i+(uneven && i && i<n ? .3*noise(i+75):0))/n;
    return [t,position(t)+amplitude*noise(i)];
  });
}

export function interpolate(data,method){
  const x=data.map(p=>p[0]),y=data.map(p=>p[1]),n=x.length-1;
  const h=x.slice(1).map((v,i)=>v-x[i]);
  if(!n || h.some(v=>v<=0)) throw RangeError('Times must increase');
  const d=h.map((v,i)=>(y[i+1]-y[i])/v);
  if(method==='poly'){
    // Newton coefficients by successive divided differences.
    const a=y.slice();
    for(let k=1;k<=n;k++) for(let i=n;i>=k;i--)
      a[i]=(a[i]-a[i-1])/(x[i]-x[i-k]);
    return t=>a.reduceRight((v,c,i)=>c+(t-x[i])*v,0);
  }
  const m=x.map(()=>0);
  if(method==='spline'){
    // Tridiagonal solve for second derivatives, natural ends.
    const upper=m.slice();
    for(let i=1;i<n;i++){
      const diag=2*(h[i-1]+h[i])-h[i-1]*upper[i-1];
      upper[i]=h[i]/diag;
      m[i]=(6*(d[i]-d[i-1])-h[i-1]*m[i-1])/diag;
    }
    for(let i=n-1;i>0;i--) m[i]-=upper[i]*m[i+1];
  }
  if(method==='pchip' && n>1){
    const edge=(a,b,u,v)=>{
      const slope=((2*a+b)*u-a*v)/(a+b);
      if(slope*u<=0) return 0;
      return u*v<=0 && Math.abs(slope)>3*Math.abs(u)?3*u:slope;
    };
    m[0]=edge(h[0],h[1],d[0],d[1]);
    m[n]=edge(h[n-1],h[n-2],d[n-1],d[n-2]);
    for(let i=1;i<n;i++){
      const a=2*h[i]+h[i-1],b=h[i]+2*h[i-1];
      if(d[i-1]*d[i]>0) m[i]=(a+b)/(a/d[i-1]+b/d[i]);
    }
  }
  return t=>{
    let i=0;
    while(i<n-1 && t>x[i+1]) i++;
    const u=(t-x[i])/h[i],v=1-u,linear=v*y[i]+u*y[i+1];
    if(method==='linear'||n===1) return linear;
    if(method==='spline') return linear+h[i]**2*((v**3-v)*m[i]+(u**3-u)*m[i+1])/6;
    return linear+h[i]*u*v*(v*(m[i]-d[i])+u*(d[i]-m[i+1]));
  };
}

export function slope(data,i,method){
  const [t,y]=data[i],left=data[i-1],right=data[i+1];
  const a=left && t-left[0],b=right && right[0]-t;
  if(!left || (right && method==='forward')) return (right[1]-y)/b;
  if(!right || method==='backward') return (y-left[1])/a;
  return (b*(y-left[1])/a+a*(right[1]-y)/b)/(a+b);
}

export function eligible(data,method){
  const n=data.length-1,h=(data[n][0]-data[0][0])/n;
  const width={simpson:2,three:3}[method];
  return !width || (n%width===0 && data.every(([t],i)=>Math.abs(t-data[0][0]-i*h)<1e-9));
}
export function panels(data,method,midpoint){
  if(!eligible(data,method)) throw RangeError('Incompatible spacing or panel count');
  const width={simpson:2,three:3}[method]??1;
  const result=[];
  for(let i=0;i<data.length-1;i+=width){
    const nodes=data.slice(i,i+width+1);
    const [a,l]=nodes[0],[b,r]=nodes[width];
    const height={left:l,right:r,mid:midpoint?.((a+b)/2)??(l+r)/2}[method];
    const f=height===undefined?interpolate(nodes,'poly'):()=>height;
    const weights={simpson:[1,4,1],three:[1,3,3,1],trap:[1,1]}[method];
    const avg=weights?nodes.reduce((s,p,j)=>s+p[1]*weights[j],0)/weights.reduce((s,v)=>s+v):height;
    result.push({a,b,f,area:(b-a)*avg});
  }
  return result;
}

