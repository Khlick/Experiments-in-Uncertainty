import {quantile} from './inference.js';
import {average} from './runs.js';

export function center(row,stat) {
  return stat==='Median' ? quantile([...row].sort((a,b)=>a-b),.5) : average(row);
}

function variance(row) {
  const m=average(row);
  return row.reduce((sum,v)=>sum+(v-m)**2,0)/(row.length-1);
}

// Fixed illustrative shapes, standardized to the requested sample moments.
export function catalyst(n,mean,v,skew=false) {
  const raw=Array.from({length:n},(_,i)=>skew ? (i/(n-1))**2 : i);
  const m=average(raw), scale=Math.sqrt(v/variance(raw));
  return raw.map(x=>mean+scale*(x-m));
}

// Substitution t = sqrt(df) tan(u) leaves a cos(u)^(df-1) kernel.
// Integrate the tail directly, including fractional Welch degrees of freedom.
export function tTail(t,df) {
  function area(start) {
    const h=(Math.PI/2-start)/512;
    let sum=Math.cos(start)**(df-1);
    for(let i=1;i<512;i++) sum+=(i%2?4:2)*Math.cos(start+i*h)**(df-1);
    return sum*h/3;
  }
  return area(Math.atan(Math.abs(t)/Math.sqrt(df)))/area(0);
}

export function tests(a,b) {
  const m=a.length,n=b.length,x=variance(a)/m,y=variance(b)/n;
  const df=m+n-2, pooled=((m-1)*m*x+(n-1)*n*y)/df;
  const difference=average(b)-average(a);
  function result(se,df) {
    const t=difference/se;
    return {se,df,t,p:tTail(t,df)};
  }
  return [result(Math.sqrt(pooled*(1/m+1/n)),df),
    result(Math.sqrt(x+y),(x+y)**2/(x*x/(m-1)+y*y/(n-1)))];
}

export function boxes(a,b,stat,method,random=Math.random) {
  const pick=row=>row[Math.floor(random()*row.length)];
  const draw=row=>row.map(()=>pick(row));
  const delta=(x,y)=>center(y,stat)-center(x,stat);
  const pool=a.concat(b), observed=delta(a,b);
  const shift=row=>{
    const offset=center(pool,stat)-center(row,stat);
    return row.map(v=>v+offset);
  };
  const sources=method==='Big Box' ? [pool,pool] : [shift(a),shift(b)];
  return {observed,sources,originals:[a,b],step(){
    const x=a.map(()=>pick(sources[0])),y=b.map(()=>pick(sources[1]));
    const u=draw(a),v=draw(b);
    return {nullRows:[x,y],effectRows:[u,v],nullValue:delta(x,y),effect:delta(u,v)};
  }};
}

export function pairedModel(d,random=Math.random) {
  return {observed:average(d),step(){
    const signs=d.map(v=>random()<.5 ? -v : v);
    const indices=d.map(()=>Math.floor(random()*d.length));
    const sample=indices.map(i=>d[i]);
    return {indices,nullRows:[signs],effectRows:[sample],nullValue:average(signs),effect:average(sample)};
  }};
}
