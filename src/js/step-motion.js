// Each solver owns its discrete states. Only tween the drawing between renders.
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
export function duration(root){
  if(reduced.matches || document.hidden) return 0;
  const speed=root.querySelector('.bar input[data-speed], #rate');
  return Math.min(520,310/Number(speed?.value||1));
}

const attributes={
  circle:['cx','cy','r'],line:['x1','x2','y1','y2'],rect:['x','y','width','height'],
  polygon:['points'],polyline:['points'],path:['d']
};
function scene(svg){
  const marks=new Map(),counts=new Map();
  for(const node of svg.querySelectorAll('line,circle,rect,polyline,polygon,path')){
    if(node.closest('defs,clipPath,marker')) continue;
    const type=node.localName;
    // Preserve panel identity when the active color moves to the next interval.
    const style=[type,node.getAttribute('stroke'),node.getAttribute('stroke-dasharray')];
    if(type==='circle') style.push(node.getAttribute('r'),node.getAttribute('fill'));
    const key=node.dataset.mark||(type==='polygon'?type:style.join(':'));
    const i=counts.get(key)||0;
    counts.set(key,i+1);
    marks.set(key+'-'+i,node);
  }
  return marks;
}
const numeric=/-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi;
function tween(node,name,start,end){
  if(!start||!end||start===end) return;
  // Grow or retract traces without changing the numerical endpoints.
  const target=end;
  if(name==='points'){
    const a=start.trim().split(/\s+/),b=end.trim().split(/\s+/);
    const shorter=a.length<b.length?a:b;
    const count=Math.abs(a.length-b.length);
    if(count && (node.localName==='polyline'||node.ownerSVGElement.id==='power')){
      const last=shorter.length-(node.localName==='polygon'?2:1);
      shorter.splice(last,0,...Array(count).fill(shorter[last]));
      start=a.join(' ');
      end=b.join(' ');
    }
  }
  const parts=end.split(numeric);
  if(parts.length<2 || start.replace(numeric,'#')!==end.replace(numeric,'#')) return;
  const a=start.match(numeric).map(Number),b=end.match(numeric).map(Number);
  return t=>{
    if(t===1){node.setAttribute(name,target);return;}
    let value=parts[0];
    for(let i=0;i<a.length;i++) value+=(a[i]+(b[i]-a[i])*t)+parts[i+1];
    node.setAttribute(name,value);
  };
}

function observePlot(svg){
  const root=svg.closest('.lab');
  let previous=scene(svg),frame;
  const observer=new MutationObserver(records=>{
    if(records.every(record=>record.addedNodes[0]?.hasAttribute?.('data-exit'))) return;
    cancelAnimationFrame(frame);
    const old=previous;
    previous=scene(svg);
    const ms=duration(root);
    if(!ms||!old.size||svg.matches(':active')||!svg.getClientRects().length) return;
    const jobs=[];
    for(const [key,node] of previous){
      const prior=old.get(key);
      if(!prior){
        if(node.localName==='polygon'){
          node.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:ms,easing:'ease-out'});
        }else node.animate([{opacity:0},{}],ms);
        continue;
      }
      for(const name of attributes[node.localName]){
        const job=tween(node,name,prior.getAttribute(name),node.getAttribute(name));
        if(job) jobs.push(job);
      }
      const fill=node.getAttribute('fill'),before=prior.getAttribute('fill');
      if(fill && before && fill!==before) node.animate([{fill:before},{fill}],ms);
    }
    // Retract the last integration panel on a backward step.
    if(root.dataset.page==='distance'){
      const group=document.createElementNS(svg.namespaceURI,'g');
      for(const [key,node] of old){
        if(node.localName!=='polygon'||previous.has(key)) continue;
        const ghost=node.cloneNode();
        group.append(ghost);
        const exit=ghost.animate([{clipPath:'inset(0 0 0 0)'},{clipPath:'inset(0 100% 0 0)'}],{duration:ms,fill:'forwards'});
        exit.onfinish=()=>ghost.remove();
      }
      if(group.childElementCount){
        group.setAttribute('data-exit','');
        svg.append(group);
      }
    }
    if(!jobs.length) return;
    const start=performance.now();
    function paint(now){
      const progress=Math.min(1,Math.max(0,(now-start)/ms));
      const eased=1-(1-progress)**3;
      for(const job of jobs) job(eased);
      if(progress<1) frame=requestAnimationFrame(paint);
    }
    paint(start);
  });
  observer.observe(svg,{childList:true});
}

export function enableMotion(){
  for(const svg of document.querySelectorAll('.motion .lab svg[id]')) observePlot(svg);
  for(const box of document.querySelectorAll('.motion #augmented,.motion #bits')){
    const selector=box.id==='bits'?'b':'td';
    let last=[];
    new MutationObserver(()=>{
      const ms=duration(box.closest('.lab'));
      last=Array.from(box.querySelectorAll(selector),(node,i)=>{
        if(ms && last[i]!=null && last[i]!==node.textContent)
          node.animate([{backgroundColor:'var(--teal)',color:'var(--paper)'},{}],ms);
        return node.textContent;
      });
    }).observe(box,{childList:true});
  }
}
