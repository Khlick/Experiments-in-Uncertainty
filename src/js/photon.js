import {el,val,fmt,bind,chart,stats,orange,teal,line,dot,path} from './practice-ui.js';
import {rate,record,pulse} from './rod-model.js';
let seed=314;
const drawRod=bind('rodLab',()=>{
  const {dark,control}=record(seed);
  const condition=el('rodLight').value,flash=condition==='flash';
  const extra=el('spontaneous').value==='yes';
  const trace=dark.map((v,i)=>v+(extra?pulse(i/rate-1):0)+(flash?val('rodScale')*pulse(i/rate-2):0));
  el('rodScale').disabled=!flash;
  el('spontaneous').disabled=condition==='light';
  const selected=condition==='light'?record(seed+1).control:trace;
  const plot=(id,data,color,mark)=>chart(id,'Time (s)','Current change (pA)',[0,4],[-1.5,3.5],(x,y,s)=>
    s(data.slice(0,257),color,1/rate)+(mark?line(x(2),41,x(2),213,'currentColor','4 4'):''));
  plot('rodTrace',selected,teal,flash);
  plot('rodControl',control,orange,false);
  stats('rodLabStats',[['Selected peak',fmt(Math.max(...selected.slice(0,257)))+' pA'],['Control peak',fmt(Math.max(...control.slice(0,257)))+' pA']]);
});
el('newRod').onclick=()=>{seed+=7;drawRod();};

import {blackmanPower,rodPower,detrend,integrateBand} from './rod-model.js';
let pairSeed=451;
const drawPSD=bind('rodPSD',()=>{
  const model=el('rodSource').value;
  const {dark,control}=record(pairSeed,model==='equal'?0:.25,model==='slow' ? .98:.9);
  const blackman=el('rodWindow').value==='blackman';
  el('rodLength').disabled=el('rodOverlap').disabled=blackman;
  el('rodLength').parentElement.hidden=el('rodOverlap').parentElement.hidden=blackman;
  const length=val('rodLength'),df=rate/(blackman?1024:length);
  const estimate=x=>{
    const values=el('removeTrend').value==='yes'?detrend(x):x;
    return blackman?blackmanPower(values):rodPower(values,length,el('rodWindow').value==='hann',val('rodOverlap'));
  };
  const a=estimate(dark),b=estimate(control.map(v=>v*val('controlScale')));
  const delta=a.psd.map((v,k)=>v-b.psd[k]);
  const method=el('subtractMode').value;
  const net=delta.map(v=>method==='clip'?Math.max(v,0):method==='abs'?Math.abs(v):v);
  const top=Math.max(...a.psd,...b.psd);
  const plot=(id,series,min)=>chart(id,'Frequency (Hz)','Power density (pA²/Hz)',[0,10],[min,top],(x,y,s)=>
    series.map((arr,i)=>s(arr.slice(0,10/df+1),i?orange:teal,df)).join('')+line(x(1),41,x(1),213,'currentColor','4 3'));
  plot('rodSpectra',[a.psd,b.psd],0);
  plot('difference',[net],Math.min(-.001,...net));
  const area=(lo,hi)=>fmt(integrateBand(net,df,lo,hi))+' pA²';
  stats('rodPSDStats',[['Segments',a.count],['Spacing',df+' Hz'],['Weighted mean square',fmt(a.ms)+' pA²'],['Full dark PSD sum × Δf',fmt(a.psd.reduce((u,v)=>u+v)*df)+' pA²'],['0–1 Hz',area(0,1)],['1–10 Hz',area(1,10)]]);
});
el('repeatPSD').onclick=()=>{pairSeed+=5;drawPSD();};

import {noise,detector,roc} from './rod-model.js';
let trial=Math.floor(Math.random()*400),guess=null;
const classify=bind('rodDecision',()=>{
  const threshold=val('criterion'),pi=val('arrival')/100;
  const method=el('detector').value,rho=val('memoryRod');
  const scores=Array.from({length:400},(_,i)=>{
    const hit=i%2===1;
    const trace=noise(128,.35,rho,3191+i*997).map((v,j)=>v+(hit ? .65*pulse(j/rate-.25):0));
    return {trace,hit,score:detector(trace,method)};
  });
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
