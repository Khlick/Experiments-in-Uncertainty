import './expand.js';
import {line,label,grid} from './plot.js';
export const get=id=>document.getElementById(id);
export const num=id=>+get(id).value;
export const fmt=v=>Number.isFinite(v)?Number(v.toPrecision(4)):'—';
export const pct=v=>Number.isFinite(v)?fmt(100*v)+'%':'—';
export function results(id,items){
  get(id).innerHTML=items.map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join('');
}
export function listen(ids,render){
  for(const id of ids.split(' ')) get(id).oninput=()=>{
    const out=get(id+'Out');
    if(out) out.value=get(id).value;
    render();
  };
}
export function axes([a,b],[c,d],title,unit){
  const x=v=>66+390*(v-a)/(b-a),y=v=>245-205*(v-c)/(d-c);
  let ink=label(66,21,title,'start')+label(261,299,unit);
  for(const v of grid(c,d,4)) ink+=line(66,y(v),456,y(v),'var(--grid)')+label(58,y(v)+5,+v.toPrecision(3),'end');
  for(const v of grid(a,b,4)) ink+=label(x(v),270,+v.toPrecision(3));
  return {x,y,ink};
}
export function stream(id,draw,render){
  let timer;
  const play=get(id+'Play'),speed=get(id+'Speed');
  function stop(){clearTimeout(timer);timer=null;play.textContent='Play';}
  function add(n){for(let i=0;i<n;i++) draw();render();}
  function tick(){add(1);timer=setTimeout(tick,780/+speed.value);}
  play.onclick=()=>{if(timer) stop();else{play.textContent='Pause';tick();}};
  speed.oninput=()=>speed.nextElementSibling.value=speed.value+'×';
  get(id+'One').onclick=()=>{stop();add(1);};
  get(id+'Many').onclick=()=>{stop();add(500);};
  document.addEventListener('visibilitychange',stop);
  return stop;
}
