import {playback} from './playback.js';
import './expand.js';
import {record,position,velocity,interpolate,slope,panels,distance,eligible,noise} from './calculus.js';
import {line,path,label,dot,grid,teal,orange} from './plot.js';

const el=id=>document.getElementById(id),num=id=>Number(el(id).value);
const fmt=v=>Math.abs(v)<1e-10?'0':String(+v.toFixed(4));
const readout=(id,...pairs)=>el(id).innerHTML=pairs.map(([name,value])=>'<div>'+name+'<strong>'+value+'</strong></div>').join('');
const page=el('explore').dataset.page;
const key='robot-motion-v1';
const initial=()=>({n:6,uneven:false,amp:0,data:record(6,false,0)});
let state=initial();
try{state=JSON.parse(sessionStorage.getItem(key))||state;}catch{}
let current=0,timer,drag,chart;
function save(){
  try{sessionStorage.setItem(key,JSON.stringify(state));}
  catch{el('notice').textContent='Browser storage unavailable. This record will only last on this page.';}
}
function graph(id,domain,values,title,xTitle='Time (s)'){
  const lo=Math.min(0,...values),hi=Math.max(0,...values);
  const pad=(hi-lo||1)*.08;
  const x=t=>62+542*(t-domain[0])/(domain[1]-domain[0]);
  const y=v=>276-242*(v-lo+pad)/(hi-lo+2*pad);
  const ticks=grid(domain[0],domain[1],6);
  let ink=label(62,20,title,'start')+label(333,324,xTitle);
  for(const v of grid(lo,hi||Number(lo===0),4)){
    ink+=line(62,y(v),604,y(v),'var(--grid)')+label(55,y(v)+5,+v.toPrecision(3),'end');
  }
  for(const t of ticks) ink+=label(x(t),298,+t.toFixed(2));
  ink+=line(62,y(0),604,y(0),'currentColor');
  return {x,y,ink,curve:(pts,color=teal)=>path(pts.map(([t,v])=>[x(t),y(v)]),color),
    paint:extra=>el(id).innerHTML=ink+extra,
    invert:(u,v)=>[domain[0]+(u-62)*(domain[1]-domain[0])/542,lo-pad+(276-v)*(hi-lo+2*pad)/242]};
}
const trace=(fn,a=0,b=6)=>grid(a,b,360).map(t=>[t,fn(t)]);
const dots=(data,g)=>data.map(([t,v])=>dot(g.x(t),g.y(v),4.6,orange)).join('');
function positionPlot(){
  const d=state.data,fit=interpolate(d,el('method').value),show=el('truth').checked;
  const curve=trace(fit),truth=trace(position),t=num('probe');
  const range=[...d,...curve,...truth].map(p=>p[1]);
  chart=drag?.chart??graph('plot',[0,6],range,'Position (m)');
  const g=chart;
  g.paint((show?g.curve(truth,'currentColor').replace('<polyline','<polyline stroke-dasharray="6 5"'):'')
    +g.curve(curve)+line(g.x(t),34,g.x(t),276,teal,'4 4')+dots(d,g)+dot(g.x(t),g.y(fit(t)),5,teal));
  el('probeOut').value=t.toFixed(2)+' s';
  const gaps=d.slice(1).map(([b],i)=>(b+d[i][0])/2);
  readout('results',['Estimate',fmt(fit(t))+' m'],['True position',show?fmt(position(t))+' m':'Hidden'],
    ['Worst midpoint error',show?fmt(Math.max(...gaps.map(u=>Math.abs(fit(u)-position(u)))))+' m':'Hidden']);
  el('sample').max=d.length;
  el('sampleOut').value=num('sample');
  const p=d[num('sample')-1];
  el('height').value=p[1];el('heightOut').value=fmt(p[1])+' m at '+fmt(p[0])+' s';
  el('add').disabled=d.length>=31 || d.some(v=>Math.abs(v[0]-t)<.05);
}
function runge(){
  const n=num('degree'),f=t=>1/(1+25*t*t);
  const d=grid(-1,1,n).map((u,i)=>{
    const t=el('cluster').checked?-Math.cos(Math.PI*i/n):u;
    return [t,f(t)];
  });
  const fit=trace(interpolate(d,'poly'),-1,1),truth=trace(f,-1,1);
  const g=graph('rungePlot',[-1,1],fit.concat(truth).map(p=>p[1]),'Function value','Input x');
  g.paint(g.curve(truth,'currentColor')+g.curve(fit)+dots(d,g));
  el('degreeOut').value=n;
  el('rungeError').textContent='Largest error on 361 check points · '+fmt(Math.max(...fit.map(([t,y])=>Math.abs(y-f(t)))));
}
function derivative(){
  const d=state.data,method=el('method').value;
  el('focus').max=d.length;
  const i=num('focus')-1,[t,v]=d[i],m=slope(d,i,method);
  const a=i && (method!=='forward'||i===d.length-1)?d[i-1][0]:t;
  const b=i<d.length-1 && (method!=='backward'||!i)?d[i+1][0]:t;
  const p=[[a,v+(a-t)*m],[b,v+(b-t)*m]];
  const truth=trace(position);
  const g=graph('plot',[0,6],truth.concat(p,d).map(r=>r[1]),'Position (m)');
  const local=d.filter(r=>r[0]>=a && r[0]<=b);
  g.paint(g.curve(truth,'currentColor')+dots(d,g)+g.curve(p)
    +local.map(([u,w])=>dot(g.x(u),g.y(w),7,teal)).join('')+dot(g.x(t),g.y(v),4,orange));
  el('focusOut').value=fmt(t)+' s';
  el('used').textContent=(!i?'Forward at first reading':i===d.length-1?'Backward at last reading':el('method').selectedOptions[0].text)+' · '+fmt(a)+' to '+fmt(b)+' s';
  readout('results',['Estimate',fmt(m)+' m/s'],['Exact velocity',fmt(velocity(t))+' m/s'],['Absolute error',fmt(Math.abs(m-velocity(t)))+' m/s']);
}
function errors(){
  const method=el('method').value,t=2;
  const err=(z,amp)=>{
    const h=10**z;
    const d=[-1,0,1].map((s,i)=>[t+s*h,position(t+s*h)+noise(i)*amp]);
    return Math.abs(slope(d,1,method)-velocity(t));
  };
  const xs=grid(-14,0,140),log=e=>Math.log10(Math.max(e,1e-16));
  const x=z=>594+38*z,y=z=>142-8*z;
  let ink=label(62,20,'Absolute error (m/s)','start')+label(328,322,'Step h (s)');
  for(let i=-16;i<=12;i+=4) ink+=line(62,y(i),594,y(i),'var(--grid)')+label(54,y(i)+5,'1e'+i,'end');
  for(let i=-14;i<=0;i+=2) ink+=label(x(i),296,'1e'+i);
  for(const [amp,c] of [[0,teal],[.001,orange]]) ink+=path(xs.map(z=>[x(z),y(log(err(z,amp)))]),c);
  const z=num('step');
  el('errors').innerHTML=ink+line(x(z),34,x(z),270,'currentColor','4 4')+dot(x(z),y(log(err(z,0))),5);
  el('stepOut').value=(10**z).toExponential(1);
  el('errorText').textContent='Clean '+err(z,0).toExponential(2)+' · noisy '+err(z,.001).toExponential(2)+' m/s';
}
function integrate(){
  const exact=el('source').value==='exact',speed=el('speedMode').checked;
  const f=t=>speed?Math.abs(velocity(t)):velocity(t);
  const d=state.data.map(([t],i)=>{
    const v=exact?velocity(t):slope(state.data,i,'central');
    return [t,speed?Math.abs(v):v];
  });
  const method=el('method');
  for(const opt of method.options) opt.disabled=!eligible(d,opt.value);
  if(method.selectedOptions[0].disabled) method.value='trap';
  const blocks=panels(d,method.value,exact?f:undefined);
  current=Math.min(current,blocks.length);
  const truth=trace(f),curves=blocks.map(r=>grid(r.a,r.b,32).map(t=>[t,r.f(t)]));
  const g=graph('plot',[0,6],truth.concat(...curves,d).map(r=>r[1]),speed?'Speed (m/s)':'Velocity (m/s)');
  let ink='';
  blocks.forEach(({a,b},i)=>{
    if(i>=current) return;
    const c=curves[i],color=i===current-1?orange:teal;
    const points=[[a,0],...c,[b,0]].map(([t,v])=>[g.x(t),g.y(v)]);
    ink+='<polygon points="'+points.join(' ')+'" fill="'+color+'" fill-opacity=".22" stroke="'+color+'"/>';
  });
  g.paint(ink+g.curve(truth,'currentColor')+dots(d,g));
  const sum=blocks.slice(0,current).reduce((s,v)=>s+v.area,0),last=blocks[current-1];
  const end=last?.b??0,answer=speed?distance(end):position(end);
  el('where').textContent='Panel '+current+' of '+blocks.length+' · through '+fmt(end)+' s';
  el('ruleNote').textContent=(exact?'Exact rates at recorded times. ':'Rates from recorded positions. ')+
    (!eligible(d,'simpson')||!eligible(d,'three')?'Simpson requires equal steps in groups of 2 or 3. ':'')+
    (!exact && method.value==='mid'?'Midpoints use linear interpolation, giving the trapezoid result.':'');
  readout('results',['Last panel',fmt(last?.area??0)+' m'],[speed?'Distance':'Displacement',fmt(sum)+' m'],['Exact',fmt(answer)+' m'],['Absolute error',fmt(Math.abs(sum-answer))+' m']);
  return blocks.length;
}

