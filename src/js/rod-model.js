import {sequence,welch,fft} from './spectrum-model.js';
export const rate=64;
export function noise(n,sd,rho,seed){
  const random=sequence(seed);
  const normal=()=>Math.sqrt(-2*Math.log(1-random()))*Math.cos(2*Math.PI*random());
  let v=sd*normal();
  return Array.from({length:n},()=>v=rho*v+sd*Math.sqrt(1-rho*rho)*normal());
}
export function pulse(t){
  const u=t/.25;
  return u<=0?0:u*u*Math.exp(2*(1-u));
}
export function record(seed,sd=.25,rho=.9){
  const control=noise(1024,.16,0,seed);
  const background=noise(1024,.16,0,seed+953);
  const intrinsic=noise(1024,sd,rho,seed+1941);
  return {control,dark:background.map((v,i)=>v+intrinsic[i])};
}


export function detrend(x){
  const center=(x.length-1)/2,mean=x.reduce((a,b)=>a+b)/x.length;
  const slope=x.reduce((s,v,i)=>s+(i-center)*v,0)/x.reduce((s,v,i)=>s+(i-center)**2,0);
  return x.map((v,i)=>v-mean-slope*(i-center));
}
export function rodPower(data,length,hann,overlap){
  const frames=welch(data,length,hann,overlap);
  return {psd:frames.at(-1).average,ms:frames.reduce((s,f)=>s+f.weightedPower,0)/frames.length,count:frames.length};
}
export function integrateBand(psd,df,low,high){
  let area=0;
  for(let k=low/df;k<high/df;k++) area+=df*(psd[k]+psd[k+1])/2;
  return area;
}

export function detector(trace,method){
  const template=trace.map((_,i)=>pulse(i/rate-.25));
  if(method==='peak') return Math.max(...trace);
  const weights=template.map(v=>method==='area'?1:v);
  const project=a=>a.reduce((s,v,i)=>s+weights[i]*v,0);
  return project(trace)/project(template);
}
export function roc(scores){
  const count=scores.filter(s=>s.hit).length;
  let tp=0,fp=0;
  const curve=[[0,0]],ordered=scores.slice().sort((a,b)=>b.score-a.score);
  ordered.forEach(({hit,score},i)=>{
    if(hit) tp++; else fp++;
    if(score!==ordered[i+1]?.score) curve.push([fp/(scores.length-count),tp/count]);
  });
  return curve;
}

// Nearest realizable sample window and hop at the slower teaching rate.
export function blackmanPower(data){
  const length=Math.round(4.2*rate),nfft=1024;
  const w=Array.from({length},(_,i)=>{
    const phase=2*Math.PI*i/length;
    return .42-.5*Math.cos(phase)+.08*Math.cos(2*phase);
  });
  const energy=w.reduce((s,v)=>s+v*v,0);
  const count=data.length-length+1;
  const psd=Array(nfft/2+1).fill(0),frame=new Float64Array(nfft);
  let ms=0;
  for(let start=0;start<count;start++){
    for(let j=0;j<length;j++){
      frame[j]=data[start+j]*w[j];
      ms+=frame[j]**2;
    }
    const {re,im}=fft(frame);
    for(let k=0;k<psd.length;k++)psd[k]+=(re[k]**2+im[k]**2)*(k===0||k===nfft/2?1:2);
  }
  return {count,ms:ms/(count*energy),psd:psd.map(v=>v/(count*energy*rate))};
}
