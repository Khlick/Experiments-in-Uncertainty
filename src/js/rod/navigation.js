const path=['retina','whole','discs','photon'];
const names={retina:'retina',whole:'whole rod',discs:'between discs',photon:'follow one photon'};

export function depth(mode){
  if(mode==='structures')return -1;
  return path.includes(mode)?path.indexOf(mode):1;
}

export function limits(mode){
  if(mode==='photon')return [.35,38];
  if(mode==='structures')return [.6,38];
  return [.65,({retina:3,whole:10,stack:32,discs:4})[mode]??38];
}

export function neighbor(mode,direction){
  if(!path.includes(mode)&&mode!=='stack')return;
  return path[depth(mode)+direction];
}

// Only a gesture that *begins* at the limit can cross it. A trackpad's
// trailing wheel events extend the current gesture instead of starting one.
export function wheelGate(){
  let last=-Infinity;
  return now=>{
    const fresh=now-last>350;
    last=now;
    return fresh;
  };
}

export function bindZoom(canvas,camera,controls,mode,navigate,inFlight){
  const gate=wheelGate();
  const edge=()=>camera.zoom>=controls.maxZoom-.00001?1:camera.zoom<=controls.minZoom+.00001?-1:0;
  const notice=document.createElement('span');
  notice.id='zoomHint';
  notice.setAttribute('role','status');
  canvas.parentElement.append(notice);
  function refresh(){
    const dir=edge(),next=dir&&neighbor(mode(),dir);
    const message=next?'Zoom '+(dir>0?'in':'out')+' again · '+names[next]:'';
    if(notice.textContent!==message)notice.textContent=message;
  }
  controls.addEventListener('change',refresh);
  canvas.addEventListener('wheel',e=>{
    if(!e.deltaY)return;
    const fresh=gate(performance.now()),dir=-Math.sign(e.deltaY);
    const next=neighbor(mode(),dir);
    if(inFlight()){
      e.preventDefault();e.stopImmediatePropagation();
      return;
    }
    if(!controls.enabled||next&&edge()===dir){
      e.preventDefault();e.stopImmediatePropagation();
      if(controls.enabled&&fresh&&next)navigate(next);
    }
  },{capture:true,passive:false});

  // Let OrbitControls finish the pinch and release its pointer capture
  // before changing scenes. A parallel two-finger pan stays on this scale.
  let pinch;
  const span=([a,b])=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  canvas.addEventListener('touchstart',e=>{
    const dir=edge();
    pinch=!inFlight()&&controls.enabled&&dir&&e.touches.length===2?
      {dir,start:span(e.touches),mode:mode()}:null;
  },{passive:true});
  canvas.addEventListener('touchmove',e=>{
    if(!pinch||e.touches.length!==2)return;
    const distance=(span(e.touches)-pinch.start)*pinch.dir;
    if(distance< -6)pinch=null;
    else pinch.cross=distance>Math.max(12,pinch.start*.08);
  },{passive:true});
  canvas.addEventListener('touchend',()=>{
    if(pinch?.cross&&controls.enabled&&pinch.mode===mode()&&edge()===pinch.dir){
      const next=neighbor(mode(),pinch.dir);
      if(next)navigate(next);
    }
    pinch=null;
  });
  canvas.addEventListener('touchcancel',()=>{pinch=null});
  return refresh;
}
