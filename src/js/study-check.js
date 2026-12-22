import {experiments,estimateStudy,resampleStudy,accuracy,interval,coverageRates} from './repeated-study.js';
import {dot,grid,label,line,path,orange,teal} from './plot.js';

const el=id=>document.getElementById(id);
const fmt=v=>Number(v.toPrecision(4));
const pct=v=>v>0 && v<.0005?'< 0.05%':v<1 && v>.9995?'> 99.95%':(100*v).toFixed(1)+'%';
const studies=[],copies=[];
const levels=Array.from(el('auditLevel').options,o=>Number(o.value));
let model,max,n,sample,observed;
const byValue=(a,b)=>a-b;
const batch=()=>Array.from({length:n},model.draw);
const level=()=>+el('auditLevel').value;
function fresh(){
  sample=batch();
  observed=estimateStudy(sample,max);
  copies.length=0;
}
function restart(){
  model=experiments[el('auditModel').value];
  max=model===experiments.maximum;
  n=+el('auditN').value;
  el('auditNOut').value=n;
  studies.length=0;
  fresh();
  render();
}
function repeat(times){
  for(let i=0;i<times;i++){
    const data=batch();
    const sorted=Array.from({length:199},()=>resampleStudy(data,max)).sort(byValue);
    // Store only the coverage decisions, so changing levels needs no new draws.
    const covered=levels.filter(c=>{
      const [lo,hi]=interval(sorted,c);
      return lo<=model.target && model.target<=hi;
    });
    studies.push({value:estimateStudy(data,max),covered});
    copies.push(resampleStudy(sample,max));
  }
  render();
}

function plot(id,domain,values,population=false){
  const [lo,hi]=domain,x=v=>25+280*(v-lo)/(hi-lo);
  const inside=v=>v>=lo&&v<=hi;
  let ink=line(25,150,305,150,'currentColor');
  for(const t of [lo,(lo+hi)/2,hi]) ink+=label(x(t),171,fmt(t));
  const visible=values.filter(inside);
  if(population){
    const density=max?[0,1]:grid(lo,hi,160);
    ink+=path(density.map(v=>[x(v),150-110*model.pdf(v)/model.pdf(0)]),teal);
    if(max) ink+=line(x(1),40,x(1),150,teal);
    for(const v of visible) ink+=line(x(v),134,x(v),150,orange);
    ink+=label(25,19,'Density and sample','start');
  }else{
    const bins=Array(26).fill(0);
    for(const v of visible) bins[Math.min(25,Math.floor((v-lo)/(hi-lo)*26))]++;
    const peak=Math.max(1,...bins);
    ink+=label(25,19,'Peak count','start')+label(25,33,visible.length?peak:0,'start');
    for(let i=0;i<26;i++){
      const h=110*bins[i]/peak;
      ink+='<rect x="'+(25+i*280/26)+'" y="'+(150-h)+'" width="10" height="'+h+'" fill="'+teal+'"/>';
    }
    if(!values.length) ink+=label(165,90,'Choose One study');
  }
  ink+=line(x(model.target),29,x(model.target),150,'currentColor','4 4');
  if(inside(observed)) ink+=line(x(observed),29,x(observed),150,orange)+dot(x(observed),29,4,orange);
  if(visible.length<values.length) ink+=label(305,19,(values.length-visible.length)+' off scale','end');
  if(id==='auditCopies'&&values.length>=100){
    const [a,b]=interval([...values].sort(byValue),level());
    for(const v of [a,b]) if(inside(v)) ink+=line(x(v),30,x(v),150,'currentColor','2 3');
    if(b>=lo&&a<=hi) ink+=line(x(Math.max(a,lo)),32,x(Math.min(b,hi)),32,'currentColor');
  }
  el(id).innerHTML=ink;
}
function render(){
  const count=studies.length,target=model.target;
  const values=studies.map(s=>s.value);
  const domain=max?[Math.max(0,1-6/n),1]:model===experiments.normal?[-4/Math.sqrt(n),4/Math.sqrt(n)]:model.domain;
  plot('auditPop',model.domain,sample,true);
  plot('auditStudies',domain,values);
  plot('auditCopies',domain,copies);
  el('auditObs').textContent='Fixed sample · '+n+' values · '+(max?'maximum ':'mean ')+fmt(observed);
  el('auditRuns').textContent=count+(count===1?' independent study':' independent studies');
  el('auditB').textContent=copies.length+(copies.length===1?' resample':' resamples')+' of the fixed sample';
  el('auditCI').textContent='';
  el('auditStats').textContent='';
  el('auditScore').textContent='';
  if(copies.length>=100){
    const bounds=interval([...copies].sort(byValue),level());
    const spread=accuracy(copies,observed).se*Math.sqrt(copies.length/(copies.length-1));
    el('auditCI').textContent=level()+'% percentile interval ['+bounds.map(fmt).join(', ')+'] · Bootstrap SD '+fmt(spread);
  }
  if(!count) return;
  const stats=accuracy(values,target);
  el('auditStats').textContent=model===experiments.cauchy?
    'The Cauchy mean has no finite bias, SE or RMSE. Watch how often the sample average escapes the plot.':
    count===1?'Add more studies to estimate spread.':'Across studies · bias '+fmt(stats.bias)+' · SE '+fmt(stats.se)+' · RMSE '+fmt(stats.rmse);
  const {hits,rate,endpointRate}=coverageRates(studies,n,level());
  el('auditScore').textContent=level()+'% percentile coverage · '+hits+' of '+count+' ('+pct(rate)+')'+
    (max?' · Exact endpoint procedure '+pct(endpointRate):'')+
    (hits&&hits<count?' · Estimated Monte Carlo SE '+(100*Math.sqrt(rate*(1-rate)/count)).toFixed(2)+' percentage points':'');
}
for(const id of ['auditN','auditModel']) el(id).oninput=restart;
el('auditLevel').onchange=render;
el('auditOne').onclick=()=>repeat(1);
el('auditBatch').onclick=()=>repeat(100);
el('auditLarge').onclick=()=>repeat(1000);
el('auditReset').onclick=restart;
el('auditFresh').onclick=()=>{fresh();render();};
el('auditMore').onclick=()=>{
  for(let i=0;i<1000;i++) copies.push(resampleStudy(sample,max));
  render();
};
restart();
