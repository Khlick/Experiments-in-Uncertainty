import './expand.js';
import {dot,label,line,path,grid,teal,orange} from './plot.js';
import {fs,days} from './spectrum-model.js';
export {get,num,fmt,listen,results} from './study-ui.js';
export const muted='var(--muted)',violet='var(--reject)';
export function axes(xmax,low,high,ylabel,xlabel,steps=4){
  const x=t=>60+435*t/xmax,y=v=>215-171*(v-low)/(high-low);
  let ink=label(60,22,ylabel,'start')+label(278,262,xlabel);
  for(const v of grid(low,high,4)) ink+=line(60,y(v),495,y(v),'var(--grid)')+label(52,y(v)+5,+v.toPrecision(3),'end');
  for(const t of grid(0,xmax,steps)) ink+=label(x(t),236,+t.toFixed(3));
  if(low<0) ink+=line(60,y(0),495,y(0),muted,'3 3');
  return {x,y,ink};
}
export function strip(x1,x2,c,opacity=.11){
  return '<rect x="'+x1+'" y="44" width="'+(x2-x1)+'" height="171" fill="'+c+'" opacity="'+opacity+'"/>';
}
export function trace(id,series,title,end=48,shade=false,extra=null){
  const peak=Math.max(1,...series.map(([a])=>a.reduce((v,b)=>Math.max(v,Math.abs(b)),0)));
  const top=Math.ceil(peak*2)/2;
  const {x,y,ink}=axes(end,-top,top,title,'Time (h)');
  let marks=ink;
  if(shade) for(let h=0;h<end;h+=24) marks+=strip(x(h),x(h+12),muted);
  if(extra) marks+=extra(x,y);
  for(const [data,color,dashed] of series){
    const pts=Array.from(data,(v,i)=>[x(i*24/fs),y(v)]).filter(p=>p[0]<=495);
    const curve=path(pts,color);
    marks+=dashed?curve.replace('<polyline','<polyline stroke-dasharray="5 4"'):curve;
  }
  document.getElementById(id).innerHTML=marks;
}
export function stems(id,values,selected,top=.8){
  const {x,y,ink}=axes(8,0,Math.max(top,...values.slice(0,65)), 'Peak amplitude (°C)','Frequency (cycles/day)',8);
  let marks=ink;
  for(let k=1;k<=8*days;k++){
    const on=selected(k/days);
    const px=x(k/days);
    marks+=line(px,215,px,y(values[k]),on?orange:teal);
    if(values[k]>1e-9||on) marks+=dot(px,y(values[k]),on?4:2,on?orange:teal);
  }
  document.getElementById(id).innerHTML=marks;
}
export function pickBin(id,slider,change){
  const svg=document.getElementById(id);
  svg.onclick=e=>{
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    if(p.x>=55&&p.x<=501){
      slider.value=Math.round((p.x-60)*64/435);
      change();
    }
  };
}
