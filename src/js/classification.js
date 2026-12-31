import {axes,listen} from './study-ui.js';
import {shortcuts} from './review-ui.js';
import {line,dot as marker} from './plot.js';
import {fleetExperiment} from './fleet-model.js';
import {classifiers,rank,group,summarize,frontier,costRule} from './classification-model.js?v=9';

const models=classifiers(fleetExperiment());
const $=id=>document.getElementById(id);
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const pct=v=>v===null?'undefined':(100*v).toFixed(1)+'%';
const action=r=>r.review?'Inspect':r.flagged?'No slot':'Below';
const teal='var(--teal)',orange='var(--orange)';
let revealed=false,selected='D29-87',rows=[];
for(let day=72;day<=95;day++)$('period').add(new Option('Day '+day,day));
const dot=(x,y,r,color,attrs='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" ${attrs}/>`;
const ring=(x,y)=>dot(x,y,7,'none','stroke="currentColor" stroke-width="2"');
const label=(x,y,s)=>`<text x="${x}" y="${y}" text-anchor="middle">${s}</text>`;

function sortPlot(stats,animate){
  const svg=$('sorting');
  svg.setAttribute('viewBox','0 0 500 '+(revealed?410:155));
  const X=s=>32+436*s;
  let html='<path d="M32 117H468" stroke="currentColor"/>';
  for(let i=0;i<=100;i+=20)html+=label(X(i/100),140,i+'%');
  html+=`<path d="M${X($('threshold').value/100)} 6v111" stroke="${orange}" stroke-width="2" stroke-dasharray="5 4"/>`;
  const cells={};
  if(revealed){
    ['hit','extra','miss','clear'].forEach((key,i)=>{
      const x=8+i%2*246,y=155+Math.floor(i/2)*127;
      const name=['Hit','Extra inspection','Miss','Correct skip'][i];
      const step=Math.min(10,Math.sqrt(210*68/Math.max(1,stats[key])));
      cells[key]={x,y,step,n:0,cols:Math.floor(218/step)};
      html+=`<rect x="${x}" y="${y}" width="237" height="119" rx="8" fill="var(--panel)" stroke="var(--line)"/>`+label(x+118,y+24,name+' · '+stats[key]);
    });
  }
  const stacks=new Map();
  let overlay='';
  for(const r of rows){
    const x=X(r.score),bin=Math.round(x/9);
    const level=stacks.get(bin)||0;
    stacks.set(bin,level+1);
    const y=110-level*100/Math.max(11,heights[bin]);
    html+=dot(x,y,rows.length>48?2:3.6,r.review?teal:'none',`stroke="${teal}" opacity="${r.review?1:.55}"`);
    if(r.id===selected)overlay+=ring(x,y);
    if(!revealed)continue;
    const c=cells[group(r)],j=c.n++;
    const dx=c.x+10+(j%c.cols+.5)*c.step,dy=c.y+35+(Math.floor(j/c.cols)+.5)*c.step;
    const mark=dot(dx,dy,c.step*.38,r.fault?orange:teal);
    if(animate&&!motion.matches){
      html+=`<g>${mark}<animateTransform attributeName="transform" type="translate" from="${x-dx} ${y-dy}" to="0 0" begin="0s" dur="${.55+.5*r.score}s" fill="freeze"/></g>`;
    }else html+=mark;
    if(r.id===selected)overlay+=ring(dx,dy);
  }
  svg.innerHTML=html+overlay;
  if(animate&&!motion.matches)svg.setCurrentTime(0);
}

function plotCurve(stats,r,capacity){
  const points=frontier(rows,capacity);
  const xy=p=>[39+288*p.recall,142-125*p.precision];
  let html='<path d="M39 17V142H327" fill="none" stroke="currentColor"/>'+
    label(17,22,'100%')+label(20,146,'0')+label(322,160,'100%')+label(180,170,'Recall')+label(84,13,'Precision');
  const eligible=rows.filter(a=>a.day===r.day).indexOf(r)<capacity;
  const entry=points.find(p=>p.threshold===r.score);
  let key='';
  if(stats.recall===null)key='No shutdowns in this period. Recall is undefined.';
  else if(!capacity)key='No inspection slots. Precision is undefined at every threshold.';
  else{
    for(const point of points)html+=dot(...xy(point),points.length>100?1.7:3,teal);
    if(stats.precision!==null)html+=dot(...xy(stats),5,orange);
    if(eligible&&entry)html+=ring(...xy(entry));
    key='Teal dots show attainable decisions. '+(stats.precision===null?'No inspections at this threshold. ':'Orange marks your decision. ')+
      (eligible?'The ring marks where the selected instrument enters as the threshold falls.':'The selected instrument ranks outside the daily limit at every threshold.');
  }
  $('curve').innerHTML=html;
  $('curveKey').textContent=key;
}

let heights;
function render(animate=false){
  const capacity=+$('slots').value,threshold=+$('threshold').value/100;
  $('slotValue').value=capacity;
  $('thresholdValue').value=Math.round(100*threshold)+'%';
  rows=models.decide($('method').value,{threshold,capacity},revealed)
    .filter(r=>$('period').value==='all'||r.day===+$('period').value).sort(rank);
  if(!rows.some(r=>r.id===selected))selected=rows[0].id;
  heights={};
  for(const r of rows){
    const bin=Math.round((32+436*r.score)/9);
    heights[bin]=(heights[bin]||0)+1;
  }
  const flags=rows.filter(r=>r.flagged).length,n=rows.filter(r=>r.review).length;
  $('counts').textContent=rows.length+' scores · '+flags+' flagged · '+n+' inspected · '+(flags-n)+' without a slot';
  $('again').disabled=!revealed;
  $('reveal').disabled=revealed;
  $('curvePanel').hidden=!revealed;
  $('queue').innerHTML=rows.map(r=>`<button tabindex="-1" aria-pressed="false" data-id="${r.id}"><span>${r.device} · ${r.day}</span><span>${pct(r.score)}</span><span>${action(r)}</span></button>`).join('');
  highlight(animate);
  const button=$('queue').querySelector('[aria-pressed=true]');
  $('queue').scrollTop=button.offsetTop-$('queue').firstChild.offsetTop-$('queue').clientHeight+button.offsetHeight;
}
function highlight(animate){
  const r=rows.find(a=>a.id===selected);
  const q=$('queue');
  const previous=q.querySelector('[aria-pressed=true]');
  if(previous){
    previous.tabIndex=-1;
    previous.setAttribute('aria-pressed','false');
  }
  const button=q.querySelector('[data-id="'+selected+'"]');
  button.setAttribute('aria-pressed','true');
  button.tabIndex=0;
  $('case').textContent=r.device+' on day '+r.day+' · '+action(r)+(revealed?(r.fault?' · Shutdown':' · No shutdown'):'')+
    ' · '+rows.filter(a=>a.score===r.score).length+' with this score.';
  const stats=revealed?summarize(rows):null;
  sortPlot(stats,animate);
  $('result').textContent='';
  if(!revealed)return;
  $('result').textContent=`Precision ${pct(stats.precision)} · Recall ${pct(stats.recall)}. Of ${stats.miss} misses, ${stats.miss-stats.blocked} were below threshold and ${stats.blocked} lacked a slot.`;
  plotCurve(stats,r,+$('slots').value);
}
$('queue').onkeydown=e=>{
  const next={ArrowDown:e.target.nextElementSibling,ArrowUp:e.target.previousElementSibling,
    Home:$('queue').firstElementChild,End:$('queue').lastElementChild}[e.key];
  if(next){
    e.preventDefault();
    next.focus();
    next.click();
  }
};
$('queue').onclick=e=>{
  const button=e.target.closest('button');
  if(button){selected=button.dataset.id;highlight(false);}
};
for(const id of ['period','method','slots','threshold'])$(id).oninput=()=>render();
$('reveal').onclick=()=>{revealed=true;render(true);};
$('again').onclick=()=>highlight(true);
function preset(name){
  revealed=name!=='reset';
  const compare=['open','limited'].includes(name);
  if(!compare){
    $('method').value=['tree','temperature','bag','forest'].includes(name)?name:'logistic';
    $('threshold').value=10;
  }
  $('period').value=['morning','reset'].includes(name)?87:'all';
  $('slots').value=name==='open'?48:4;
  selected='D29-87';
  render(revealed);
}
$('restart').onclick=()=>preset('reset');
document.querySelectorAll('[data-example]').forEach(b=>b.onclick=()=>{
  preset(b.dataset.example);
  $('method').focus({preventScroll:true});
  $('dispatch').scrollIntoView({block:innerHeight<$('dispatch').offsetHeight?'start':'center',behavior:motion.matches?'instant':'smooth'});
});
preset('reset');

function budget(){
  const miss=+$('penalty').value,slots=+$('capacity').value;
  const falseOnly=$('billing').value==='false';
  const forecasts=models.decide($('costModel').value,{},true);
  const result=costRule(forecasts,miss,slots,falseOnly);
  const {threshold,billed,inspected,missed,total,waiting}=result;
  $('price').value=miss;
  $('places').value=slots;
  // Show enough risk beyond the break-even point to see both decisions.
  const end=Math.ceil(50*threshold)/25;
  const {x,y,ink}=axes([0,end*100],[0,end*miss],'Expected cost per device','Shutdown risk (%)');
  const cross=x(100*threshold),height=y(miss*threshold);
  $('expenses').innerHTML=ink+
    line(x(0),y(0),x(end*100),y(end*miss),orange)+
    line(x(0),y(1),x(end*100),y(falseOnly?1-end:1),teal)+
    line(cross,height,cross,y(0),'currentColor','4 4')+marker(cross,height,5,'currentColor');
  $('cutoff').textContent='Flag at '+Number((threshold*100).toFixed(2))+'% or above';
  $('bill').textContent=(inspected+waiting)+' flags · '+inspected+' inspected · '+waiting+' without a slot. '+
    billed+' charged visits and '+missed+' missed shutdowns costing '+miss*missed+' units.';
  $('paid').textContent='Total over 24 mornings · '+total+' units';
}
listen('costModel billing penalty capacity',budget);
shortcuts(name=>{
  $('billing').value=name==='false'?'false':'all';
  $('penalty').value=10;
  $('capacity').value=name==='open'?48:4;
  $('costModel').value='logistic';
  budget();
  return 'billing';
},'cost');
budget();
