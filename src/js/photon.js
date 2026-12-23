import {flashes,resampleFlashes,whitenedFit} from './rod-experiments.js';
import {sequence,periodogram} from './spectrum-model.js';
import {label} from './plot.js';

import {el,val,fmt,bind,chart,stats,orange,teal,line,dot,path} from './practice-ui.js';
import {rate,pulse} from './rod-model.js';
import {noise,detector,roc} from './rod-model.js';
let trial=Math.floor(Math.random()*400),guess=null;
const classify=bind('rodDecision',()=>{
  const threshold=val('criterion'),pi=val('arrival')/100;
  const method=el('detector').value,rho=val('memoryRod');
  const scores=Array.from({length:400},(_,i)=>{
    const hit=i%2===1;
    const trace=noise(128,.35,rho,3191+i*997).map((v,j)=>v+(hit ? .65*pulse(j/rate-.25):0));
    return {trace,hit,score:method==='weighted'?whitenedFit(trace,rho):detector(trace,method)};
  });
  // Compare fractions of total energy per Fourier bin, including DC.
  const signal=periodogram(Array.from({length:128},(_,i)=>pulse(i/rate-.25)),false).power;
  const background=signal.map((_,i)=>(1-rho*rho)/(1+rho*rho-2*rho*Math.cos(2*Math.PI*i/128))*(i===0||i===64?1:2));
  const fraction=a=>{
    const sum=a.reduce((s,v)=>s+v,0);
    return a.map(v=>100*v/sum);
  };
  const templateBins=fraction(signal), noiseBins=fraction(background);
  chart('spectralMatch','Frequency (Hz)','Share per 0.5 Hz bin (%)',[0,8],[0,Math.ceil(Math.max(...templateBins,...noiseBins))],(x,y,s)=>
    s(templateBins.slice(0,17),teal,.5)+s(noiseBins.slice(0,17),orange,.5));
  el('slowPower').textContent='Noise through 2 Hz · '+noiseBins.slice(0,5).reduce((s,v)=>s+v,0).toFixed(1)+'%';
  const selected=scores[trial];
  chart('blindTrial','Time (s)','Current change (pA)',[0,2],[-2,2.5],(x,y,s)=>s(selected.trace,teal,1/rate));
  const positives=scores.filter(s=>s.score>=threshold);
  const tp=positives.filter(s=>s.hit).length,fp=positives.length-tp;
  const ppv=tp*pi/(tp*pi+fp*(1-pi));
  chart('rocPlot','False alarm fraction','Hit fraction',[0,1],[0,1],(x,y)=>
    line(x(0),y(0),x(1),y(1),'currentColor','4 4')+
    path(roc(scores).map(([a,b])=>[x(a),y(b)]),teal)+dot(x(fp/200),y(tp/200),6,orange));
  el('trialResult').textContent=guess===null?'Classify the trace before revealing its score.':
    (guess===selected.hit?'Correct. ':'Try again. ')+(selected.hit?'Pulse present. ':'Noise alone. ')+'Score '+fmt(selected.score)+' pA.';
  stats('rodDecisionStats',[['Hits',tp],['Misses',200-tp],['False alarms',fp],['Correct rejections',200-fp],['PPV at chosen prior',Number.isFinite(ppv)?fmt(100*ppv)+'%':'Undefined']]);
});
for(const id of ['yesPulse','noPulse','nextPulse']) el(id).onclick=()=>{
  if(id==='nextPulse'){trial=(trial+1+Math.floor(Math.random()*399))%400;guess=null;}
  else guess=id==='yesPulse';
  classify();
};
el('memoryRod').addEventListener('input',()=>{guess=null;});
let flashSeed=345, rows, mean, observed, selected=0, latest;
let estimates=[], recent=[], random=sequence(28);
function drawFlash(){
  const current=rows[selected], reveal=el('truthFlash').checked;
  const template=current.trace.map((_,j)=>current.amplitude*pulse(j/rate-.25));
  const top=Math.max(2,Math.ceil(Math.max(...current.trace,...template)));
  chart('singleFlash','Time (s)','Current change (pA)',[0,2],[-1.2,top],(x,y,s)=>
    s(current.trace,teal,1/rate)+s(template,orange,1/rate)+line(x(.25),41,x(.25),213,'currentColor','4 4'));
  el('trialInfo').textContent='Trial '+(selected+1)+' · Fit '+fmt(current.amplitude)+' pA'+(reveal?' · Events '+current.count:'');
  const counts=new Map();
  const dots=rows.map(({amplitude,count})=>{
    const bin=Math.round(amplitude*10)/10;
    const height=(counts.get(bin)||0)+1;
    counts.set(bin,height);
    return {bin,height,count};
  });
  const right=Math.max(2,...dots.map(d=>d.bin+.2));
  const peak=Math.max(...counts.values())+1;
  chart('flashDistribution','Fitted amplitude (pA)','Trials per bin',[-.8,right],[0,peak],(x,y)=>{
    const r=Math.min(5,17/(right+.8),78/peak);
    return dots.map(({bin,height,count})=>dot(x(bin),y(height-.5),r,
      !reveal || count===1?teal:count?orange:'var(--muted)')).join('')+
      '<circle cx="'+x(dots[selected].bin)+'" cy="'+y(dots[selected].height-.5)+'" r="'+(r+3)+'" fill="none" stroke="currentColor" stroke-width="2"/>';
  });
}

