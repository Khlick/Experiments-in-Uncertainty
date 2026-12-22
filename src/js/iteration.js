import {showMath} from './math.js';
import {playback} from './playback.js';
import './expand.js';
import {equation,examples,solve,basin} from './roots.js';
import {velocity,turn} from './calculus.js';
import {grid,dot,line,label,path,teal,orange} from './plot.js';

const get=id=>document.getElementById(id),number=id=>Number(get(id).value);
const fmt=x=>x==null?'—':Number(x.toPrecision(6)).toString();
const purple='var(--reject)';
function frame(xmin,xmax,ymin,ymax,title){
  const x=v=>78+506*(v-xmin)/(xmax-xmin);
  const y=v=>300-252*(v-ymin)/(ymax-ymin);
  let ink=label(78,25,title,'start');
  for(const t of grid(ymin,ymax,4)) ink+=line(78,y(t),584,y(t),'var(--grid)')+label(71,y(t)+5,+t.toPrecision(3),'end');
  for(const t of grid(xmin,xmax,5)) ink+=label(x(t),326,+t.toPrecision(3));
  ink+=line(78,y(0),584,y(0));
  return {x,y,ink};
}
const summary=(id,entries)=>get(id).innerHTML=entries.map(([name,v])=>'<div>'+name+'<strong>'+v+'</strong></div>').join('');

let orbit,map;
const web=playback('explore',i=>{
  const {x,y,ink}=frame(0,6,0,6,'Next time estimate (s)');
  const pts=[[x(orbit[0]),y(0)]];
  for(let k=1;k<=i;k++) pts.push([x(orbit[k-1]),y(orbit[k])],[x(orbit[k]),y(orbit[k])]);
  get('web').innerHTML=ink+line(x(0),y(0),x(6),y(6),'currentColor','5 5')
    +'<clipPath id="webBox"><rect x="78" y="48" width="506" height="252"/></clipPath><g clip-path="url(#webBox)">'
    +path(grid(0,6,180).map(t=>[x(t),y(map(t))]),teal)+path(pts,orange)+dot(...pts.at(-1),5,orange)+'</g>'
    +dot(x(turn),y(turn),5,teal);
  const t=orbit[i],prior=orbit[i-1];
  get('webGuide').textContent=i===0?'Start on the horizontal axis. Choose Next to read the teal curve.':
    'From '+fmt(prior)+' s, '+(get('reflect').checked?'reflect across the turning time':'add λ × velocity = '+fmt(number('gain'))+' × ('+fmt(velocity(prior))+')')+
    ' to get '+fmt(t)+' s. '+(t<0||t>6?'This leaves the plotted trip.':'The horizontal segment carries this value to the diagonal.');
  summary('webResults',[['Update',i],['Time (s)',fmt(t)],['Velocity (m/s)',fmt(velocity(t))],
    ['Behavior',t<0||t>6?'Left the trip':Math.abs(t-turn)<1e-6?'Near the turn':i>=2 && Math.abs(t-orbit[i-2])<1e-12?'Repeating':'Iterating']]);
});
function resetWeb(){
  const r=number('gain'),reflect=get('reflect').checked;
  get('gain').disabled=reflect;
  get('gainOut').value=reflect?'—':r.toFixed(2);
  get('startOut').value=number('start')+' s';
  map=reflect?t=>2*turn-t:t=>t+r*velocity(t);
  orbit=[number('start')];
  for(let i=0;i<30;i++){
    const t=map(orbit.at(-1));orbit.push(t);
    if(t<0||t>6||Math.abs(t-turn)<1e-6) break;
  }
  web(orbit.length-1,1);
}
for(const id of ['gain','start','reflect']) get(id).oninput=resetWeb;
resetWeb();

