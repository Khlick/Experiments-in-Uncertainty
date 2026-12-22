import {coinPath,stoppingRule,firstCrossing} from './stop-rule.js';
import {get,num,fmt,pct,results,listen,stream} from './study-ui.js';
import {normal,gaussian,cutoff} from './sampling.js';
import {alphaControl} from './rejection.js';
import {line,label,dot,path,orange,teal} from './plot.js';
import {pairs,discoveries,twoTail} from './study-model.js';

const alpha=alphaControl(get('effectPlot'),effect,'effectAlpha');
function effect(){
  const delta=num('delta'),sd=num('sd'),n=num('size'),limit=num('margin');
  const se=sd*Math.sqrt(2/n),p=twoTail(delta/se),level=num('level')/100;
  const half=cutoff(gaussian,level)*se,lo=delta-half,hi=delta+half;
  const extent=Math.max(2*limit,Math.abs(delta)+half)*1.1,x=v=>245+203*v/extent;
  let ink=label(245,25,'Difference in mean cycle time (B − A, seconds)');
  ink+='<rect x="'+x(-limit)+'" y="55" width="'+(x(limit)-x(-limit))+'" height="133" fill="'+teal+'" opacity=".16"/>';
  for(const v of [-limit,0,limit]) ink+=line(x(v),55,x(v),188,'currentColor',v?'4 4':'');
  ink+=label(245,48,'0')+line(x(lo),120,x(hi),120)+dot(x(delta),120,6,orange);
  for(const v of [lo,hi]) ink+=line(x(v),107,x(v),133)+label(x(v),v===lo?97:154,fmt(v));
  ink+=label(245,212,'Negligible range · −'+limit+' to +'+limit+' s');
  ink+=label(42,240,'B faster','start')+label(448,240,'B slower','end');
  get('effectPlot').innerHTML=ink;
  const conclusion=lo>limit?'The interval lies entirely beyond the slowdown limit.':hi< -limit?'The interval supports a meaningful speedup.':lo>=-limit&&hi<=limit?'The entire interval fits within the negligible range.':'The interval overlaps a practical boundary. A consequential change remains plausible.';
  get('effectNote').textContent=(p<=alpha.value/100?'Reject equal means. ':'Insufficient evidence to reject equal means. ')+conclusion;
  results('effectStats',[['Observed change',delta+' s'],['Standardized change',fmt(delta/sd)],['Standard error',fmt(se)+' s'],['Two-sided p',p<.0001?'< 0.0001':fmt(p)]]);
}
listen('delta sd size margin level',effect);effect();

const methods=['none','bonf','holm','bh'];
const names=['Unadjusted','Bonferroni','Holm','Benjamini–Hochberg'];
let experiments=[];
const familyAlpha=alphaControl(get('familyPlot'),render,'familyAlpha');
function draw(){
  const means=Array.from({length:num('groups')},()=>normal());
  experiments.push(pairs(means));
}
function render(){
  const alpha=num('familyAlpha')/100,chosen=num('correction');
  const last=experiments.at(-1)||[],n=num('groups'),width=216/n;
  const count=discoveries(last,methods[chosen],alpha);
  const detected=last.slice(0,count);
  let ink='';
  for(let i=0;i<n;i++){
    ink+=label(100+width*(i+.5),30,i+1)+label(83,50+width*(i+.5),i+1);
    for(let j=0;j<n;j++){
      if(i>=j) continue;
      const hit=detected.some(t=>t.i===i&&t.j===j);
      ink+='<rect x="'+(100+width*i)+'" y="'+(45+width*j)+'" width="'+(width-2)+'" height="'+(width-2)+'" fill="'+(hit?'var(--reject)':last.length?teal:'var(--grid)')+'" opacity="'+(hit?1:.4)+'"/>';
      if(hit) ink+=label(99+width*(i+.5),49+width*(j+.5),'×');
    }
  }
  ink+=label(210,292,'One square per pair of groups');
  get('familyPlot').innerHTML=ink;
  results('familyStats',methods.map((m,j)=>[names[j],pct(experiments.filter(t=>discoveries(t,m,alpha)>0).length/experiments.length)]));
  get('familyNote').textContent=experiments.length?experiments.length+' experiments · '+names[chosen]+' flagged '+count+' of '+last.length+' pairs in the latest one. Smallest raw p ≈ '+fmt(last[0].p)+'. Every flag here is a false alarm.':'One draw generates all '+n*(n-1)/2+' comparisons in one experiment. All true means are equal.';
}
const stop=stream('family',draw,render);
function clear(){stop();experiments=[];render();}
listen('groups',clear);listen('correction',render);
get('familyReset').onclick=clear;clear();