function drawBoot(){
  const copies=new Uint8Array(rows.length);
  latest?.indices.forEach(i=>copies[i]++);
  el('trialCopies').innerHTML=rows.map((_,i)=>{
    const x=18+(i%20)*30,y=18+Math.floor(i/20)*30;
    const k=copies[i];
    return '<rect x="'+(x-13)+'" y="'+(y-13)+'" width="26" height="26" rx="4" fill="'+
      (k>1?orange:k?teal:'var(--grid)')+'" opacity="'+(k ? .3 : .15)+'"/>'+
      label(x,y+5,latest?k:'·');
  }).join('');
  const range=Math.max(.5,...mean.map(Math.abs),...recent.flat().map(Math.abs))*1.1;
  chart('flashMeans','Time (s)','Average current change (pA)',[0,2],[-range/2,range],(x,y,s)=>
    '<g opacity=".13">'+recent.map(a=>s(a,teal,1/rate)).join('')+'</g>'+
    s(mean,teal,1/rate)+(latest?s(latest.mean,orange,1/rate):''));
  let lo=observed-.03,hi=observed+.03;
  for(const v of estimates){lo=Math.min(lo,v);hi=Math.max(hi,v);}
  const width=(hi-lo)/16;
  lo-=width;hi+=width;
  const counts=Array(18).fill(0);
  const bin=v=>Math.min(17,Math.max(0,Math.floor((v-lo)/width)));
  estimates.forEach(v=>counts[bin(v)]++);
  chart('flashHist','Fitted mean amplitude (pA)','Replicates',[lo,hi],[0,Math.max(4,...counts)*1.2],(x,y)=>{
    let ink=line(x(observed),41,x(observed),213,'currentColor','5 4');
    if(!latest) return ink+label(268,116,'Choose One replicate');
    ink+=counts.map((c,i)=>'<rect x="'+x(lo+i*width)+'" y="'+y(c)+'" width="21" height="'+(213-y(c))+'" fill="'+teal+'" opacity=".7"/>').join('');
    return ink+dot(x(latest.amplitude),y(counts[bin(latest.amplitude)])-6,5,orange);
  });
  const avg=estimates.reduce((s,v)=>s+v,0)/Math.max(1,estimates.length);
  const se=Math.sqrt(estimates.reduce((s,v)=>s+(v-avg)**2,0)/(estimates.length-1));
  stats('flashSummary',[['Original fit',fmt(observed)+' pA'],['Replicates',estimates.length],
    ['Distinct trials in latest',latest?new Set(latest.indices).size+' / 80':'—'],['Bootstrap SE',estimates.length>1?fmt(se)+' pA':'—']]);
}
function reset(){
  estimates=[];recent=[];latest=null;random=sequence(28);drawBoot();
}
function series(){
  rows=flashes(flashSeed,val('brightness'));
  mean=rows[0].trace.map((_,j)=>rows.reduce((s,r)=>s+r.trace[j],0)/rows.length);
  observed=detector(mean,'template');
  selected=0;
  el('brightness').nextElementSibling.value=val('brightness').toFixed(1);
  drawFlash();reset();
}
function add(n){
  for(let i=0;i<n;i++){
    latest=resampleFlashes(rows,random);
    estimates.push(latest.amplitude);
    recent.push(latest.mean);
    if(recent.length>30)recent.shift();
  }
  drawBoot();
}
el('brightness').oninput=series;
el('newFlashes').onclick=()=>{flashSeed++;series();};
el('truthFlash').onchange=drawFlash;
el('nextFlash').onclick=()=>{selected=(selected+1)%rows.length;drawFlash();};
el('resetFlash').onclick=reset;
el('oneFlash').onclick=()=>add(1);
el('manyFlash').onclick=()=>add(200);
series();