function stop(){
  clearTimeout(timer);timer=null;
  if(el('play')) el('play').textContent='Play';
}
function draw(){
  el('countOut').value=state.data.length;
  el('noiseOut').value=state.amp+' m';
  el('notice').textContent=state.edited?'Edited record · changing sampling controls replaces edits.':'Same simulated trip across all three lessons.';
  if(page==='position'){positionPlot();return;}
  const max=page==='velocity'?state.data.length:integrate();
  if(page==='velocity'){el('focus').value=current;derivative();}
  const min=page==='velocity'?1:0;
  el('prev').disabled=current<=min;
  el('next').disabled=current>=max;
  if(current>=max) stop();
  return max;
}
function sync(){
  el('count').value=state.n+1;
  el('uneven').checked=state.uneven;
  el('noise').value=state.amp;
  current=page==='velocity'?Math.ceil(state.data.length/2):1;
  draw();save();
}
for(const id of ['count','uneven','noise']) el(id).oninput=()=>{
  stop();
  const n=num('count')-1,uneven=el('uneven').checked,amp=num('noise');
  state={n,uneven,amp,data:record(n,uneven,amp)};
  sync();
};
el('reset').onclick=()=>{stop();state=initial();sync();};
el('method').onchange=()=>{
  stop();
  if(page==='distance') current=1;
  if(page==='velocity') errors();
  draw();
};
if(page==='position'){
  const plot=el('plot');
  const scan=playback('explore',i=>{
    el('probe').value=i/100;
    positionPlot();
  },320,25);
  function align(){
    scan(600,Math.round(num('probe')*100));
  }
  el('probe').oninput=align;
  for(const id of ['reset','add']) el(id).addEventListener('click',align);
  el('explore').addEventListener('input',e=>{
    if(['count','uneven','noise','height','sample','method'].includes(e.target.id)) align();
  });
  plot.addEventListener('pointerdown',align);
  align();
  const coords=e=>{
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(plot.getScreenCTM().inverse());
    return [p.x,p.y];
  };
  function edit(i,t,v){
    const d=state.data;
    d[i]=[t,Math.max(-2,Math.min(16,v))];
    state.edited=true;el('sample').max=d.length;el('sample').value=i+1;
    draw();save();
  }
  function add(t,v){
    const d=state.data;
    if(t<0||t>6||d.length>=31||d.some(p=>Math.abs(p[0]-t)<.05)) return;
    const i=d.findIndex(p=>p[0]>t);
    d.splice(i,0,[t,v]);state.n++;el('count').value=state.n+1;
    edit(i,t,v);
  }
  plot.onpointerdown=e=>{
    const [u,w]=coords(e),[t,v]=chart.invert(u,w);
    const i=state.data.findIndex(([x,y])=>Math.hypot(chart.x(x)-u,chart.y(y)-w)<12);
    if(i<0){if(w>=34 && w<=276) add(t,v);return;}
    drag={i,chart};plot.setPointerCapture(e.pointerId);
    el('sample').value=i+1;draw();
  };
  plot.onpointermove=e=>{
    if(!drag) return;
    const [t,v]=drag.chart.invert(...coords(e)),i=drag.i,d=state.data;
    const time=i===0||i===d.length-1?d[i][0]:Math.min(d[i+1][0]-.05,Math.max(d[i-1][0]+.05,t));
    edit(i,time,v);
  };
  plot.onlostpointercapture=()=>{drag=null;draw();};
  el('add').onclick=()=>add(num('probe'),position(num('probe')));
  el('height').oninput=()=>edit(num('sample')-1,state.data[num('sample')-1][0],num('height'));
  el('truth').oninput=draw;
  el('degree').oninput=el('cluster').onchange=runge;
  runge();
}else{
  const min=page==='velocity'?1:0;
  el('prev').onclick=()=>{stop();current--;draw();};
  el('next').onclick=()=>{stop();current++;draw();};
  function advance(){
    timer=setTimeout(()=>{
      current++;draw();
      if(timer) advance();
    },750/num('rate'));
  }
  el('rate').oninput=()=>{el('rateOut').value=num('rate')+'×';};
  el('play').onclick=()=>{
    if(timer){stop();return;}
    if(el('next').disabled){current=min;draw();}
    el('play').textContent='Pause';
    advance();
  };
  el('finish').onclick=()=>{stop();current=state.data.length;draw();};
  if(page==='velocity'){
    el('focus').oninput=()=>{stop();current=num('focus');draw();};
    el('step').oninput=errors;errors();
  }else{
    el('source').onchange=el('speedMode').onchange=draw;
  }
  document.addEventListener('visibilitychange',stop);
}
window.addEventListener('pageshow',e=>{
  if(e.persisted){try{state=JSON.parse(sessionStorage.getItem(key))||state;}catch{}sync();}
});
sync();