let run,f,method;
function history(rows,i){
  const data=rows.slice(0,i+1);
  const magnitude=v=>Math.log10(Math.max(Math.abs(v),1e-16));
  const logs=data.flatMap(r=>[magnitude(r.y),magnitude(r.width??r.dx??1)]);
  const lo=Math.floor(Math.min(...logs,Math.log10(number('tol')))),hi=Math.ceil(Math.max(0,...logs))+1;
  const x=k=>78+505*k/Math.max(4,i),y=v=>119-98*(v-lo)/(hi-lo);
  const yy=v=>y(magnitude(v));
  let ink=label(67,27,'1e'+hi,'end')+label(67,123,'1e'+lo,'end')+line(78,119,583,119)
    +line(78,yy(number('tol')),583,yy(number('tol')),'currentColor','4 4')
    +label(78,141,'0')+label(330,141,'Iteration')+label(583,141,Math.max(4,i));
  for(const [val,color] of [[r=>r.y,teal],[r=>r.width??r.dx,orange]]){
    const pts=data.flatMap((r,j)=>val(r)==null?[]:[[x(j),yy(val(r))]]);
    ink+=path(pts,color)+pts.map(p=>dot(...p,3,color)).join('');
  }
  get('progressPlot').innerHTML=ink;
  get('steps').innerHTML=data.map((r,k)=>'<tr>'+[k,fmt(r.x),fmt(r.y),fmt(r.width??r.dx),fmt(r.dx==null||!r.x?null:Math.abs(r.dx/r.x)*100)].map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('');
}
function geometry(r){
  const c=r.construction;
  const points=method==='bisect'?[r.a,r.b]:[r.x,c?.x??number('first'),c?.old??(method==='secant'?number('second'):r.x)];
  const left=Math.min(...points),right=Math.max(...points),margin=Math.max(.35,(right-left)*.22);
  const start=left-margin,end=right+margin;
  const data=grid(start,end,350).map(t=>[t,f(t)[0]]);
  const vals=data.map(p=>p[1]).filter(Number.isFinite).concat(0,r.y,c?.y??0);
  const low=Math.min(...vals),high=Math.max(...vals),pad=(high-low||1)*.12;
  const {x,y,ink}=frame(start,end,low-pad,high+pad,'f(x)');
  const seg=(a,b,color)=>line(x(a),y(0),x(a),y(b),color,'5 4')+dot(x(a),y(b),4,color);
  let shape='';
  if(method==='bisect'){
    shape+='<rect x="'+x(r.a)+'" y="48" width="'+(x(r.b)-x(r.a))+'" height="252" fill="'+teal+'" opacity=".12"/>';
    shape+=seg(r.a,f(r.a)[0],teal)+seg(r.b,f(r.b)[0],teal);
  }else if(c){
    const u=Math.min(...points),v=Math.max(...points);
    shape+=line(x(u),y(c.m*(u-r.x)),x(v),y(c.m*(v-r.x)),orange)+seg(c.x,c.y,orange);
    if(c.old!=null) shape+=seg(c.old,f(c.old)[0],orange);
  }else if(method==='secant') shape+=seg(r.a,f(r.a)[0],teal);
  let curve='',pen='M';
  for(const [t,value] of data){
    if(!Number.isFinite(value)){pen='M';continue;}
    curve+=pen+x(t)+' '+y(value);
    pen='L';
  }
  curve='<path d="'+curve+'" stroke="'+teal+'" fill="none"/>';
  get('construction').innerHTML=ink+'<clipPath id="viewport"><rect x="77" y="47" width="508" height="254"/></clipPath><g clip-path="url(#viewport)"><g stroke-width="2">'+curve+'</g>'+shape+seg(r.x,r.y,orange)+dot(x(r.x),y(0),5,orange)+'</g>';
}
const solver=playback('solver',i=>{
  const r=run.rows[i];
  get('state').textContent=i===run.rows.length-1||!r?run.status:'Iteration '+i+' · '+(i?'in progress':'initial estimate');
  if(!r){
    for(const id of ['construction','progressPlot','steps','results','update','rootGuide']) get(id).textContent='';
    return;
  }
  geometry(r);history(run.rows,i);
  const c=r.construction;
  if(method==='bisect'||c) showMath(get('update'),method==='bisect'?'('+fmt(r.a)+' + '+fmt(r.b)+') / 2 = '+fmt(r.x):
    fmt(c.x)+' − ('+fmt(c.y)+') / ('+fmt(c.m)+') = '+fmt(r.x));
  else get('update').textContent='Start at '+fmt(r.x)+'. Step once to draw the line.';
  const next=run.rows[i+1];
  get('rootGuide').textContent=(method==='bisect'?
    'The orange point tests the midpoint. '+(next?'Keep the '+(next.a===r.a?'left':'right')+' half because the endpoint signs differ there.':''):
    c?'The '+(method==='secant'?'line through two guesses':'tangent at the last guess')+' crosses the axis at the new x. The vertical gap to teal is the remaining error in f. ':
    'The orange gap shows how far f(x) is from zero. ')+
    (!next?'Stop here. Compare the residual with the tolerance below.':'');
  summary('results',[['Iteration',i],['Estimate',fmt(r.x)],['|f(x)|',fmt(Math.abs(r.y))],
    [method==='bisect'?'Half-width':'|Step|',fmt(r.width??r.dx)]]);
});
function restart(){
  method=get('method').value;
  get('second').closest('label').hidden=method==='newton';
  get('settings').textContent=get('rule').selectedOptions[0].text+' · '+get('tol').value+' · '+get('limit').value+' updates';
  try{
    f=equation(get('formula').value);
    const a=get('first').valueAsNumber,b=get('second').valueAsNumber;
    run=solve(f,method,a,method==='newton'?a:b,{tol:number('tol'),limit:number('limit'),rule:get('rule').value});
  }catch(err){run={rows:[],status:err.message};}
  solver(run.rows.length-1);
}
function preset(){
  const [,expr,a,b]=examples[number('example')];
  get('formula').value=expr;get('first').value=a;get('second').value=b;
  restart();
}
examples.forEach(([name],i)=>get('example').add(new Option(name,i)));
get('example').onchange=preset;
for(const id of ['first','second','formula','method','tol','limit','rule']) get(id).oninput=restart;
preset();

function basins(){
  const center=number('center'),span=number('span');
  const x=t=>66+500*(t-center+span/2)/span;
  const colors=[teal,purple,orange];
  let ink=label(66,23,'Starting value','start');
  for(let i=0;i<500;i++){
    const {root}=basin(center+span*((i+.5)/500-.5));
    ink+='<rect x="'+(66+i)+'" y="42" width="1.1" height="90" fill="'+(root==null?'var(--grid)':colors[root+1])+'"/>';
  }
  for(const t of grid(center-span/2,center+span/2,4)) ink+=label(x(t),157,+t.toFixed(5));
  const result=basin(center);
  get('map').innerHTML=ink+line(316,34,316,137)+dot(316,35,5,'currentColor');
  get('centerOut').value=fmt(center);
  get('destination').textContent=result.root==null?'Unresolved after at most 50 updates':'Root '+result.root+' after '+result.i+' updates';
}
get('center').oninput=get('span').onchange=basins;
get('map').onclick=e=>{
  const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(get('map').getScreenCTM().inverse());
  get('center').value=number('center')+(pt.x-316)*number('span')/500;
  basins();
};
get('inspect').onclick=()=>{
  get('example').value=3;get('method').value='newton';preset();
  get('first').value=get('center').value;
  get('tol').value='1e-10';get('limit').value='80';get('rule').value='both';restart();location.hash='solver';
};
basins();
