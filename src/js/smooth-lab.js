import {el,val,fmt,bind,stats,chart,line,dot,teal,orange} from './practice-ui.js';
import {smooth} from './smoothing.js';
const amplitude=x=>Math.abs(x)<1e-12?0:fmt(x);
bind('smoothLab',()=>{
  const m=val('spanSamples'),f=val('checkTone');
  const {input,output,gain,before,after}=smooth(m,el('padding').value==='repeat');
  chart('smoothTime','Hours','Deviation (°C)',[0,48],[-1.2,1.2],(x,y,s)=>
    s(input.slice(0,129),teal,24/64)+s(output.slice(0,129),orange,24/64));
  chart('smoothFreq','Cycles/day','Gain or amplitude (°C)',[0,8],[0,1.1],(x,y,s)=>
    s(Array.from({length:321},(_,i)=>gain(i/40)),'currentColor',1/40)+
    before.slice(0,65).map((v,k)=>line(x(k/8),y(0),x(k/8),y(v),teal)+dot(x(k/8),y(v),2,teal)+dot(x(k/8),y(after[k]),2.8,orange)).join('')+
    dot(x(f),y(gain(f)),5,'currentColor'));
  stats('smoothLabStats',[['Window',fmt(m*24/64)+' h'],['Gain',amplitude(gain(f))],['Input',fmt(before[f*8])+' °C'],['Repeating prediction',amplitude(before[f*8]*gain(f))+' °C'],['Measured output',amplitude(after[f*8])+' °C']]);
});
