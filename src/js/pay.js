import './expand.js';
import {paySummary,payBins,drawPay} from './pay-model.js';
import {line,label,orange,teal} from './plot.js';
const get=id=>document.getElementById(id);
const number=n=>n.toLocaleString('en-US');
const money=v=>v.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:Number.isInteger(v)?0:2,maximumFractionDigits:2});
const compact=v=>Math.abs(v)>=1000000?'$'+ +(v/1000000).toFixed(2)+'M':Math.abs(v)>=1000?'$'+ +(v/1000).toFixed(1)+'k':money(v);
let key,ordered,rows,titles,sample,limits,low,high;
const fields=['low','high'];
function inspect(i){
  const [name,title,base,gross]=sample[i];
  const marker=get('recordPoint');
  if(marker){
    const pos=get('payDots').children[i].dataset.x;
    marker.setAttribute('cx',pos);
  }
  const tip=get('payTip');
  tip.replaceChildren();
  for(const value of [name||'Name withheld by UC',titles[title],'Base '+money(base),'Gross '+money(gross)]){
    const span=document.createElement('span');
    span.textContent=value;
    tip.append(span);
  }
  for(const [j,b] of Array.from(get('payDots').children).entries()) b.classList.toggle('selected',i===j);
}
function draw(){
  sample=drawPay(rows,key);
  const population=paySummary(rows,key),stats=paySummary(sample,key);
  get('payStats').innerHTML=[['Included',number(rows.length)],['Mean',population&&money(population.mean)],['Median',population&&money(population.median)],['Sample mean',stats&&money(stats.mean)],['Sample median',stats&&money(stats.median)]].map(([k,v])=>'<div>'+k+'<strong>'+(v??'—')+'</strong></div>').join('');
  get('payDraw').disabled=rows.length<=50;
  get('payDots').replaceChildren();
  if(!rows.length){
    get('payPlot').innerHTML=label(260,135,'No records in this range.');
    get('payTip').textContent='Widen the inclusion range.';
    get('payLegend').textContent='';
    return;
  }
  const {bins,width,end,overflow}=payBins(rows,key,low,high);
  const top=Math.max(...bins,overflow),x=v=>72+353*(v-low)/(end-low);
  let ink=label(72,24,'Records','start');
  for(const f of [0,.5,1]){
    const y=221-165*f;
    ink+=line(72,y,496,y,'var(--grid)')+label(65,y+4,number(Math.round(f*top)),'end');
  }
  const bar=(a,w,v,c)=>'<rect x="'+a+'" y="'+(221-165*v/top)+'" width="'+w+'" height="'+165*v/top+'" fill="'+c+'"><title>'+number(v)+' records</title></rect>';
  bins.forEach((v,i)=>ink+=bar(x(low+i*width),353/bins.length-1,v,teal));
  if(overflow) ink+=bar(453,36,overflow,'var(--muted)')+label(471,243,'Tail');
  for(const v of [low,(low+end)/2,end]) ink+=label(x(v),243,compact(v),v===end?'end':v===low?'start':'middle');
  for(const [v,color] of [[population.mean,orange],[population.median,'currentColor']]){
    if(v<end) ink+=line(x(v),38,x(v),221,color,'5 3');
  }
  // Stack orange sample marks in their corresponding population bins.
  const positions=new Map();
  const marks=sample.map(r=>{
    const bin=Math.floor((r[key]-low)/width);
    const tail=bin>=bins.length;
    const px=tail?471:x(low+(bin+.5)*width);
    const level=positions.get(px)||0;
    positions.set(px,level+1);
    return {px,level};
  });
  const pitch=Math.min(9,155/Math.max(1,...positions.values()));
  const sampleInk=marks.map(({px,level},i)=>'<circle data-index="'+i+'" cx="'+px+'" cy="'+(216-level*pitch)+'" r="'+Math.min(3.6,pitch*.48)+'" fill="'+orange+'" stroke="var(--paper)" stroke-width=".6"/>').join('');
  get('payPlot').innerHTML=ink+'<g id="sampleInk">'+sampleInk+'</g><circle id="recordPoint" cy="32" r="5" fill="'+orange+'"/>'+label(275,276,(key===2?'Base':'Gross')+' pay in 2025 (USD)');
  get('payLegend').textContent='Bin width '+money(width)+'. '+(overflow?'Tail combines '+number(overflow)+' entries at or above '+money(end)+'. ':'')+
    'Sample shows '+sample.length+' records, ordered from lowest to highest.';
  sample.forEach(([name,title,base,gross],i)=>{
    const b=document.createElement('button');
    const detail=[name||'Name withheld by UC',titles[title],'Base '+money(base),'Gross '+money(gross)].join(' · ');
    b.dataset.x=marks[i].px;
    const point=get('sampleInk').children[i];
    const tooltip=document.createElementNS('http://www.w3.org/2000/svg','title');
    tooltip.textContent=detail;
    point.append(tooltip);
    point.onpointerenter=point.onclick=()=>inspect(i);
    b.title=detail;b.setAttribute('aria-label',detail);
    b.onfocus=b.onpointerenter=b.onclick=()=>inspect(i);
    get('payDots').append(b);
  });
  inspect(Math.floor(sample.length/2));
}
function filter(){
  rows=ordered.filter(r=>low<=r[key]&&r[key]<=high);
  [low,high].forEach((v,i)=>{
    const id=fields[i],slider=get(id);
    get(id+'Pay').value=v;
    slider.value=limits.reduce((best,z,j)=>Math.abs(z-v)<Math.abs(limits[best]-v)?j:best,0);
    slider.setAttribute('aria-valuetext',money(v));
  });
  draw();
}
function reset(){
  key=+get('field').value;
  ordered.sort((a,b)=>a[key]-b[key]);
  low=ordered[0][key];high=ordered.at(-1)[key];
  limits=[low];
  for(let v=Math.ceil(low/5000)*5000;v<high;v+=v<300000?5000:v<1000000?25000:100000) if(v>low)limits.push(v);
  limits.push(high);
  fields.forEach(id=>{
    get(id).max=limits.length-1;
    get(id+'Pay').min=low;get(id+'Pay').max=high;
  });
  filter();
}
async function init(){
  const response=await fetch('src/data/ucla-2025.json');
  if(!response.ok) throw Error('Missing payroll file');
  const data=await response.json();
  titles=data.titles;ordered=data.records;
  for(const id of fields){
    function change(value){
      if(Number.isFinite(value)){
        const v=Math.max(limits[0],Math.min(limits.at(-1),Math.round(value)));
        if(id==='low') low=Math.min(v,high);
        else high=Math.max(low,v);
      }
      filter();
    }
    get(id).oninput=e=>change(limits[+e.target.value]);
    get(id+'Pay').onchange=e=>change(e.target.valueAsNumber);
  }
  get('payDraw').onclick=draw;
  get('allPay').onclick=get('field').onchange=reset;
  reset();
}
init().catch(()=>{get('payLegend').textContent='Could not load the UCLA records. Reload the page through the book server.';});
