import {get,num,axes} from './study-ui.js';
import {dot,line,path,grid,teal,orange,label} from './plot.js';
import {training} from './tree-model.js?v=8';
import {makeForest,performance as scores,inclusion,side,varianceRatio} from './forest-model.js';
import {shortcuts} from './review-ui.js?v=8';

const {x,y,ink}=axes([0,18],[0,1.8],'Vibration (mm/s)','Temperature above setpoint (°C)');
const Y=v=>y(v/10),purple='var(--crest)';
const pct=n=>(100*n).toFixed(1)+'%';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const size=()=>num('sampleSize');
const create=()=>makeForest({size:size(),depth:num('forestDepth'),randomize:get('method').value==='forest'});
let forest=create(),pending=null,playing=false,paused=false,frame=0,progress=0,lastTime=0;

function mark(i,a,b){
  return training[i].fault?`<path d="M${a} ${b-6}l6 6-6 6-6-6Z" fill="${orange}"/>`:dot(a,b,5,teal);
}
function partition(node,bounds=[0,18,0,18],depth=0,out=[]){
  const [l,r,b,t]=bounds;
  if(!node.children)return out;
  const c=node.cut,vertical=node.key==='t';
  out.push({depth,coords:vertical?[x(c),Y(b),x(c),Y(t)]:[x(l),Y(c),x(r),Y(c)]});
  partition(node.children[0],vertical?[l,c,b,t]:[l,r,b,c],depth+1,out);
  partition(node.children[1],vertical?[c,r,b,t]:[l,r,c,t],depth+1,out);
  return out;
}
function sample(item,phase){
  const counts=training.map(()=>0);
  const ids=item?.ids||[],n=size();
  const cols=Math.min(16,n),spacing=390/cols;
  let tray='',copied=0;
  for(let j=0;j<n;j++){
    const a=66+(j%cols+.5)*spacing,b=333+27*Math.floor(j/cols);
    tray+=`<rect x="${a-10}" y="${b-10}" width="20" height="20" rx="4" stroke="var(--grid)" fill="var(--panel)"/>`;
    if(j>=ids.length)continue;
    const k=ids[j],r=training[k];
    const t=Math.min(1,(phase-.46*j/n)/.17);
    if(t<0)continue;
    counts[k]++;
    copied++;
    const u=t*t*(3-2*t);
    tray+=mark(k,x(r.t)*(1-u)+u*a,Y(r.v)*(1-u)+u*b-32*Math.sin(Math.PI*t));
  }
  let cuts='';
  if(item&&phase>.63){
    const lines=partition(item.tree);
    const levels=1+Math.max(0,...lines.map(l=>l.depth));
    for(const {depth,coords:[a,b,c,d]} of lines){
      const f=Math.min(1,(phase-.63)/.32*levels-depth);
      if(f>0)cuts+=line(a,b,a+(c-a)*f,b+(d-b)*f,purple).replace('<line','<line stroke-width="2.5"');
    }
  }
  const points=training.map((r,i)=>{
    const a=x(r.t),b=Y(r.v);
    return '<g opacity="'+(!item||counts[i]?1:.2)+'">'+mark(i,a,b)+'</g>'+
      (counts[i]?label(a+11,b-5,counts[i]):'')+
      (i===num('follow')?`<circle cx="${a}" cy="${b}" r="9" stroke="currentColor" fill="none"/>`:'')+
      `<circle data-shift="${i}" cx="${a}" cy="${b}" r="10" fill="transparent"/>`;
  }).join('');
  get('samplePlot').innerHTML=ink+cuts+points+tray;
  get('treeNumber').textContent=item?'Tree '+(forest.state.count+Number(!!pending))+' · '+copied+'/'+n+' draws':'Original shifts';
  get('drawNote').textContent=item?counts.filter(Boolean).length+' distinct · '+counts.filter(c=>!c).length+' left out'+
    (phase>=.95?(item.tree.children?' · First split '+(item.tree.key==='t'?item.tree.cut+' °C':item.tree.cut/10+' mm/s'):' · No split'):''):'Choose One tree to copy shifts into the empty slots.';
}

