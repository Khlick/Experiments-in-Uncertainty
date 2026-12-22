import './expand.js';
import {grid,line,label,path,dot,teal,orange} from './plot.js';
export {line,label,path,dot,teal,orange};
export const el=id=>document.getElementById(id);
export const val=id=>Number(el(id).value);
export const fmt=x=>Number.isFinite(x)?Number(x.toPrecision(4)):'—';
export function bind(id,render){
  const root=el(id);
  function draw(){
    for(const input of root.querySelectorAll('input[type=range]')){
      root.querySelector('output[for="'+input.id+'"]').value=input.value;
    }
    render();
  }
  root.addEventListener('input',draw);
  draw();
  return draw;
}
export function stats(id,items){
  el(id).innerHTML=items.map(([name,value])=>'<div>'+name+'<strong>'+value+'</strong></div>').join('');
}
export function chart(id,xlabel,ylabel,[xmin,xmax],[ymin,ymax],draw,square=false){
  const left=square?182:68,right=536-left;
  const x=v=>left+(right-left)*(v-xmin)/(xmax-xmin);
  const y=v=>213-172*(v-ymin)/(ymax-ymin);
  let ink=label(left,21,ylabel,'start')+label(268,264,xlabel);
  const tick=v=>Number(v.toPrecision(3));
  for(const v of grid(ymin,ymax,4)) ink+=line(left,y(v),right,y(v),'var(--grid)')+label(left-8,y(v)+5,tick(v),'end');
  for(const v of grid(xmin,xmax,4)) ink+=label(x(v),235,tick(v));
  const series=(a,color=teal,step=1,start=0)=>path(a.map((v,i)=>[x(start+i*step),y(v)]),color);
  el(id).innerHTML=ink+draw(x,y,series);
}
