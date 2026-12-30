const el=id=>document.getElementById(id);
const video=el('fieldMovie'), plot=el('fieldPlot'), svg=el('cellRegions');
const slider=el('filmFrame'),play=el('filmPlay'),summary=el('filmSummary');
const picks=[el('filmA'),el('filmB')],colors=['#65e5ff','#ffbd68'];
const opening=[3,23];
const fps=16, seconds=i=>2*i-64;
const time=i=>seconds(i)+' s';
const selected=()=>picks.map(p=>p.selectedIndex);
let cells,frame=0;

function highlight(){
  const ids=selected();
  const polygons=cells.map(({outline},i)=>{
    const color=colors[ids.indexOf(i)];
    return '<polygon data-cell="'+i+'" points="'+outline.join(' ')+'" '+
      (color?'class="chosen" style="color:'+color+'"':'')+'><title>Cell '+cells[i].id+'</title></polygon>';
  });
  svg.innerHTML=polygons.join('')+ids.map((id,k)=>{
    const points=cells[id].outline;
    const center=axis=>points.reduce((sum,p)=>sum+p[axis],0)/points.length;
    return '<text x="'+Math.min(502,Math.max(10,center(0)))+'" y="'+Math.min(507,Math.max(17,center(1)+5))+'" fill="'+colors[k]+'">'+(k?'B':'A')+'</text>';
  }).join('');
  paint(frame);
}

function paint(i){
  if(!cells)return;
  frame=Math.min(319,Math.max(0,i));
  slider.value=frame+Number(slider.min);
  slider.setAttribute('aria-valuetext','Frame '+slider.value+', '+time(frame));
  el('frameNumber').textContent=slider.value;
  el('filmClock').textContent=time(frame)+(frame<32?' · Before ET-1':' · From ET-1');
  const ids=selected();
  const values=ids.map(id=>cells[id].values[frame].toFixed(2));
  el('readingA').textContent=values[0];el('readingB').textContent=values[1];
  if(video.paused)summary.textContent=ids.map((id,k)=>{
    const series=cells[id].values.slice(0,frame+1);
    return 'Cell '+cells[id].id+' · ΔF/F₀ '+values[k]+' · peak so far at '+time(series.indexOf(Math.max(...series)));
  }).join('   |   ');
  const w=plot.clientWidth,h=plot.clientHeight,dpr=window.devicePixelRatio||1;
  if(!w||!h)return;
  if(plot.width!==Math.round(w*dpr)||plot.height!==Math.round(h*dpr)){
    plot.width=Math.round(w*dpr);plot.height=Math.round(h*dpr);
  }
  const ctx=plot.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  const x=t=>44+t*(w-69)/319,y=z=>22+(4-z)*(h-61)/4.5;
  ctx.font='12px system-ui';ctx.fillStyle='#e8eff6';ctx.textAlign='left';
  ctx.fillText('ΔF/F₀',7,16);
  ctx.textAlign='right';
  for(const z of [-.5,0,1,2,3,4]){
    ctx.fillText(z,38,y(z)+4);ctx.fillStyle=z===0?'#8594a6':'#304052';
    ctx.fillRect(x(0),y(z),w-69,1);ctx.fillStyle='#e8eff6';
  }
  ctx.textAlign='center';
  for(let t=32;t<=319;t+=w<500?100:50)ctx.fillText(seconds(t),x(t),h-23);
  ctx.fillText('Seconds from ET-1 addition',w/2,h-6);
  ctx.strokeStyle='#dce6f3';ctx.setLineDash([3,4]);
  ctx.beginPath();ctx.moveTo(x(32),18);ctx.lineTo(x(32),h-39);ctx.stroke();ctx.setLineDash([]);
  function trace(id,color,width){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
    for(let t=0;t<=frame;t++)ctx.lineTo(x(t),y(cells[id].values[t]));
    ctx.stroke();
  }
  if(el('filmTraces').checked)cells.forEach((_,id)=>trace(id,'#c6dded18',1));
  ids.forEach((id,k)=>{
    trace(id,colors[k],2.4);
    ctx.fillStyle=colors[k];ctx.beginPath();ctx.arc(x(frame),y(cells[id].values[frame]),4,0,2*Math.PI);ctx.fill();
  });
}