const sequences=[];
let review=false;
const lookAlpha=alphaControl(get('spacing').closest('label'),updateRules,'lookAlpha');
const ruleNames=['Final only','Repeated','Bonferroni'];
let rules;
function updateRules(){
  const step=num('spacing'),alpha=+lookAlpha.value/100;
  rules=[stoppingRule(100,100,alpha),stoppingRule(100,step,alpha),stoppingRule(100,step,alpha*step/100)];
  for(const rule of rules) rule.hits=sequences.filter(row=>firstCrossing(row,rule)>=0).length;
  showLooks();
}
function sequence(){
  review=false;
  const row=coinPath(100);
  sequences.push(row);
  for(const rule of rules) if(firstCrossing(row,rule)>=0) rule.hits++;
}
function showLooks(){
  const example=review?sequences.findIndex(row=>firstCrossing(row,rules[1])>=0&&firstCrossing(row,rules[0])<0):-1;
  const row=example>=0?sequences[example]:sequences.at(-1),rule=rules[num('rule')];
  get('earlyLook').disabled=!sequences.length||num('spacing')===100;
  get('lastLook').disabled=!review;
  const crossing=row?firstCrossing(row,rule):-1;
  const top=Math.max(70,Math.ceil((row?.[100]||0)/10)*10);
  const x=t=>45+520*t/100,y=k=>242-204*k/top;
  let ink=label(16,18,'Tails','start')+label(305,286,'Flips');
  for(let k=0;k<=top;k+=10) ink+=line(45,y(k),565,y(k),'var(--grid)')+label(38,y(k)+5,k,'end');
  for(let t=0;t<=100;t+=10) ink+=label(x(t),263,t);
  ink+=line(x(0),y(0),x(100),y(50),'currentColor','4 4');
  if(row) ink+=path(row.map((k,t)=>[x(t),y(k)]),teal);
  rule.boundaries.forEach((k,t)=>{
    if(k===null||k>t) return;
    ink+='<g><title>'+t+' flips · flag at '+k+' tails</title>'+line(x(t),y(k),x(t),38,'var(--reject)','2 4')+dot(x(t),y(k),4,'var(--reject)')+'</g>';
  });
  if(crossing>=0) ink+='<circle cx="'+x(crossing)+'" cy="'+y(row[crossing])+'" r="8" fill="none" stroke="'+orange+'" stroke-width="3"/>';
  ink+=label(565,18,'Final cutoff · '+rule.boundaries[100]+' tails','end');
  get('lookPlot').innerHTML=ink;
  get('lookNote').textContent=sequences.length+' sequences · '+(review?(example>=0?'Selected #'+(example+1)+' · ':'No early-only alarm found. Showing latest · '):'')+(row?
    (crossing>=0?'Alarm at flip '+crossing+' with '+row[crossing]+' tails':'No alarm')+' · Finished with '+row[100]+' tails.':
    'Choose One sequence to follow a fair coin.');
  get('lookStats').innerHTML=rules.map((r,i)=>'<div>'+ruleNames[i]+'<strong>'+pct(r.risk)+' exact</strong>'+
    (row?pct(r.hits/sequences.length)+' simulated':'—')+'</div>').join('');
}
const pauseLooks=stream('looks',sequence,showLooks);
get('earlyLook').onclick=()=>{pauseLooks();review=true;get('rule').value='1';showLooks();};
get('lastLook').onclick=()=>{review=false;showLooks();};
get('spacing').onchange=()=>{review=false;updateRules();};
get('rule').onchange=showLooks;
get('looksReset').onclick=()=>{pauseLooks();review=false;sequences.length=0;updateRules();};
updateRules();