// Group equal vote totals into SVG paths. Only changes of majority draw an edge.
function map(animate=false){
  const {count,votes,last}=forest.state;
  let html=ink;
  if(count){
    const bands=new Map();
    let border='';
    for(let i=0;i<votes.length;i++){
      const col=i%side,row=Math.floor(i/side),a=x(col/2),b=Y((row+1)/2);
      const c=x((col+1)/2),d=Y(row/2);
      const v=votes[i],shade=Math.round(100*Math.abs(2*v/count-1));
      const key=(2*v>count?orange:teal)+'|'+shade;
      bands.set(key,(bands.get(key)||'')+`M${a} ${b}H${c}V${d}H${a}Z`);
      const differs=j=>(2*v>count)!==(2*votes[j]>count);
      if(col&&differs(i-1))border+=`M${a} ${b}V${d}`;
      if(row&&differs(i-side))border+=`M${a} ${d}H${c}`;
    }
    for(const [key,d] of bands){
      const [color,shade]=key.split('|');
      html+=`<path d="${d}" fill="${color}" opacity="${shade/120}" shape-rendering="crispEdges"/>`;
    }
    html+=`<path d="${border}" fill="none" stroke="currentColor" stroke-width="2"/>`;
    if(get('overlay').checked)html+=partition(last.tree).map(({coords})=>line(...coords,purple,'6 4').replace('<line','<line stroke-width="2"')).join('');
    const r=training[num('follow')];
    html+=`<circle cx="${x(r.t)}" cy="${Y(r.v)}" r="9" stroke="currentColor" stroke-width="2" fill="var(--paper)"/>`+mark(num('follow'),x(r.t),Y(r.v));
  }else html+=label(260,136,'Waiting for the first tree');
  const svg=get('votePlot');
  const old=svg.lastElementChild;
  if(animate===true&&!reduced.matches&&old){
    const next=document.createElementNS(svg.namespaceURI,'g');
    next.innerHTML=html;
    svg.replaceChildren(old,next);
    const duration=350/num('treeSpeed');
    next.animate([{opacity:0},{opacity:1}],{duration});
    old.animate([{opacity:1},{opacity:0}],{duration,fill:'forwards'}).onfinish=()=>old.remove();
  }else svg.innerHTML='<g>'+html+'</g>';
  get('forestNumber').textContent='Ensemble · '+count+(count===1?' tree':' trees');
}
function results(){
  const state=forest.state,{count,distinct,oob}=state;
  const {wrong,eligible,misses}=scores(state);
  get('distinct').textContent=(count?(distinct/count).toFixed(2):'—')+' · Expected '+(16*inclusion(16,size())).toFixed(2);
  get('holdout').textContent=count?misses+' / 16':'—';
  get('oob').textContent=eligible?wrong+' / '+eligible+' eligible':'No eligible shifts';
  const i=num('follow'),caseVotes=oob[i];
  get('caseVote').textContent=(training[i].fault?'Shutdown':'Completed')+' · '+(caseVotes.eligible?
    caseVotes.votes+' of '+caseVotes.eligible+' trees that omitted this shift voted for shutdown.':'No tree has left this shift out yet.');
}
function render(){
  sample(pending||forest.state.last,pending?progress:1);
  map();
  results();
}
function controls(){
  get('playTrees').textContent=paused?'Resume':pending||playing?'Pause':'Play';
  get('oneTree').disabled=!!pending||playing;
}
function tick(now){
  progress+=Math.min(100,now-lastTime)*num('treeSpeed')/(reduced.matches?900:3000);
  lastTime=now;
  if(progress>=1){
    forest.add(pending);
    pending=null;
    sample(forest.state.last,1);
    map(true);
    results();
    if(playing)start();
    else controls();
    return;
  }
  if(!reduced.matches)sample(pending,progress);
  frame=requestAnimationFrame(tick);
}
function start(){
  pending=forest.draw();
  progress=0;
  lastTime=performance.now();
  controls();
  frame=requestAnimationFrame(tick);
}
function stop(){
  cancelAnimationFrame(frame);
  pending=null;
  playing=paused=false;
  controls();
}
function rebuild(n){
  stop();
  forest=create();
  for(let i=0;i<n;i++)forest.add();
  render();
}
get('oneTree').onclick=start;
get('playTrees').onclick=()=>{
  if(!pending){playing=true;start();return;}
  paused=!paused;
  if(paused)cancelAnimationFrame(frame);
  else {lastTime=performance.now();frame=requestAnimationFrame(tick);}
  controls();
};
get('addTrees').onclick=()=>{
  if(pending)forest.add(pending);
  const additional=pending?99:100;
  stop();
  for(let i=0;i<additional;i++)forest.add();
  render();
};
get('treeSpeed').oninput=()=>get('speedOut').value=num('treeSpeed')+'×';
for(const id of ['method','forestDepth','sampleSize'])get(id).onchange=()=>rebuild(forest.state.count);
get('overlay').onchange=map;
training.forEach((r,i)=>get('follow').add(new Option((i+1)+' · '+r.t+' °C, '+r.v/10+' mm/s',i)));
get('follow').onchange=render;
get('samplePlot').onclick=e=>{
  if(e.target.dataset.shift!==undefined){get('follow').value=e.target.dataset.shift;render();}
};
function setup(name){
  get('method').value=name==='random'?'forest':'bag';
  get('forestDepth').value=4;
  get('sampleSize').value=16;
  get('follow').value=0;
  get('overlay').checked=true;
  if(name==='reset'){get('treeSpeed').value=1;get('treeSpeed').oninput();}
  const animate=name==='one'||name==='two';
  rebuild(animate?(name==='two'?1:0):name==='reset'?0:100);
  if(animate)start();
  return 'method';
}
get('resetForest').onclick=()=>setup('reset');
shortcuts(setup,'forest');
render();

function variance(){
  const rho=num('rho');
  const {ink,x,y}=axes([0,100],[0,100],'Variance remaining (%)','Trees averaged');
  get('rhoOut').value=rho.toFixed(2);
  get('floorPlot').innerHTML=ink+path(grid(1,100,198).map(b=>[x(b),y(100*varianceRatio(b,rho))]),teal)+
    line(x(0),y(100*rho),x(100),y(100*rho),orange,'5 4');
  get('varianceNote').textContent=pct(varianceRatio(100,rho))+' of one tree’s variance remains. With arbitrarily many trees the limit is '+pct(rho)+'.';
}
get('rho').oninput=variance;
get('resetRho').onclick=()=>{get('rho').value=.5;variance();};
variance();
