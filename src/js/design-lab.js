import {bind,val,fmt,stats,chart,dot,line,path,teal,orange,el} from './practice-ui.js';
import {descent,section} from './design-path.js';
import {sequence} from './spectrum-model.js';
let seed=74;
const redraw=bind('midPoint',()=>{
  const t=val('blendBeam'),{b,h,area,delta}=section(t);
  const curve=Array.from({length:101},(_,i)=>section(i/100));
  chart('beamJoin','Depth (cm)','Width (cm)',[4,5],[1.8,4],(x,y)=>
    path(curve.map(v=>[x(v.h),y(240/v.h**3)]),teal)+line(x(4),y(3.75),x(5),y(1.92),orange)+dot(x(h),y(b),6,orange));
  const rand=sequence(seed);
  const errors=Array.from({length:20},()=>rand()>.5 ? .25:-.25);
  const run=a=>descent(val('eta'),val('curvature'),a);
  const exact=run(errors.map(()=>0)),noisy=run(errors);
  const max=Math.max(1,...exact.map(Math.abs),...noisy.map(Math.abs));
  chart('gradientRuns','Update','Parameter error', [0,20],[-max,max],(x,y,s)=>s(exact)+s(noisy,orange));
  stats('midPointStats',[['Area',fmt(area)+' cm²'],['Deflection',fmt(delta)+' mm'],['Slack',fmt(Math.max(0,.1-delta))+' mm'],['Step × curvature',fmt(val('eta')*val('curvature'))]]);
});
el('newGradient').onclick=()=>{seed++;redraw();};
