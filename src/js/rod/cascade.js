import {recoveryTime} from './trial.js';
import {discState} from './disc-state.js';

// A guide entry is a point of interest on the existing 5 ms recording.
// The display clock expands fast events. It does not measure reaction durations.
export function photonGuide(trace,event=0){
  const hit=trace.captures[event];
  if(!hit)return [];
  const frames=trace.frames;
  const {bin}=discState(frames[0],trace,event);
  const post=frames.filter(f=>f.time>=0);
  const last=post.at(-1);
  const ready=recoveryTime(trace);
  const recovery=post.find(f=>ready!==null&&f.time>=ready&&f.time>=.25)??last;
  const off=post.find(f=>!f.cascade[event].active)??last;
  const extreme=score=>post.reduce((a,b)=>score(b)>score(a)?b:a);
  const drive=f=>.15*f.cascade[event].single+f.cascade[event].double;
  const pde=extreme(drive),low=extreme(f=>-f.cGMP[bin]),current=extreme(f=>f.suppression);
  const ca=extreme(f=>-f.calcium[bin]);
  const falling=post.find(f=>f.time>pde.time&&drive(f)<=drive(pde)/2)??last;
  const active=post.filter(f=>f.cascade[event].active);
  const within=fraction=>active[Math.min(active.length-1,Math.max(1,Math.floor(active.length*fraction)))]??post[0];
  const start=frames.find(f=>f.time>=-.15);
  const steps=[];
  function add(key,f,id,title,body){
    steps.push({key,time:f.time,id,title,body});
  }
  add('dark',start,'1f88','Before the flash','Inside rhodopsin, 11-cis retinal waits for a photon. Beside it, α holds GDP and forms transducin with βγ. The current and glutamate release are steady.');
  add('capture',post[0],'3pxo','A photon changes retinal','Absorption converts 11-cis retinal to all-trans. Rhodopsin reaches its active form, Meta II. These early changes happen within the first time step shown here.');
  add('exchange',within(.32),'6oy9','One receptor activates many transducins','R* promotes GDP release from α. This structure catches the empty binding pocket. GTP binding frees α from βγ. R* can repeat the exchange. As PDE6 starts breaking down cGMP, watch the first channels close.');
  add('kinase',within(.8),'7mt8','The receptor begins to switch off','GRK1 phosphorylates active rhodopsin, limiting further activation of transducin. Active α subunits keep signaling. Channels respond to falling cGMP, independently of this shutoff step.');
  add('arrestin',off,'5w0p','Arrestin caps the receptor','Arrestin blocks further coupling to transducin. This is the first recorded frame after R* shuts off. Does the current immediately return to baseline?');
  add('enzyme',pde,'7jsn','The enzyme amplifies the signal','Two activated α subunits can relieve inhibition of one PDE6. Active enzymes hydrolyze many free cGMP molecules to 5′-GMP. The structure was trapped with an inhibitor.');
  const poreAt=f=>discState(f,trace,event).pores[1]?'7rhh':'7rh9';
  add('channel',low,poreAt(low),'Local cGMP reaches its minimum','Less cGMP means fewer channels conduct Na⁺ and Ca²⁺. The enlarged pore is the middle example. Compare its state with the conductance of all channels in this slice.');
  if(current.inward<1){
    add('current',current,poreAt(current),'Why does the peak level off?','Almost all the inward current has been suppressed. Another capture can prolong channel closure, but little current remains to switch off. The trace combines all captures in this rod.');
  }else add('current',current,poreAt(current),'Why is there still inward current?','The trace adds up current loss along the whole rod. Even when all three examples close, other channels still conduct. The voltage can keep falling after current loss peaks.');
  add('feedback',ca,'2r2i','Why does cGMP rise again?','Fewer open channels let Ca²⁺ in, but the exchanger keeps removing it. As Ca²⁺ falls, GCAPs stimulate guanylyl cyclase to make more cGMP. The cursor marks the local Ca²⁺ minimum, after feedback has begun. The structure shows calcium-bound GCAP1 for comparison.');
  add('gtp',falling,'1fqj','Transducin switches off','RGS9 helps transducin α split GTP into GDP and phosphate. As α switches off, PDE6 γ can inhibit the enzyme again. The gold pocket holds GDP and aluminum fluoride, a transition-state mimic. The cursor marks half the peak PDE6 drive from this capture.');
  const reopening=post.find(f=>f.time>low.time&&poreAt(f)==='7rhh');
  if(poreAt(low)==='7rh9'&&reopening&&reopening.time<recovery.time)
    add('reopen',reopening,'7rhh','Inward current returns','As cGMP recovers, channels open more often. Watch ions enter the middle pore again. Compare the local conductance with how much current the whole rod has recovered.');
  add('restored',recovery,poreAt(recovery),'The response subsides','Restored cGMP favors reopening. Compare the traces with their dark levels. Electrical recovery does not turn all-trans retinal back into 11-cis retinal. Pigment regeneration requires the visual cycle.');
  const sorted=steps.sort((a,b)=>a.time-b.time);
  sorted.at(-1).end=last.time;
  return sorted;
}

