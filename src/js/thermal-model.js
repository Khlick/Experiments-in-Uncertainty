// Seconds, centimetres and degrees Celsius. Both experiments use a 20 °C reservoir.
export const exact=t=>20+80*Math.exp(-t/10);
const rate=T=>(20-T)/10;
export function step(T,h,method){
  const a=rate(T);
  if(method==='Euler') return T+h*a;
  const b=rate(T+h*a/2);
  if(method==='Midpoint') return T+h*b;
  const c=rate(T+h*b/2),d=rate(T+h*c);
  return T+h*(a+2*b+2*c+d)/6;
}
export function trajectory(h,method,tolerance){
  let t=0,T=100,calls=0;
  const rows=[{t,T,calls}];
  while(t<60){
    h=Math.min(h,60-t);
    const full=step(T,h,method);
    let next=full,error,retries=0;
    const trials=[];
    if(tolerance){
      // Retry from the same state. Two half steps have 1/16 the leading error.
      while(true){
        const coarse=retries?step(T,h,method):full;
        next=step(step(T,h/2,method),h/2,method);
        calls+=12;
        error=Math.abs(next-coarse)/15;
        trials.push({h,coarse,next,error});
        if(error<=tolerance) break;
        retries++;
        h/=2;
      }
    }else calls+=({Euler:1,Midpoint:2,RK4:4})[method];
    t+=h;
    T=next;
    rows.push({t,T,h,error,calls,retries,trials});
    if(tolerance && error<tolerance/32) h*=2;
  }
  return rows;
}

// 8 cm span and diffusivity 1 cm²/s. Store excess above the fixed boundary.
export function diffusion(n,dimensions,dt,perturb=false){
  const width=n+1,r=dt*(n/8)**2;
  const wave=i=>Math.sin(Math.PI*i/n);
  const initial=Array(width**dimensions).fill(0);
  const interior=[];
  for(let j=0;j<(dimensions===1?1:width);j++){
    for(let i=1;i<n;i++){
      if(dimensions===2 && (j===0 || j===n)) continue;
      const k=j*width+i;
      interior.push(k);
      initial[k]=wave(i)*(dimensions===1?1:wave(j))*(80+(perturb ? .1*(-1)**(i+j):0));
    }
  }
  const frames=[initial],center=(initial.length-1)/2;
  const steps=Math.round(4/dt);
  for(let m=0;m<steps;m++){
    const u=frames[m],v=u.slice();
    for(const k of interior){
      const horizontal=u[k-1]+u[k+1]-2*u[k];
      const vertical=dimensions===1?0:u[k-width]+u[k+width]-2*u[k];
      v[k]+=r*(horizontal+vertical);
    }
    frames.push(v);
    if(v.some(value=>Math.abs(value)>400)) break;
  }
  return {frames,r,center,steps};
}
export const centerExact=(t,d)=>20+80*Math.exp(-d*Math.PI**2*t/64);
