// Time is in days. Each synthetic record spans eight daily cycles.
export const fs=64, N=512, days=N/fs;
const tau=2*Math.PI;
const bins=n=>Array.from({length:n},(_,i)=>i);
export const times=bins(N).map(i=>i/fs);
export const wave=(f,t,phase=0)=>Math.cos(tau*f*t+phase);
export function signal({daily=.65,fast=.32,third=.14,frequency=3,phase=0}={}){
  return times.map(t=>daily*wave(1,t)+fast*wave(frequency,t,phase)+third*wave(5,t));
}

// Radix-2 FFT, natural input and output order. Only the inverse divides by n.
export function fft(real,imag=null,inverse=false){
  const n=real.length;
  if(!n||(n&(n-1))) throw Error('Use a power of two');
  const re=Float64Array.from(real),im=imag?Float64Array.from(imag):new Float64Array(n);
  for(let i=1,j=0;i<n;i++){
    let bit=n>>1;
    while(j&bit){j^=bit;bit>>=1;}
    j^=bit;
    if(i<j){
      [re[i],re[j]]=[re[j],re[i]];
      [im[i],im[j]]=[im[j],im[i]];
    }
  }
  for(let m=2;m<=n;m*=2){
    for(let j=0;j<m/2;j++){
      const angle=(inverse?1:-1)*tau*j/m,c=Math.cos(angle),s=Math.sin(angle);
      for(let a=j;a<n;a+=m){
        const b=a+m/2;
        const u=c*re[b]-s*im[b],v=c*im[b]+s*re[b];
        re[b]=re[a]-u;im[b]=im[a]-v;
        re[a]+=u;im[a]+=v;
      }
    }
  }
  if(inverse) for(let i=0;i<n;i++){re[i]/=n;im[i]/=n;}
  return {re,im};
}
export const ifft=({re,im})=>fft(re,im,true);
export function band(data,keep,analytic=false){
  const {re,im}=fft(data),n=data.length;
  for(let k=0;k<n;k++){
    const f=Math.min(k,n-k)*fs/n;
    const scale=!keep(f)?0:!analytic||k===0||k===n/2?1:k<n/2?2:0;
    re[k]*=scale;im[k]*=scale;
  }
  return ifft({re,im});
}
const factor=(k,n)=>k===0||k===n/2?1:2;
export function amplitudes(data){
  const {re,im}=fft(data),n=re.length;
  return bins(n/2+1).map(k=>factor(k,n)*Math.hypot(re[k],im[k])/n);
}
export function periodogram(data,hann){
  const n=data.length;
  const w=bins(n).map(i=>hann ? .5-.5*Math.cos(tau*i/n):1);
  const sum=w.reduce((a,b)=>a+b,0),energy=w.reduce((a,b)=>a+b*b,0);
  const {re,im}=fft(data.map((v,i)=>v*w[i]));
  const power=bins(n/2+1).map(k=>factor(k,n)*(re[k]**2+im[k]**2)/(fs*energy));
  const amplitude=power.map((_,k)=>factor(k,n)*Math.hypot(re[k],im[k])/sum);
  const weightedPower=data.reduce((total,v,i)=>total+(v*w[i])**2,0)/energy;
  return {power,amplitude,w,gain:sum/n,meanSquare:energy/n,weightedPower};
}
export function welch(data,length,hann,overlap){
  const frames=[],hop=overlap?length/2:length;
  const sum=Array(length/2+1).fill(0);
  for(let start=0;start+length<=data.length;start+=hop){
    const segment=data.slice(start,start+length);
    const p=periodogram(segment,hann);
    const average=p.power.map((v,k)=>(sum[k]+=v)/(frames.length+1));
    frames.push({...p,start,average});
  }
  return frames;
}

// Rewind a demonstration without changing its noise or sampled block starts.
export function sequence(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
}
export function background(sd,rho,random=Math.random){
  const gaussian=()=>Math.sqrt(-2*Math.log(1-random()))*Math.cos(tau*random());
  let x=sd*gaussian();
  return times.map(()=>x=rho*x+sd*Math.sqrt(1-rho*rho)*gaussian());
}
export function centered(data){
  const mean=data.reduce((s,v)=>s+v,0)/data.length;
  return data.map(v=>v-mean);
}
export function resample(data,length,random=Math.random){
  const starts=[],values=[];
  while(values.length<data.length){
    const start=Math.floor(random()*data.length);
    starts.push(start);
    for(let j=0;j<length&&values.length<data.length;j++) values.push(data[(start+j)%data.length]);
  }
  return {starts,values};
}
export function threshold(values,alpha){
  const rank=values.length+1-Math.floor(alpha*(values.length+1)+1e-10);
  if(rank>values.length) return null;
  return values.slice().sort((a,b)=>a-b)[rank-1];
}
export function summarize(rows,observed,alpha,global){
  const maxima=rows.map(row=>Math.max(...row));
  const limit=global?threshold(maxima,alpha):null;
  return observed.map((a,k)=>{
    const samples=global?maxima:rows.map(row=>row[k]);
    const cutoff=global?limit:threshold(samples,alpha);
    const hits=samples.filter(v=>v>=a).length;
    return {cutoff,p:(hits+1)/(samples.length+1),pass:cutoff!==null&&a>cutoff};
  });
}
