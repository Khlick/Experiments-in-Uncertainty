import './expand.js';
import {loadTrajectory} from './clipper-data.js';
import {endpoint} from './clipper-endpoint.js';
import {line as rule,path,label} from './plot.js';
import {au,integrate,scenarios,position,length,difference} from './orbit-model.js';
const el=id=>document.getElementById(id);
const canvas=el('orbit'), ctx=canvas.getContext('2d');
const date=t=>new Date(t).toISOString().slice(0,16).replace('T',' ')+' UTC';
const km=v=>Math.round(v).toLocaleString('en-US')+' km';

function setup({data,source}){
  el('orbitDownload').href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
  const start=Date.parse(data.start),step=data.step*1000;
  const index=t=>Math.floor((t-start)/step);
  const at=i=>start+i*step;
  const end=Math.min(index(Date.now()),data.clipper.length-361);
  const tracked=index(Date.parse(data.tracking)+86400000-1);
  const initial=index(Date.parse('2025-02-01T17:00Z'));
  const slider=el('epoch');
  slider.max=end;
  el('coverage').textContent=source+' · Retrieved '+data.retrieved+' · Tracking through '+data.tracking+
    '. Playback ends '+date(at(end))+'.'+(index(Date.now())>end?' Snapshot needs refreshing.':'');
  let yaw,pitch,zoom,dx,dy,drag,frame,clock,cursor,paths;
  const zero=[0,0,0];
  const reference={inner:1.92*au,all:6.2*au,earth:580000,clipper:.32*au};
  const names={earth:'Earth',moon:'Moon',mars:'Mars',jupiter:'Jupiter',clipper:'Clipper'};
  let pivot, markers;
  function reset(){
    pivot=null;
    yaw=-.32;pitch=.52;zoom=1;dx=dy=0;
    draw();
  }
  function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const ratio=window.devicePixelRatio||1;
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    }
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,w,h);
    const style=getComputedStyle(canvas), color=k=>style.getPropertyValue('--'+k);
    const teal=color('teal'),purple=color('crest'),orange=color('orange');
    const i=Number(slider.value), view=el('view').value;
    const earth=view==='earth';
    const target=pivot || (earth?'earth':view==='clipper'?'clipper':'sun');
    const center=target==='sun'?zero:data[target][i];
    markers=[];
    el('pivot').value=target;
    for(const option of el('pivot').options)option.disabled=earth && !['earth','clipper'].includes(option.value);
    const unit=zoom*Math.min(w,h)/2/reference[view];
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    function project(r,j=i){
      const c=earth ? data.earth[j].map((v,k)=>v+center[k]-data.earth[i][k]) : center;
      const x=r[0]-c[0],y=r[1]-c[1],z=r[2]-c[2];
      return [w/2+dx+unit*(x*cy-y*sy),h/2+dy-unit*((x*sy+y*cy)*cp+z*sp)];
    }
    function line(points,from,to,stroke,alpha=1,dash=false,width=1.5,stride=1){
      if(to<=from)return;
      ctx.beginPath();ctx.strokeStyle=stroke;ctx.lineWidth=width;
      ctx.globalAlpha=alpha;ctx.setLineDash(dash?[5,5]:[]);
      for(let j=from;j<=to;j+=stride)ctx.lineTo(...project(points[j],j));
      ctx.lineTo(...project(points[to],to));ctx.stroke();
      ctx.setLineDash([]);ctx.globalAlpha=1;
    }
    const ink=color('ink');
    ctx.font='13px Segoe UI, sans-serif';
    function marker(r,name,fill,size,offset=-10){
      const [u,v]=project(r);
      if(u<0||u>w||v<0||v>h)return;
      if(name!=='Sun only')markers.push({u,v,key:name.toLowerCase()});
      ctx.fillStyle=fill;ctx.beginPath();ctx.arc(u,v,size,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=ink;ctx.textAlign=u>w-80?'right':'left';
      ctx.fillText(name,u+(u>w-80?-8:8),v+offset);
    }
    const bodies=earth?['moon']:['jupiter','mars','earth'];
    for(const key of bodies){
      const period={moon:110,earth:1461,mars:2748,jupiter:data.jupiter.length-1}[key];
      const first=Math.max(0,i-period);
      line(data[key],first,Math.min(data[key].length-1,first+period),color('muted'),.5,false,1,earth?1:4);
    }
    const history=earth?Math.max(0,i-120):0;
    line(data.clipper,history,Math.min(i,1),teal,1,true,2);
    line(data.clipper,Math.max(history,1),Math.min(tracked,i),teal,1,false,2);
    line(data.clipper,Math.max(history,tracked),i,teal,1,true,2);
    let message='';
    if(el('compare').checked && !earth){
      if(i>=initial){
        const model=integrate(data.clipper[initial],(i-initial)*data.step,Number(el('step').value)*86400);
        line(model,0,model.length-1,orange,.95,false,1.7);
        marker(model.at(-1),'Sun only',orange,3,18);
        message='Model gap · '+km(length(difference(model.at(-1),position(data.clipper[i]))));
      }else message='Sun-only comparison begins February 1, 2025';
    }
    el('error').textContent=message;
    const show=i===end&&el('fan').checked&&!earth;
    el('offsets').hidden=!show;
    el('spread').disabled=!show;
    el('delta').value=el('spread').value;
    el('forecast').textContent=show?'Purple · Illustrative offsets around the dashed nominal path.':'Choose Now in a solar view to see the sensitivity experiment.';
    if(show){
      if(!paths){
        paths=scenarios(data,end,Number(el('spread').value)/1000);
        const offsetPlot=paths.map(p=>path(p.map((r,j)=>
          [62+j*4,72-(r[0]-data.clipper[end+4*j][0])/500000]),purple)).join('');
        el('offsets').querySelector('svg').innerHTML=label(62,14,'Offset (million km)','start')+
          '<g opacity=".55">'+offsetPlot+'</g>'+rule(62,72,422,72,teal,'5 4')+
          [20,0,-20].map(v=>label(52,77-2*v,v,'end')).join('')+
          [0,30,60,90].map(v=>label(62+v*4,140,v+' d')).join('');
      }
      for(const path of paths)line(path,0,90,purple,.42,false,1);
      line(data.clipper,end,end+360,teal,1,true,2);
      const radius=Math.max(...paths.map(p=>length(difference(p.at(-1),data.clipper[end+360]))));
      el('forecast').textContent+=' Largest 90-day offset · '+km(radius);
    }
    if(earth)marker(data.earth[i],'Earth',teal,6);
    else marker(zero,'Sun',orange,6);
    for(const key of bodies)marker(data[key][i],names[key],color('muted'),4,16);
    marker(data.clipper[i],'Clipper',teal,5);
    ctx.fillStyle=ink;ctx.textAlign='left';
    ctx.fillRect(18,h-22,72,1);
    ctx.fillText(72/unit>1e7?(72/unit/au).toFixed(2)+' AU':km(72/unit),18,h-30);
    el('date').value=date(at(i));
    el('state').textContent=i===0?'Prelaunch prediction':i<=tracked?'Tracking-based solution':'Horizons prediction';
    el('range').textContent='From Earth · '+km(length(difference(position(data.clipper[i]),data.earth[i])));
  }

  function stop(){
    cancelAnimationFrame(frame);frame=null;el('playOrbit').textContent='Play';
  }
  function tick(t){
    cursor+=Math.min(.2,(t-clock)/1000)*4*Number(el('speed').value);
    clock=t;
    if(Math.floor(cursor)!==Number(slider.value)){slider.value=Math.floor(cursor);draw();}
    if(cursor>=end)stop();else frame=requestAnimationFrame(tick);
  }
  el('playOrbit').onclick=()=>{
    if(frame)return stop();
    if(Number(slider.value)===end)slider.value=0;
    cursor=Number(slider.value);clock=performance.now();
    el('playOrbit').textContent='Pause';frame=requestAnimationFrame(tick);
  };
  slider.oninput=()=>{stop();draw();};
  function jump(i,view){
    stop();slider.value=i;el('view').value=view;reset();
  }
  el('launch').onclick=()=>jump(0,'inner');
  el('now').onclick=()=>jump(end,'inner');
  for(const [id,body,day] of [['marsPass','mars','2025-03-01'],['earthPass','earth','2026-12-03']]){
    const mid=index(Date.parse(day));
    el(id).disabled=mid>end;
    el(id).onclick=()=>{
      const range=j=>length(difference(position(data.clipper[j]),data[body][j]));
      let best=mid;
      for(let j=mid-4;j<=Math.min(mid+8,end);j++)if(range(j)<range(best))best=j;
      jump(best,body==='earth'?'earth':'inner');
    };
  }

  el('view').onchange=reset;el('resetView').onclick=reset;
  for(const id of ['step','compare','fan'])el(id).oninput=draw;
  el('spread').oninput=()=>{paths=null;draw();};
  function magnify(k){
    const next=Math.max(.2,Math.min(5000,zoom*k));
    dx*=next/zoom;dy*=next/zoom;zoom=next;draw();
  }
  el('closer').onclick=()=>magnify(1.5);
  el('farther').onclick=()=>magnify(1/1.5);
  function move(a,b,pan){
    if(pan){dx+=a;dy+=b;}else{yaw+=a*.008;pitch+=b*.008;}
    draw();
  }
  function focusBody(key){
    pivot=key;dx=dy=0;draw();
  }
  el('pivot').onchange=e=>focusBody(e.target.value);
  canvas.ondblclick=e=>{
    const box=canvas.getBoundingClientRect();
    const hits=markers.map(m=>({...m,d:Math.hypot(m.u-e.clientX+box.left,m.v-e.clientY+box.top)}));
    const hit=hits.sort((a,b)=>a.d-b.d)[0];
    if(hit && hit.d<=12 && hit.key!=='moon')focusBody(hit.key);
  };
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e;};
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onpointermove=e=>{
    if(!drag||drag.pointerId!==e.pointerId)return;
    move(e.clientX-drag.clientX,e.clientY-drag.clientY,e.shiftKey||el('pan').checked);drag=e;
  };
  canvas.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.001));};
  canvas.onkeydown=e=>{
    const keys={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,-15],ArrowDown:[0,15]};
    if(keys[e.key])move(...keys[e.key],e.shiftKey);
    else if(['+','=','-'].includes(e.key))magnify(e.key==='-'?1/1.3:1.3);
    else return;
    e.preventDefault();
  };
  new ResizeObserver(draw).observe(canvas);
  new MutationObserver(()=>{paths=null;draw();}).observe(document.documentElement,{attributeFilter:['data-theme']});
  jump(end,'inner');
}
loadTrajectory(endpoint).then(setup).catch(e=>{
  el('state').textContent='Trajectory unavailable. Reload to retry.';console.error(e);
});
