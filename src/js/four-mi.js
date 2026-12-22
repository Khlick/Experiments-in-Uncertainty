import {fourOutcomes} from './mi-bias.js';
import {shuffle} from './association.js';
import './expand.js';

const lab=document.querySelector('#fourMI');
const find=s=>lab.querySelector(s);
const svg=find('svg'), play=find('#fourPlay'), step=find('#fourStep'), all=find('#fourAll');
const speed=find('#fourSpeed'), metrics=find('.metrics'), inspection=find('.fourInspect');
const outcomes=fourOutcomes();
const keys=[...new Set(outcomes.map(row=>row.key))].sort();
const x=key=>48+544*Number(key);
const letters='ABCD';
const cell=(side,i)=>[80+426*side+54*(i%2),62+48*Math.floor(i/2)];
const spot=(key,n)=>[x(key)+(n%5-2)*8,358-8*Math.floor(n/5)];
const text=(x,y,value,color='currentColor')=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${color}">${value}</text>`;
const dot=([x,y],r,color)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="var(--${color})"/>`;
const between=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
let order,done,phase,frame,last,continuous,selected;

svg.innerHTML=`<g class="tables"></g>
  <path d="M25 365H615" stroke="var(--grid)" stroke-width="2"/>
  ${text(320,406,'Mutual information (bits)')}
  <g class="dots"></g><g class="moving"></g>
  ${keys.map(key=>`<g role="button" tabindex="0" aria-label="Inspect ${+Number(key).toFixed(3)} bits">
    <rect x="${x(key)-29}" y="184" width="58" height="206" fill="transparent"/>
    ${text(x(key),384,+Number(key).toFixed(3))}</g>`).join('')}`;
const stacks=[...svg.querySelectorAll('[role=button]')];
stacks.forEach((stack,i)=>{
  const inspect=()=>{selected=keys[i];showTables();};
  stack.onclick=stack.onmouseenter=stack.onfocus=inspect;
  stack.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();inspect();}};
});
const rows=key=>order.slice(0,done).filter(r=>r.key===key);
function showTables(){
  const group=rows(selected);
  const tables=new Map();
  for(const row of group){
    const id=row.counts.join('');
    tables.set(id,(tables.get(id)||0)+1);
  }
  stacks.forEach((el,i)=>el.setAttribute('aria-pressed',keys[i]===selected));
  inspection.querySelector('p').textContent=selected===null?'Select a stack to see its cell counts and multiplicities.':
    +Number(selected).toFixed(4)+' bits · '+group.length+' sequences so far · '+tables.size+' distinct tables';
  inspection.querySelector('div').innerHTML=[...tables].map(([id,n])=>
    '<div><span>'+[...id].map(c=>'<b>'+c+'</b>').join('')+'</span> × '+n+'</div>').join('');
}
function results(){
  const mean=done?(order.slice(0,done).reduce((sum,r)=>sum+r.bits,0)/done).toFixed(4):'—';
  metrics.innerHTML=['Observed MI','Bootstrap mean','Estimated bias'].map((name,i)=>
    '<div>'+name+'<output>'+(i?mean:'0.0000')+' bits</output></div>').join('');
  find('.dots').innerHTML=keys.map(key=>{
    const group=rows(key);
    return group.map((_,i)=>dot(spot(key,i),3.3,'teal')).join('')+
      text(x(key),spot(key,Math.max(0,group.length-1))[1]-11,group.length);
  }).join('');
  play.disabled=step.disabled=all.disabled=done===256;
  showTables();
}
function draw(){
  const active=phase>0;
  const row=order[active?done:done-1];
  const count=active?Math.min(4,Math.floor(phase)):row?4:0;
  const picked=row?.picks.slice(0,count)??[];
  const current=active && count<4?row.picks[count]:-1;
  let ink=text(107,24,'Original')+text(533,24,'Resample')+text(320,43,done+' / 256 evaluated')
    +text(107,164,'MI = 0 bits','var(--orange)')+text(533,164,count===4?'MI* = '+row.bits.toFixed(4):'MI* = —','var(--teal)');
  for(let i=0;i<4;i++){
    for(let side=0;side<2;side++){
      const [cx,cy]=cell(side,i);
      const n=side?picked.filter(v=>v===i).length:1;
      ink+=`<rect x="${cx-26}" y="${cy-23}" width="52" height="46" rx="4" fill="var(--teal)" fill-opacity="${.04+n*.13}" stroke="var(--${!side && i===current?'orange':'grid'})" stroke-width="2"/>`
        +text(cx,cy+6,side?n:letters[i]+'  1');
    }
    ink+=text(251+46*i,128,i<count?letters[picked[i]]:'–');
  }
  find('.tables').innerHTML=ink;
  let moving='';
  if(current>=0) moving=dot(between(cell(0,current),cell(1,current),phase-count),8,'orange');
  if(active && phase>=4.5) moving=dot(between([533,170],spot(row.key,rows(row.key).length),phase-4.5),5,'orange');
  find('.moving').innerHTML=moving;
}
function pause(){
  cancelAnimationFrame(frame);
  frame=null;
  play.textContent='Play';
}
function tick(now){
  phase+=Math.min(100,now-last)*Number(speed.value)/480;
  last=now;
  if(phase>=5.5){
    phase=0;
    done++;
    results();
    if(!continuous || done===256) pause();
  }
  draw();
  if(frame!==null) frame=requestAnimationFrame(tick);
}
function start(repeat){
  pause();
  continuous=repeat;
  last=performance.now();
  play.textContent='Pause';
  frame=requestAnimationFrame(tick);
}
function finish(total){
  pause();
  phase=0;
  done=total;
  if(!total){order=shuffle(outcomes);selected=null;}
  results();
  draw();
}
speed.oninput=()=>speed.nextElementSibling.value=speed.value+'×';
play.onclick=()=>frame?pause():start(true);
step.onclick=()=>start(false);
all.onclick=()=>finish(256);
find('#fourReset').onclick=()=>finish(0);
document.addEventListener('visibilitychange',()=>{if(document.hidden) pause();});
finish(0);