export function guideIndex(steps,time){
  return Math.max(0,steps.findLastIndex(s=>s.time<=time+1e-8));
}

// Monotone Hermite interpolation keeps the cursor moving continuously
// across different time scales without overshooting the next landmark.
export function guidePosition(steps,position){
  const i=Math.min(steps.length-1,Math.floor(position));
  const u=Math.min(1,position-i);
  const a=steps[i].time,b=steps[i+1]?.time??steps[i].end??a;
  const dt=b-a;
  const slope=d=>d>0&&dt>0?2*d*dt/(d+dt):0;
  const start=slope(a-(steps[i-1]?.time??(a-dt)));
  const end=slope((steps[i+2]?.time??steps.at(-1).end??b)-b);
  const time=a+u*(dt*u*(3-2*u)+(1-u)*((1-u)*start-u*end));
  return {i,time};
}

export function guideOffset(steps,time){
  const i=guideIndex(steps,time);
  if(time<=steps[i].time)return i;
  let lo=i,hi=i+1;
  for(let n=0;n<20;n++){
    const mid=(lo+hi)/2;
    if(guidePosition(steps,mid).time<time)lo=mid;
    else hi=mid;
  }
  return (lo+hi)/2;
}

// Approximate pore center from transverse clearances in the registered
// 7RHH heavy-atom model. Local +Y points out of the cell. Values in nm.
export const porePath=[
  [2,0,-.12],[1.5,.24,-.18],[1,.08,0],[.5,-.02,-.06],[0,.02,.10],
  [-.5,.12,.32],[-1,.14,.30],[-1.5,.02,.14],[-2,-.02,.10],[-2.5,-.02,.02],
  [-3,-.16,.04],[-4,-.18,.14],[-5,-.32,-.02],[-6,-.56,-.04],[-6.5,-.62,.12]
];

export function ionLocation(progress,closed,lane){
  // Closed-state markers turn back outside the vestibule.
  const y=closed?3.45+5.3*(2*progress-1)**2:8.75-22*progress;
  const spread=Math.max(0,y-2,-6.5-y);
  let x=0,z=0;
  if(spread){
    const edge=y>2?porePath[0]:porePath.at(-1);
    x=edge[1]+spread*.21*Math.sin(lane);
    z=edge[2]+spread*.18*Math.cos(lane);
  }else{
    const i=Math.max(1,porePath.findIndex(p=>p[0]<=y));
    const a=porePath[i-1],b=porePath[i],t=(y-a[0])/(b[0]-a[0]);
    x=a[1]+t*(b[1]-a[1]);z=a[2]+t*(b[2]-a[2]);
  }
  return [x,y,z];
}
