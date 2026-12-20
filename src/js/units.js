import {get,num,fmt,results,listen,stream} from './study-ui.js';
import {mean,animals,redraw} from './study-model.js';
import {dot,label,line,teal,orange} from './plot.js';
import {summary} from './monte-model.js';

const methods=['pool','animal','both'],names=['Individual cells','Whole animals','Animals, then cells'];
let data,observed,rows,last;
function draw(){
  last=methods.map((method,i)=>{
    const trial=redraw(data,method);
    rows[i].push(trial.value);
    return trial;
  });
}
function render(){
  const method=num('highlight'),n=data.length,m=data[0].length;
  const all=data.flat();
  const low=Math.floor(Math.min(20,...all)),high=Math.ceil(Math.max(80,...all));
  const x=v=>80+315*(v-low)/(high-low);
  let ink=label(20,20,'Animal','start')+label(235,20,'Cell intensity')+label(437,20,'Copies');
  data.forEach((row,i)=>{
    const y=46+210*(i+.5)/n;
    ink+=label(35,y+4,i+1)+line(80,y,420,y,'var(--grid)');
    row.forEach((v,j)=>ink+=dot(x(v),y+Math.sin(j*2.4)*Math.min(9,70/n),2.3,teal));
    ink+=dot(x(mean(row)),y,5,orange)+label(437,y+4,last?last[method].draws[i]:'—');
  });
  get('groupsPlot').innerHTML=ink+label(80,283,low)+label(395,283,high)+label(235,283,'Intensity (a.u.)');
  const span=Math.max(1,...rows.map(row=>row.reduce((s,v)=>Math.max(s,Math.abs(v-observed)),0)))*1.05;
  const X=v=>240+195*(v-observed)/span;
  ink='';
  rows.forEach((row,i)=>{
    const bottom=78+i*89,counts=Array(31).fill(0);
    for(const v of row) counts[Math.floor(15.5*(1+(v-observed)/span))]++;
    const max=Math.max(...counts,1);
    ink+=label(42,bottom-57,names[i],'start')+line(45,bottom,435,bottom,'var(--grid)');
    counts.forEach((k,j)=>{
      const h=45*k/max;
      ink+='<rect x="'+(45+j*390/31)+'" y="'+(bottom-h)+'" width="11.8" height="'+h+'" fill="'+(i===method?teal:'var(--muted)')+'"/>';
    });
    if(last) ink+=dot(X(last[i].value),bottom-4,4,orange);
  });
  get('unitHist').innerHTML=ink+line(240,24,240,259,'currentColor','4 4')+
    [observed-span,observed,observed+span].map(v=>label(X(v),281,fmt(v))).join('');
  results('unitStats',[['Resamples',rows[0].length],['Model SE',fmt(Math.sqrt(num('spread')**2/n+16/(n*m)))],...rows.map((r,i)=>[names[i]+' SE',fmt(Math.sqrt(summary(r).variance))])]);
  get('unitNote').textContent=n+' animals × '+m+' cells = '+n*m+' readings. '+(last?names[method]+' · '+last[method].draws.filter(v=>v).length+' animals contributed to the latest mean of '+fmt(last[method].value)+'.':'Choose One draw and compare the copies from each animal.');
}
const stop=stream('unit',draw,render);
function clear(){stop();rows=[[],[],[]];last=null;render();}
function reset(){
  data=animals(num('subjects'),num('cells'),num('spread'));
  observed=mean(data.map(mean));clear();
}
get('unitReset').onclick=clear;
get('fresh').onclick=reset;
listen('subjects cells spread',reset);
listen('highlight',render);
reset();
