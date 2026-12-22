import {normal,gaussian} from './sampling.js';
import {quantile} from './inference.js';

export const experiments={
  normal:{draw:normal,pdf:gaussian,target:0,domain:[-4,4],name:'Normal mean'},
  maximum:{draw:()=>Math.random(),pdf:x=>Number(x>=0&&x<=1),target:1,domain:[0,1.1],name:'Uniform endpoint'},
  cauchy:{draw:()=>Math.tan(Math.PI*(Math.random()-.5)),pdf:x=>1/(Math.PI*(1+x*x)),target:0,domain:[-6,6],name:'Cauchy center'}
};

export function estimateStudy(sample,max){
  return max?Math.max(...sample):sample.reduce((a,b)=>a+b,0)/sample.length;
}
export function resampleStudy(sample,max,random=Math.random){
  let value=max?-Infinity:0;
  for(let i=0;i<sample.length;i++){
    const v=sample[Math.floor(random()*sample.length)];
    value=max?Math.max(value,v):value+v;
  }
  return max?value:value/sample.length;
}
export function accuracy(values,target){
  const bias=values.reduce((s,v)=>s+v-target,0)/values.length;
  const mse=values.reduce((s,v)=>s+(v-target)**2,0)/values.length;
  return {bias,se:Math.sqrt(Math.max(0,mse-bias*bias)),rmse:Math.sqrt(mse)};
}
export function interval(sorted,level){
  const tail=(100-level)/200;
  return [quantile(sorted,tail),quantile(sorted,1-tail)];
}
export function endpointLimit(m,n,level){
  return m/((100-level)/100)**(1/n);
}

export function coverageRates(studies,n,level){
  let hits=0,exact=0;
  for(const s of studies){
    if(s.covered.includes(level)) hits++;
    if(endpointLimit(s.value,n,level)>=1) exact++;
  }
  return {hits,rate:hits/studies.length,endpointRate:exact/studies.length};
}
