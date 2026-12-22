import {get,num,fmt,results,listen,stream} from './study-ui.js';
import {mean,animals,redraw} from './study-model.js';
import {dot,label,line,teal,orange} from './plot.js';
import {allocations,design} from './study-budget.js';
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
  results('unitStats',[['Resamples',rows[0].length],['Model SE',fmt(design(n,m,num('spread'),0).se)],...rows.map((r,i)=>[names[i]+' SE',fmt(Math.sqrt(summary(r).variance))])]);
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

// A planning change never replaces measured cells until the reader opts in.
let selected,best;
function plan(){
  const budget=num('budget'),sd=num('planSD'),cost=num('animalCost');
  const choices=allocations(budget,sd,cost);
  const max=choices.at(-1).a;
  get('planAnimals').max=max;
  const a=num('planAnimals');
  selected=choices[a-3];
  best=choices.reduce((b,d)=>d.variance<b.variance?d:b);
  for(const id of ['budget','animalCost','planSD','planAnimals']) get(id+'Out').value=num(id);
  const x=i=>54+(i-3)*44;
  const top=Math.max(...choices.map(d=>d.se))*1.1;
  const y=v=>228-176*v/top;
  let ink=label(12,21,'Standard error (a.u.)','start')+label(458,21,'Lower is better','end');
  for(let i=0;i<=4;i++){
    const v=i*top/4;
    ink+=line(48,y(v),464,y(v),'var(--grid)')+label(41,y(v)+5,v.toFixed(2),'end');
  }
  for(let i=3;i<=12;i++){
    const d=choices[i-3],cx=x(i);
    ink+=label(cx,251,i)+label(cx,307,d?d.m:'–');
    if(!d) continue;
    if(i>3) ink+=line(x(i-1),y(choices[i-4].se),cx,y(d.se),teal);
    if(Math.abs(d.variance-best.variance)<1e-10)
      ink+='<circle cx="'+cx+'" cy="'+y(d.se)+'" r="11" stroke="currentColor" fill="none"/>';
    ink+=dot(cx,y(d.se),i===a?7:4,i===a?orange:teal);
  }
  get('budgetPlot').innerHTML=ink+label(252,273,'Animals')+label(252,331,'Cells per animal');
  const winners=choices.filter(d=>Math.abs(d.variance-best.variance)<1e-10);
  get('bestPlan').textContent='Lowest SE · '+winners.map(d=>d.a+' × '+d.m).join(' or ')+' · '+fmt(best.se)+' a.u.';
  get('planLabel').textContent=a+' animals × '+selected.m+' cells · '+a*selected.m+' readings';
  get('planSpend').textContent=a*cost+' for animals + '+a*selected.m+' for cells · '+(budget-selected.spent)+' credits left';
  results('varianceParts',[['Animal variance term',fmt(selected.between)],['Cell variance term',fmt(selected.within)],['Model SE',fmt(selected.se)+' a.u.']]);
}
listen('budget planSD animalCost planAnimals',plan);
get('chooseBest').onclick=()=>{get('planAnimals').value=best.a;plan();};
get('startPlan').onclick=async ()=>{
  if(document.fullscreenElement) await document.exitFullscreen();
  get('planner').classList.remove('expanded');
  for(const [id,value] of [['subjects',selected.a],['cells',selected.m],['spread',num('planSD')]]){
    get(id).value=value;
    get(id+'Out').value=value;
  }
  reset();
  get('unitOne').focus({preventScroll:true});
  get('explore').scrollIntoView({block:'start'});
};
get('planReset').onclick=()=>{
  for(const id of ['budget','planSD','animalCost','planAnimals']) get(id).value=get(id).defaultValue;
  plan();
};
plan();
