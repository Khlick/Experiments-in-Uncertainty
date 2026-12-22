import {sequence,fft} from './spectrum-model.js';
import {detrend} from './rod-model.js';
export const ids=Array.from({length:12},(_,i)=>i);
export const types=['Transient','Sustained','Oscillatory'];
export const kind=i=>[2,0,1,1,2,0,0,2,1,2,1,0][i];
export function records(){
  const random=sequence(782);
  return ids.map(i=>Array.from({length:256},(_,j)=>{
    const t=2*j-64;
    const baseline=100+2*i;
    const amplitude=30+2*(i%4);
    const response=t<0?0:amplitude*(Math.exp(-t/20)+[0,.52,.45+.35*Math.cos(2*Math.PI*t/64+i*.12)][kind(i)]);
    return baseline+response+.012*j+6*(random()-.5);
  }));
}
export function prepare(raw,base,start,length,trend){
  const mean=raw.slice(0,base).reduce((a,b)=>a+b)/base;
  const values=raw.slice(start,start+length).map(v=>v/mean-1);
  return trend?detrend(values):values;
}
export function magnitude(values){
  const {re,im}=fft(values);
  return Array.from({length:values.length/2},(_,i)=>{
    const k=i+1;
    return (k===values.length/2?1:2)*Math.hypot(re[k],im[k])/values.length;
  });
}

const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
const normalize=a=>{
  const mean=avg(a),sd=Math.sqrt(avg(a.map(v=>(v-mean)**2)));
  return a.map(v=>sd?(v-mean)/sd:0);
};
const rotate=(a,n)=>a.slice(n).concat(a.slice(0,n));
function ranks(a,bins){
  const out=[];
  a.map((v,i)=>[v,i]).sort((a,b)=>a[0]-b[0]).forEach(([,i],j)=>out[i]=Math.floor(j*bins/a.length));
  return out;
}
function entropy(a,correct){
  const counts=new Map();
  for(const v of a)counts.set(v,(counts.get(v)||0)+1);
  return [...counts.values()].reduce((s,n)=>s-n/a.length*Math.log2(n/a.length),0)+
    (correct?(counts.size-1)/(2*a.length*Math.LN2):0);
}
export function similarity(a,b,method,bins){
  if(method==='mi'||method==='combined'){
    const combined=method==='combined';
    const features=x=>ranks(combined?x.concat(magnitude(x)):x,bins);
    const u=features(a),v=features(b);
    const mi=entropy(u,combined)+entropy(v,combined)-entropy(u.map((x,i)=>x*bins+v[i]),combined);
    return 1/Math.max(mi,1e-6);
  }
  if(method==='spectrum'){a=magnitude(a);b=magnitude(b);}
  if(method==='rms'||method==='spectrum')return Math.sqrt(avg(a.map((v,i)=>(v-b[i])**2)));
  const u=normalize(a),v=normalize(b);
  const corr=y=>avg(u.map((x,i)=>x*y[i]));
  return Math.max(0,1-(method==='lag'?Math.max(...v.map((_,i)=>corr(rotate(v,i)))):corr(v)));
}
export function distances(series,method,bins){
  return series.map((a,i)=>series.map((b,j)=>i===j?0:similarity(a,b,method,bins)));
}
export function tree(matrix,linkage){
  const nodes=matrix.map((_,i)=>({members:[i],height:0}));
  const steps=[nodes.slice()];
  while(nodes.length>1){
    let first,second,best=Infinity;
    for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
      const cross=nodes[i].members.flatMap(a=>nodes[j].members.map(b=>matrix[a][b]));
      const distance=linkage==='average'?avg(cross):linkage==='single'?Math.min(...cross):Math.max(...cross);
      if(distance<best){best=distance;first=i;second=j;}
    }
    const right=nodes.splice(second,1)[0],left=nodes.splice(first,1)[0];
    nodes.push({left,right,height:best,members:left.members.concat(right.members)});
    steps.push(nodes.slice());
  }
  return steps;
}

export function regroup(series,mode,method,bins,linkage,k,random){
  const n=series[0].length;
  const index=()=>Math.floor(random()*n);
  const blocks=()=>Array.from({length:n/8},()=>{
    const start=index();
    return Array.from({length:8},(_,i)=>(start+i)%n);
  }).flat();
  const shared=blocks();
  const sample=ids.slice();
  if(mode==='cells'){
    while(sample.length>9) sample.splice(Math.floor(random()*sample.length),1);
  }
  const data=sample.map(i=>{
    const x=series[i];
    if(mode==='cells')return x;
    if(mode==='rotate')return rotate(x,index());
    return (mode==='shared'?shared:Array.from({length:n},index)).map(j=>x[j]);
  });
  const groups=tree(distances(data,method,bins),linkage)[sample.length-k];
  return ids.map(i=>groups.findIndex(g=>g.members.includes(sample.indexOf(i))));
}
