import {bind,el,val,fmt,stats,chart,orange,line,path,dot} from './practice-ui.js';
import {chains} from './simulation-checks.js';
let seed=78;
const render=bind('chainCheck',()=>{
  const n=val('retained'),warm=val('discard'),runs=chains(n,val('widthCheck'),warm,seed);
  const colors=['var(--teal)',orange,'var(--reject)','currentColor'];
  chart('manyChains','Step','Win probability p',[0,n+warm],[0,1],(x,y,s)=>
    line(x(warm),41,x(warm),213,'currentColor','3 3')+runs.map((a,i)=>s(a.values.filter((_,j)=>j%5===0),colors[i],5,1)).join(''));
  chart('chainMeans','Starting probability','Retained mean',[0,1],[0,1],(x,y)=>
    line(x(0),y(14/17),x(1),y(14/17),'currentColor','4 4')+
    runs.map((a,i)=>dot(x(a.start),y(a.mean),6,colors[i])).join(''));
  stats('chainCheckStats',runs.map(a=>['Start '+a.start+' → '+fmt(a.mean),'SE '+fmt(a.naive)+' / '+fmt(a.se)]));
});
el('rerunChains').onclick=()=>{seed++;render();};
