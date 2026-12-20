import './expand.js';
import {playback} from './playback.js';
import {grid,line,path,label,dot,teal,orange} from './plot.js';
import {exact} from './thermal-model.js';
import {averageTemp,hotTime,hotChance,sampleTime,summary,posterior,density,propose,diagnostics} from './monte-model.js';

const get=id=>document.getElementById(id);
const fmt=x=>Number.isFinite(x)?Number(x.toPrecision(4)):'—';
const pct=x=>Number.isFinite(x)?fmt(100*x)+'%':'—';
const purple='var(--muted)';
function results(id,items){
  get(id+'Stats').innerHTML=items.map(([key,value])=>'<div>'+key+'<strong>'+value+'</strong></div>').join('');
}
function frame(x0,x1,top,title,axis,low=0){
  const x=v=>55+350*(v-x0)/(x1-x0),y=v=>224-184*(v-low)/(top-low);
  let ink=label(55,21,title,'start')+label(230,272,axis);
  for(const v of grid(low,top,4)) ink+=line(55,y(v),405,y(v),'var(--grid)')+label(48,y(v)+5,+v.toPrecision(3),'end');
  for(const v of grid(x0,x1,4)) ink+=label(x(v),246,+v.toFixed(2));
  return {x,y,ink};
}
function coolingPlot(id,draws,tail){
  const {x,y,ink}=frame(0,60,100,'Temperature (°C)','Reading time (s)');
  let marks=ink;
  if(tail){
    marks+='<rect x="55" y="40" width="35" height="184" fill="'+teal+'" opacity=".14"/>';
    marks+=line(x(0),y(90),405,y(90),'currentColor','4 4')+label(400,y(90)-5,'90 °C','end');
    marks+=line(x(hotTime),40,x(hotTime),224,orange,'3 3');
  }
  marks+=path(grid(0,60,120).map(t=>[x(t),y(exact(t))]),teal);
  if(!tail&&draws.length<=32){
    for(let i=0;i<draws.length;i++){
      const t=60*(i+.5)/draws.length;
      marks+='<rect x="'+(x(t)-3)+'" y="'+(y(exact(t))-3)+'" width="6" height="6" fill="var(--paper)" stroke="'+teal+'" stroke-width="1.5"/>';
    }
  }
  for(const r of draws.slice(-80)) marks+=dot(x(r.time),y(r.T),2.6,tail&&r.event?orange:purple);
  const last=draws.at(-1);
  if(last) marks+=line(x(last.time),224,x(last.time),y(last.T),orange,'4 3')+dot(x(last.time),y(last.T),5,orange);
  get(id+'Plot').innerHTML=marks;
}
function running(id,values,target){
  const tail=id==='rare',end=Math.max(4,Math.ceil(values.length/4)*4);
  const top=tail?Math.max(.08,...values)*100:100;
  const {x,y,ink}=frame(0,end,top,tail?'Estimated chance (%)':'Mean temperature (°C)','Number of readings',tail?0:20);
  const scale=v=>y(tail?v*100:v);
  let marks=ink+line(55,scale(target),405,scale(target),teal,'5 4');
  if(values.length){
    const stride=Math.ceil(values.length/350);
    const points=[];
    values.forEach((v,i)=>{if(i%stride===0||i===values.length-1) points.push([x(i+1),scale(v)]);});
    marks+=path(points,orange)+dot(...points.at(-1),5,orange);
  }
  get(id+'History').innerHTML=marks;
}
function readings(id,draws){
  const tail=id==='rare',n=draws.length,r=draws.at(-1);
  const vals=draws.map(row=>tail?row.contribution:row.T);
  const {mean,se}=summary(vals);
  let total=0;
  const values=vals.map((v,i)=>(total+=v)/(i+1));
  coolingPlot(id,draws,tail);
  running(id,values,tail?hotChance:averageTemp);
  let note='Choose Next for one simulated reading. Play repeats the experiment.';
  if(r){
    note='<strong>Reading '+n+'</strong> · '+fmt(r.time)+' s gives '+fmt(r.T)+' °C. ';
    note+=tail?(r.event?'Above 90 °C. ':'Below or at 90 °C. ')+'Indicator × weight = '+Number(r.event)+' × '+fmt(r.weight)+' = '+fmt(r.contribution)+'.':
      'Add that value to the previous total and divide the new sum by '+n+'.';
  }
  if(tail){
    const hits=draws.filter(row=>row.event).length;
    if(n&&!hits) note+=' No hits yet. A zero count cannot rule out a rare event.';
    results(id,[['Hot readings',hits+' / '+n],['Raw fraction',pct(hits/n)],['Weighted chance',pct(mean)],['Exact chance',pct(hotChance)],['SE (percentage points)',hits&&hits<n?fmt(100*se):'—']]);
  }else{
    let midpoint=0;
    for(let i=0;i<n;i++) midpoint+=exact((i+.5)*60/n)/n;
    results(id,[['Readings',n],['Random mean (°C)',fmt(mean)],['Estimated SE (°C)',fmt(se)],['Midpoint mean (°C)',n?fmt(midpoint):'—'],['Exact mean (°C)',fmt(averageTemp)]]);
  }
  get(id+'Note').innerHTML=note;
}
function chain(draws){
  const n=draws.length,last=draws.at(-1),warm=+get('warm').value;
  const xs=draws.slice(warm).map(r=>r.value);
  const d=diagnostics(xs);
  const counts=Array(25).fill(0);
  for(const v of xs) counts[Math.floor(v*25)]++;
  const heights=counts.map(c=>25*c/(xs.length||1));
  const {x,y,ink}=frame(0,1,Math.max(5,...heights),'Posterior density','Chance p of a taller crossed plant');
  let marks=ink;
  heights.forEach((h,i)=>{
    marks+='<rect x="'+x(i/25)+'" y="'+y(h)+'" width="13" height="'+(224-y(h))+'" fill="'+orange+'" opacity=".55"/>';
  });
  marks+=path(grid(0,1,200).map(p=>[x(p),y(density(p))]),teal);
  const current=last?.value??+get('start').value;
  if(last){
    const proposed=x(Math.max(0,Math.min(1,last.candidate)));
    marks+=line(x(last.current),y(density(last.current)),proposed,y(last.ratio?density(last.candidate):0),purple,'4 3');
    marks+=dot(proposed,y(last.ratio?density(last.candidate):0),7,purple);
  }
  get('chainPlot').innerHTML=marks+dot(x(current),y(density(current)),4.5,orange);
  const first=Math.max(0,n-100);
  const trace=frame(first,Math.max(20,n),1,'Stored p','Proposal number');
  const positions=[+get('start').value,...draws.map(r=>r.value)].slice(first);
  const coords=positions.map((v,i)=>[trace.x(first+i),trace.y(v)]);
  get('chainHistory').innerHTML=trace.ink+line(55,trace.y(posterior.mean),405,trace.y(posterior.mean),teal,'4 4')+
    path(coords,orange)+dot(...coords.at(-1),5,orange);
  get('chainNote').innerHTML=!last?'Choose Next. The orange point starts at p = '+current+'. The starting point is excluded from the histogram.':
    '<strong>Proposal '+n+' · '+(last.accepted?'Accept':'Reject')+'</strong> · From '+fmt(last.current)+' try '+fmt(last.candidate)+
    (last.candidate<=0||last.candidate>=1?' (outside the open interval). ':'. ')+
    'Random draw '+fmt(last.coin)+(last.accepted?' < ':' ≥ ')+'acceptance probability '+fmt(last.ratio)+
    '. '+(last.accepted?'Move to ':'Count the old value again at ')+fmt(current)+'.';
  results('chain',[['Retained',xs.length],['Accepted (all)',pct(draws.filter(r=>r.accepted).length/n)],['Mean p',fmt(d.mean)],['Exact mean',fmt(posterior.mean)],['Approx. ESS',fmt(d.ess)],['Monte Carlo SE',fmt(d.se)]]);
  let ac=label(44,18,'Lag correlation','start')+line(44,76,604,76,'currentColor');
  for(const v of [-1,0,1]) ac+=label(36,81-44*v,v,'end');
  for(let lag=0;lag<=30;lag+=5) ac+=label(49+18*lag,140,lag);
  ac+=label(585,18,'Lag k →','end');
  d.acf.forEach((v,i)=>{ac+='<rect x="'+(44+18*i)+'" width="10" y="'+(76-Math.max(0,v)*44)+'" height="'+Math.abs(v*44)+'" fill="'+teal+'"/>';});
  get('lags').innerHTML=ac;
  get('batch').textContent=d.size?'Using '+d.count+' full batches of '+d.size+' consecutive values. Compare the lag bars with the batch length.':'Add at least 256 retained values with variation to estimate Monte Carlo error.';
  if(d.size && d.acf.at(-1)>.3) get('batch').textContent+=' Correlation is still high at lag 30. Short batches can underestimate uncertainty. Try a different jump radius and compare fresh runs.';
}
for(const root of document.querySelectorAll('[data-experiment]')){
  const id=root.id;
  let rows=[],index=0;
  const render=i=>{
    index=i;
    const current=rows.slice(0,i);
    for(const b of root.querySelectorAll('[data-add]')) b.disabled=i===rows.length;
    if(id==='chain') chain(current);
    else readings(id,current);
  };
  const show=playback(id,render,750);
  function reset(){
    rows=[];
    const q=id==='rare'?Number(get('mass').value)/100:.1;
    if(id==='rare') get('massOut').value=pct(q);
    let state;
    const width=id==='chain'?+get('width').value:0;
    if(id==='chain'){
      state=+get('start').value;
      for(const key of ['start','width']) get(key+'Out').value=get(key).value;
    }
    for(let i=0;i<10000;i++){
      if(id==='chain'){
        const r=propose(state,width,Math.random(),Math.random());
        state=r.value;
        rows.push(r);
      }else rows.push(sampleTime(Math.random(),q));
    }
    show(rows.length);
  }
  root.querySelector('[data-new]').onclick=reset;
  for(const b of root.querySelectorAll('[data-add]')) b.onclick=()=>show(rows.length,index+Number(b.dataset.add));
  for(const control of root.querySelectorAll('.inputs input')) control.oninput=()=>{
    if(control.id==='warm'){
      get('warmOut').value=control.value;
      show(rows.length,index);
    }else reset();
  };
  reset();
}