function fail(){
  summary.textContent='Recording unavailable. Reload or continue with the simulated cells below.';
  play.disabled=true;
}
async function init(){
  const [response,movie]=await Promise.all(['g3.json','g3.mp4'].map(file=>
    fetch(new URL('../data/calcium/'+file,import.meta.url))));
  if(!response.ok||!movie.ok)throw Error('Missing cell data');
  // A local static server may lack byte-range support. Seek within the short clip locally.
  video.src=URL.createObjectURL(await movie.blob());
  await new Promise((resolve,reject)=>{
    video.addEventListener('loadeddata',resolve,{once:true});
    video.addEventListener('error',reject,{once:true});
  });
  cells=await response.json();
  picks.forEach((select,k)=>{
    cells.forEach(({id})=>select.add(new Option(id,id)));
    select.value=opening[k];
    select.onchange=()=>{
      if(picks[0].value===picks[1].value)picks[1-k].value=select.dataset.last;
      picks.forEach(p=>p.dataset.last=p.value);
      highlight();
    };
    select.dataset.last=select.value;
  });
  svg.onclick=e=>{
    const id=e.target.closest('polygon')?.dataset.cell;
    if(id===undefined)return;
    const select=picks[Number(el('filmPick').value)];
    select.value=cells[id].id;select.onchange();
  };
  el('filmOutlines').onchange=e=>svg.classList.toggle('quiet',!e.target.checked);
  el('filmTraces').onchange=()=>paint(frame);
  function seek(index){
    video.pause();
    video.currentTime=(index+.5)/fps;
  }
  slider.oninput=()=>seek(Number(slider.value)-Number(slider.min));
  el('filmRestart').onclick=()=>seek(0);
  function compare(pair,index){
    picks.forEach((p,k)=>p.dataset.last=p.value=pair[k]);
    highlight();
    seek(index);
    play.focus({preventScroll:true});
    el('recordLab').scrollIntoView({
      block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
    });
  }
  el('filmTogether').onclick=()=>compare([62,100],185);
  el('filmContrast').onclick=()=>compare(opening,cells[0].values.length-1);
  el('filmTogether').disabled=el('filmContrast').disabled=false;
  el('filmStim').onclick=()=>seek(32);
  ['peakA','peakB'].forEach((key,k)=>{
    el(key).onclick=()=>{
      const values=cells[selected()[k]].values;
      seek(values.indexOf(Math.max(...values)));
    };
  });
  el('filmSpeed').onchange=e=>video.playbackRate=Number(e.target.value);
  video.onplay=()=>{play.textContent='Pause';summary.textContent='Pause to compare peak times so far.';};
  video.onpause=()=>{play.textContent='Play';paint(frame);};
  video.onseeked=()=>paint(Math.floor(video.currentTime*fps));
  video.onended=()=>paint(319);
  if(video.requestVideoFrameCallback){
    const present=(_,meta)=>{
      if(!video.seeking)paint(Math.round(meta.mediaTime*fps));
      video.requestVideoFrameCallback(present);
    };
    video.requestVideoFrameCallback(present);
  }else video.ontimeupdate=()=>paint(Math.floor(video.currentTime*fps));
  play.onclick=()=>{
    if(!video.paused)return video.pause();
    if(frame===cells[0].values.length-1)video.currentTime=0;
    video.play().catch(fail);
  };
  new ResizeObserver(()=>paint(frame)).observe(plot);
  highlight();
  play.disabled=false;
  if(video.error)fail();
}
video.onerror=fail;
init().catch(fail);
