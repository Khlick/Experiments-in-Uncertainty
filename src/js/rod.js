import {arrivalDensity,arrivalSurvival,defects,poisson,rodBins,measureRod,addRod} from './distribution-models.js';
import {line,label,path,dot,grid,teal,orange} from './plot.js';

const get=id=>document.getElementById(id);
const number=id=>Number(get(id).value);
const rate=()=>number('defectRate')/10;
const order=()=>number('arrival');
const ordinal=()=>['','first','second','third','fourth','fifth'][order()];
const cut=()=>number('cut');
const pct=p=>(100*p).toFixed(2)+'%';
const fmt=n=>n.toLocaleString('en-US');
const x=d=>60+23*d;
const countX=k=>60+(k+.5)*460/16;
const rods=[];
let bins=rodBins(),pending,frame,continuous=false,elapsed=0,previous;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

function record(rod){
  rods.push(rod);
  addRod(bins,measureRod(rod,cut(),order()));
}

function axis(base,max){
  let ink='';
  for(const t of [0,.5,1]){
    const y=base-100*t;
    ink+=line(60,y,520,y,'var(--grid)')+label(52,y+5,Number((max*t).toFixed(3)),'end');
  }
  return ink;
}
function ticks(y){
  return grid(0,20,4).map(d=>label(x(d),y,d)).join('');
}
function bar(left,base,width,h,color,title){
  return '<rect x="'+left+'" y="'+(base-h)+'" width="'+width+'" height="'+h+'" fill="'+color+'" opacity=".65"><title>'+title+'</title></rect>';
}
function readout(){
  const n=bins.total,clean=bins.counts.slice(0,order()).reduce((a,b)=>a+b,0);
  get('arrivalOut').value=order();
  get('rodRule').textContent=order()===1?'Clean cut':'Fewer than '+order()+' defects';
  get('rateOut').value=number('defectRate');
  get('cutOut').value=cut()+' m';
  const accepted=arrivalSurvival(rate(),cut(),order());
  get('clean').textContent=accepted>.99995?'> 99.995%':pct(accepted);
  get('waitCuts').textContent=(1/(1-accepted)).toLocaleString('en-US',{maximumFractionDigits:2})+' cuts';
  get('rodFraction').textContent=n?pct(clean/n):'—';
  get('observed').textContent=fmt(clean)+' accepted out of '+fmt(n)+(n===1?' inspection':' inspections');
  get('rodOverflow').textContent='Defect '+order()+' beyond 20 m · '+fmt(bins.gaps[40])+(n?' ('+pct(bins.gaps[40]/n)+')':'');
}
function draw(){
  const r=rate(),L=cut(),n=bins.total;
  const rod=pending??rods.at(-1);
  const m=rod&&measureRod(rod,L,order());
  const gap=m?.bin===40?'Beyond 20 m':m?.distance.toFixed(2)+' m';
  get('inspection').textContent=rod?
    'Rod '+fmt(n+Number(!!pending))+' · '+(m.count>=order()?'Reject':'Accept')+'\nDefects in cut · '+m.count+'\nDefect '+order()+' · '+gap:
    'Choose One inspection to start.';
  readout();
  let ink=label(8,18,'Inspected rod (m)','start','heading')+label(520,18,'Cut at '+L+' m','end')
    +bar(60,55,460,22,'var(--grid)','20 m rod')+bar(60,55,23*L,22,teal,'Selected length')
    +line(x(L),25,x(L),61,orange,'4 3')+ticks(77);
  ink+='<g id="rodFlaws">'+(rod??[]).map(d=>dot(x(d),44,4,d<=L?orange:'currentColor')).join('')+'</g>';
  if(rod && m.bin!==40) ink+='<circle cx="'+x(m.distance)+'" cy="44" r="8" fill="none" stroke="currentColor"/>';
  const mass=poisson(r*L,14);
  mass.push(Math.max(0,1-mass.reduce((a,b)=>a+b,0)));
  // Include the pending landing heights when choosing axes, but commit only on arrival.
  function heights(counts,scale,index,model){
    const before=counts.map(c=>scale*c/(n||1));
    const after=counts.map((c,i)=>scale*(c+Number(i===index))/(n+1));
    const peak=Math.ceil(10*Math.max(model,...before,...(pending?after:[])))/10;
    return {peak,bars:before.map(v=>100*v/peak),target:100*(pending?after:before)[index]/peak};
  }
  const upper=heights(bins.counts,1,m?.k,Math.max(...mass));
  ink+=label(8,108,'Poisson · probability','start','heading')+label(520,108,'Mean count '+Number((r*L).toFixed(2)),'end')+axis(230,upper.peak);
  mass.forEach((p,k)=>{
    const cx=countX(k);
    ink+=bar(cx-11,230,22,upper.bars[k],k<order()?orange:teal,fmt(bins.counts[k])+' rods')
      +dot(cx,230-100*p/upper.peak,3.2,k<order()?orange:'currentColor')
      +label(cx,249,k===15?'15+':k);
  });
  ink+=label(290,270,'Defects in the cut');
  const lower=heights(bins.gaps.slice(0,40),2,m?.bin,arrivalDensity(r,(order()-1)/r,order()));
  const y=d=>409-100*arrivalDensity(r,d,order())/lower.peak;
  ink+=label(8,291,(order()===1?'Exponential':'Erlang')+' · density (1/m)','start','heading')
    +label(520,291,'Mean '+Number((order()/r).toFixed(2))+' m','end')+axis(409,lower.peak);
  ink+='<polygon points="'+[[x(L),409],...grid(L,20,100).map(d=>[x(d),y(d)]),[520,409]].join(' ')+'" fill="'+orange+'" opacity=".18"/>';
  lower.bars.forEach((h,i)=>{
    ink+=bar(x(i/2),409,11.5,h,i/2>=L?orange:teal,fmt(bins.gaps[i])+' rods · '+i/2+' to '+(i+1)/2+' m');
  });
  ink+=path(grid(0,20,180).map(d=>[x(d),y(d)]),'currentColor')+line(x(L),302,x(L),409,orange,'4 3')
    +ticks(429)+label(290,453,'Distance to '+ordinal()+' defect (m)');
  if(rod){
    const beyond=m.bin===40;

    const targets=[
      [x(L/2),countX(m.k),230-upper.target,'N = '+m.count],
      [beyond?520:x(m.distance),beyond?520:x(m.distance),beyond?451:409-lower.target,'D '+(beyond?'> 20 m':'= '+gap)]
    ];
    pendingTargets=targets;
    ink+='<g id="rodFlight"></g>';
  }
  get('rodPlot').innerHTML=ink;
  if(rod) animate(pending&&!reduced.matches?elapsed:1);
}
let pendingTargets;
function animate(t){
  const flaws=get('rodFlaws').children;
  for(let i=0;i<flaws.length;i++) flaws[i].style.opacity=t>=.21*(i+1)/flaws.length?1:0;
  get('rodFlight').innerHTML=pendingTargets.map(([start,end,base,text],i)=>{
    const u=Math.max(0,Math.min(1,(t-(i ? .43:.22))/(i ? .53:.44)));
    if(t<(i ? .43:.22)) return '';
    const cx=start+(end-start)*(1-(1-u)**3),cy=44+(base-44)*u*u;
    const outside=i===1&&base===451&&u===1;
    const tag=outside?label(508,456,'D > 20 m','end','landing'):
      t<1?label(Math.max(64,Math.min(468,cx)),cy-11,text,'middle','landing'):'';
    return tag+'<circle cx="'+cx+'" cy="'+cy+'" r="5" fill="'+orange+'" stroke="var(--paper)" stroke-width="1.6"/>';
  }).join('');
}
function begin(){
  pending=defects(rate());
  elapsed=0;
  draw();
}
function commit(){
  if(!pending) return;
  record(pending);
  pending=null;
}
function pause(){
  cancelAnimationFrame(frame);
  frame=null;
  get('playRod').textContent=pending?'Resume':'Play';
}
function tick(now){
  elapsed+=Math.min(100,now-previous)*number('rodSpeed')/1800;
  previous=now;
  if(!pending){
    if(elapsed>=1.18) begin();
  }else if(elapsed>=1){
    commit();
    draw();
    if(!continuous){pause();return;}
  }else if(!reduced.matches) animate(elapsed);
  frame=requestAnimationFrame(tick);
}
function run(loop){
  continuous=loop;
  if(!pending) begin();
  previous=performance.now();
  get('playRod').textContent='Pause';
  frame=requestAnimationFrame(tick);
}
get('playRod').onclick=()=>frame?pause():run(pending?continuous:true);
get('nextRod').onclick=()=>{pause();run(false);};
for(const [id,count] of [['moreRods',100],['manyRods',1000]]){
  get(id).onclick=()=>{
    commit();pause();
    for(let i=0;i<count;i++) record(defects(rate()));
    draw();
  };
}
function reset(){
  pending=null;pause();
  rods.length=0;bins=rodBins();draw();
}
get('arrival').oninput=get('cut').oninput=()=>{
  bins=rodBins();
  for(const rod of rods) addRod(bins,measureRod(rod,cut(),order()));
  draw();
};
get('defectRate').oninput=get('resetRod').onclick=reset;
get('rodSpeed').oninput=()=>get('rodSpeedOut').value=number('rodSpeed')+'×';
document.addEventListener('visibilitychange',()=>{if(document.hidden&&frame) pause();});
reset();
