import './expand.js';
import {setupChallenge} from './arrival-target.js';
import {arrival,loadTrajectory} from './clipper-data.js';
import {endpoint} from './clipper-endpoint.js';
import {line as rule,path,label} from './plot.js';
import {au,integrate,scenarios,correctedPath,position,length,difference} from './orbit-model.js';
const el=id=>document.getElementById(id);
const canvas=el('orbit'), ctx=canvas.getContext('2d');
const date=t=>new Date(t).toISOString().slice(0,16).replace('T',' ')+' UTC';
const km=v=>Math.round(v).toLocaleString('en-US')+' km';

function setup({data,source}){
  el('orbitDownload').href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
  const start=Date.parse(data.start),step=data.step*1000;
  const index=t=>Math.floor((t-start)/step);
  const at=i=>start+i*step;
  const today=index(Date.now());
  const end=Math.min(index(arrival),data.clipper.length-361);
  const now=Math.min(today,end);
  const tracked=index(Date.parse(data.tracking)+86400000-1);
  const initial=index(Date.parse('2025-02-01T17:00Z'));
  const slider=el('epoch');
  slider.max=end;
  setupChallenge(data,end);
  el('coverage').textContent=source+' · Retrieved '+data.retrieved+' · Tracking through '+data.tracking+
    '. Playback ends '+date(at(end))+'.'+(index(arrival)>end?' Snapshot needs refreshing.':'');
  let yaw,pitch,zoom,dx,dy,frame,clock,cursor,paths;
  const zero=[0,0,0];
  const reference={inner:1.92*au,all:6.2*au,earth:580000,jupiter:950000,clipper:.32*au};
  const names={earth:'Earth',moon:'Moon',europa:'Europa',mars:'Mars',jupiter:'Jupiter',clipper:'Clipper'};
  let pivot, markers, lastIndex;
  let preset='inner';
  const burns=new Map();
  let edited=null;
  const axes={forward:'along flight',side:'sideways outward',normal:'above the orbital plane'};
  function rebuild(){
    edited=burns.size?correctedPath(data,end,burns):null;
  }
  function loadBurn(i){
    const burn=burns.get(i);
    if(!burn)return;
    el('axis').value=burn.axis;
    el('impulse').value=burn.amount;
    el('impulseValue').value=burn.amount;
  }
  function renderBurns(){
    const list=[...burns.entries()].sort((a,b)=>a[0]-b[0]);
    el('burnCount').textContent=list.length?'· '+list.length:'';
    el('burns').replaceChildren(...list.map(([i,burn])=>{
      const button=document.createElement('button');
      button.type='button';
      button.textContent=date(at(i))+' · '+burn.amount+' m/s '+axes[burn.axis];
      button.onclick=()=>{stop();slider.value=i;loadBurn(i);renderBurns();draw();};
      return button;
    }));
    el('saveBurn').disabled=Number(slider.value)>=end;
    el('saveBurn').textContent=burns.has(Number(slider.value))?'Update correction':'Add correction';
  }
  function drawBurns(i,pink,teal){
    el('burnChart').hidden=!edited;
    if(!edited){el('burnResult').textContent='';return;}
    const gaps=edited.map((r,j)=>length(difference(r,position(data.clipper[j]))));
    const peak=Math.max(1,...gaps);
    const x=j=>62+438*j/end, y=v=>88-68*v/peak;
    const stride=Math.max(1,Math.floor(end/220));
    const points=[];
    for(let j=0;j<=end;j+=stride)points.push([x(j),y(gaps[j])]);
    points.push([x(end),y(gaps[end])]);
    const svg=el('burnChart').querySelector('svg');
    svg.innerHTML=label(62,14,'Separation (km)','start')+
      path(points,pink)+rule(x(i),18,x(i),92,teal,'4 3')+
      [...burns.keys()].map(j=>'<circle cx="'+x(j)+'" cy="'+y(gaps[j])+'" r="3.2" fill="'+pink+'"/>').join('')+
      label(52,y(peak)+4,Math.round(peak).toLocaleString('en-US'),'end')+
      label(52,92,'0','end')+
      label(62,106,'Launch','start')+label(500,106,'Arrival','end');
    el('burnResult').textContent='Arrival gap · '+km(gaps[end])+
      ' · Current gap · '+km(gaps[i]);
  }
  function reset(){
    const view=el('view').value==='custom'?preset:el('view').value;
    el('view').value=preset=view;
    pivot=['earth','jupiter','clipper'].includes(view)?view:'sun';
    yaw=-.32;pitch=.52;zoom=1/reference[view];dx=dy=0;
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
    const teal=color('teal'),purple=color('crest'),orange=color('orange'),pink=color('pink');
    const i=Number(slider.value);
    if(i!==lastIndex){paths=null;lastIndex=i;}
    const center=pivot==='sun'?zero:data[pivot][i];
    markers=[];
    el('pivot').value=pivot;
    const unit=zoom*Math.min(w,h)/2;
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    function project(r){
      const c=center;
      const x=r[0]-c[0],y=r[1]-c[1],z=r[2]-c[2];
      return [w/2+dx+unit*(x*cy-y*sy),h/2+dy-unit*((x*sy+y*cy)*cp+z*sp)];
    }
    function line(points,from,to,stroke,alpha=1,dash=false,width=1.5,stride=1){
      if(to<=from)return;
      ctx.beginPath();ctx.strokeStyle=stroke;ctx.lineWidth=width;
      ctx.globalAlpha=alpha;ctx.setLineDash(dash?[5,5]:[]);
      for(let j=from;j<=to;j+=stride)ctx.lineTo(...project(points[j]));
      ctx.lineTo(...project(points[to]));ctx.stroke();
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
    const bodies=['jupiter','mars','earth'];
    for(const key of bodies){
      const period={earth:1461,mars:2748,jupiter:data.jupiter.length-1}[key];
      const first=Math.max(0,i-period);
      line(data[key],first,Math.min(data[key].length-1,first+period),color('muted'),.5,false,1,unit>1e-5?1:4);
    }
    // Show a satellite's relative orbit translated to its parent's current position.
    for(const [key,parent,count] of [['moon','earth',110],['europa','jupiter',15]]){
      const gap=length(difference(data[key][i],data[parent][i]));
      if(gap*unit<10)continue;
      const first=Math.max(0,i-count);
      const orbit=data[key].slice(first,first+count+1).map((r,n)=>
        difference(r,data[parent][first+n]).map((v,k)=>v+data[parent][i][k]));
      line(orbit,0,count,color('muted'),.75,false,1);
      marker(data[key][i],names[key],purple,3,-12);
    }

    line(data.clipper,0,Math.min(i,1),teal,1,true,2);
    line(data.clipper,1,Math.min(tracked,i),teal,1,false,2);
    line(data.clipper,tracked,i,teal,1,true,2);
    let message='';
    if(el('compare').checked){
      if(i>=initial){
        const model=integrate(data.clipper[initial],(i-initial)*data.step,Number(el('step').value)*86400);
        line(model,0,model.length-1,orange,.95,false,1.7);
        marker(model.at(-1),'Sun only',orange,3,18);
        message='Model gap · '+km(length(difference(model.at(-1),position(data.clipper[i]))));
      }else message='Sun-only comparison begins February 1, 2025';
    }
    el('error').textContent=message;
    if(edited){
      const first=Math.min(...burns.keys());
      line(edited,first,Math.min(i,end),pink,1,false,1.8);
      if(i<end)line(edited,Math.max(i,first),end,pink,.9,true,1.6);
      if(i>=first)marker(edited[i],'Edited',pink,4,22);
    }
    drawBurns(i,pink,teal);
    const show=el('fan').checked;
    el('offsets').hidden=!show;
    el('spread').disabled=el('heading').disabled=!show;
    el('angle').value=el('heading').value+'°';
    el('delta').value=el('spread').value;
    el('forecast').textContent=show?'Purple · 90 days from '+date(at(i)):'';
    el('forecast').hidden=!show;
    if(show){
      if(!paths){
        paths=scenarios(data,i,Number(el('spread').value)/1000,Number(el('heading').value));
        const limit=Math.max(1,Math.ceil(Math.max(...paths.flatMap(p=>p.map((r,j)=>
          Math.abs(r[0]-data.clipper[i+4*j][0]))))/1e6));
        const offsetPlot=paths.map(p=>path(p.map((r,j)=>
          [62+j*4,72-(r[0]-data.clipper[i+4*j][0])*50/(limit*1e6)]),purple)).join('');
        el('offsets').querySelector('svg').innerHTML=label(62,14,'Offset (million km)','start')+
          '<g opacity=".55">'+offsetPlot+'</g>'+rule(62,72,422,72,teal,'5 4')+
          [limit,0,-limit].map(v=>label(52,77-50*v/limit,v,'end')).join('')+
          [0,30,60,90].map(v=>label(62+v*4,140,v+' d')).join('');
      }
      for(const path of paths)line(path,0,90,purple,.42,false,1);
      line(data.clipper,i,i+360,teal,1,true,2);
      const radius=Math.max(...paths.map(p=>length(difference(p.at(-1),data.clipper[i+360]))));
      el('forecast').textContent+=' Largest 90-day offset · '+km(radius);
    }
    marker(zero,'Sun',orange,6);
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
    if(Number(slider.value)===end){slider.value=0;draw();}
    cursor=Number(slider.value);clock=performance.now();
    el('playOrbit').textContent='Pause';frame=requestAnimationFrame(tick);
  };
  slider.oninput=()=>{stop();loadBurn(Number(slider.value));renderBurns();draw();};
  function jump(i,view){
    stop();slider.value=i;el('view').value=view;loadBurn(i);renderBurns();reset();
  }
  el('launch').onclick=()=>jump(0,'inner');
  el('now').onclick=()=>jump(now,'inner');
  el('arrival').onclick=()=>jump(end,'jupiter');
  el('impulse').oninput=()=>{el('impulseValue').value=el('impulse').value;};
  el('saveBurn').onclick=()=>{
    const i=Number(slider.value), amount=Number(el('impulse').value);
    if(i>=end)return;
    if(amount)burns.set(i,{axis:el('axis').value,amount});
    else burns.delete(i);
    rebuild();renderBurns();draw();
  };
  el('clearBurns').onclick=()=>{burns.clear();rebuild();renderBurns();draw();};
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
  el('heading').oninput=el('spread').oninput=()=>{paths=null;draw();};
  function magnify(k){
    const next=Math.max(1/(16*au),Math.min(1/2500,zoom*k));
    el('view').value='custom';
    dx*=next/zoom;dy*=next/zoom;zoom=next;draw();
  }
  el('closer').onclick=()=>magnify(1.5);
  el('farther').onclick=()=>magnify(1/1.5);
  function move(a,b,pan){
    if(pan){dx+=a;dy+=b;}else{yaw+=a*.008;pitch+=b*.008;}
    draw();
  }
  function focusBody(key){
    el('view').value='custom';
    pivot=key;dx=dy=0;draw();
  }
  el('pivot').onchange=e=>focusBody(e.target.value);
  canvas.ondblclick=e=>{
    const box=canvas.getBoundingClientRect();
    const hits=markers.map(m=>({...m,d:Math.hypot(m.u-e.clientX+box.left,m.v-e.clientY+box.top)}));
    const hit=hits.sort((a,b)=>a.d-b.d)[0];
    if(hit && hit.d<=12 && !['moon','europa'].includes(hit.key))focusBody(hit.key);
  };
  const pointers=new Map();
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);};
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
  canvas.onpointermove=e=>{
    const previous=pointers.get(e.pointerId);
    if(!previous)return;
    pointers.set(e.pointerId,e);
    if(pointers.size===2){
      const other=[...pointers.values()].find(p=>p.pointerId!==e.pointerId);
      const distance=p=>Math.max(1,Math.hypot(p.clientX-other.clientX,p.clientY-other.clientY));
      magnify(distance(e)/distance(previous));
    }else if(pointers.size===1){
      move(e.clientX-previous.clientX,e.clientY-previous.clientY,e.shiftKey||el('pan').checked);
    }
  };
  canvas.onwheel=e=>{
    e.preventDefault();
    const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1);
    magnify(Math.exp(-pixels*(e.ctrlKey ? .012 : .0025)));
  };
  canvas.onkeydown=e=>{
    const keys={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,-15],ArrowDown:[0,15]};
    if(keys[e.key])move(...keys[e.key],e.shiftKey);
    else if(['+','=','-'].includes(e.key))magnify(e.key==='-'?1/1.3:1.3);
    else return;
    e.preventDefault();
  };
  new ResizeObserver(draw).observe(canvas);
  new MutationObserver(()=>{paths=null;draw();}).observe(document.documentElement,{attributeFilter:['data-theme']});
  renderBurns();
  jump(now,'inner');
}
loadTrajectory(endpoint).then(setup).catch(e=>{
  el('state').textContent='Trajectory unavailable. Reload to retry.';console.error(e);
});
