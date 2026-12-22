import {readout} from './math.js';
import './expand.js';
import {playback} from './playback.js';
import {equation} from './roots.js';
import {customObjective,golden,newtonMinimum,landscapes,search,deflection,lightest} from './optimization-model.js';
import {grid,path,line,dot,label,teal,orange} from './plot.js';

const get=id=>document.getElementById(id),num=id=>get(id).valueAsNumber;
const fmt=v=>Number.isFinite(v)?Number(v.toPrecision(5)):'—';
const metrics=(id,list)=>get(id).innerHTML=list.map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join('');
const watch=(ids,fn)=>ids.split(' ').forEach(id=>get(id).oninput=fn);
const stroke=(coords,color,dash='')=>path(coords,color).replace('<polyline','<polyline stroke-dasharray="'+dash+'"');

function history(id,values){
  const lo=Math.min(...values),hi=Math.max(...values);
  const x=i=>72+466*i/Math.max(5,values.length-1),y=v=>98-74*(v-lo)/(hi-lo||1);
  get(id).innerHTML=label(64,30,fmt(hi),'end')+label(64,102,fmt(lo),'end')
    +line(72,104,538,104)+label(305,125,'Update')+label(72,125,0)+label(538,125,Math.max(5,values.length-1))
    +path(values.map((v,i)=>[x(i),y(v)]),teal)+dot(x(values.length-1),y(values.at(-1)),4,orange);
}

const presets=[
  ['27/x^3 + x',1,6,2],
  ['(x-2)^2',-1,5,4],
  ['0.25*x^4 - x^2 + 0.2*x + 2',-2,2,0],
  ['x^3',-1,1,0]
];
let rows=[],objective,message;
const scalar=playback('explore',i=>{
  const r=rows[i],isGold=get('method').value==='gold';
  get('oneStatus').textContent=message||r?.status||(i===rows.length-1?'Update limit':'Update '+i);
  if(!r){
    for(const id of ['onePlot','oneHistory','oneResults','oneStep']) get(id).textContent='';
    return;
  }
  const a=isGold?num('a'):Math.min(num('a'),r.x,r.next??r.x);
  const b=isGold?num('b'):Math.max(num('b'),r.x,r.next??r.x);
  const pts=grid(a,b,400).map(t=>[t,objective(t)[0]]);
  const values=pts.map(p=>p[1]).filter(Number.isFinite);
  const lo=Math.min(...values,r.y),hi=Math.max(...values,r.y);
  const x=t=>74+472*(t-a)/(b-a),y=v=>267-211*(v-lo)/(hi-lo||1);
  let ink=label(74,25,'Objective J','start')+label(310,326,'Design x');
  for(const v of grid(lo,hi===lo?lo+1:hi,4)) ink+=line(74,y(v),546,y(v),'var(--grid)')+label(66,y(v)+4,+v.toPrecision(3),'end');
  for(const t of grid(a,b,5)) ink+=label(x(t),299,+t.toPrecision(3));
  let d='',pen='M';
  for(const [t,v] of pts){
    if(!Number.isFinite(v)){pen='M';continue;}
    d+=pen+x(t)+' '+y(v);pen='L';
  }
  ink+='<path d="'+d+'" fill="none" stroke="'+teal+'" stroke-width="2.5"/>';
  if(isGold){
    ink+='<rect x="'+x(r.a)+'" y="40" width="'+(x(r.b)-x(r.a))+'" height="236" fill="'+teal+'" opacity=".13"/>';
    for(const [t,v] of [[r.u,r.fu],[r.v,r.fv]]) ink+=line(x(t),276,x(t),y(v),orange,'4 4')+dot(x(t),y(v),5,orange);
    readout(get('oneStep'),'['+fmt(r.a)+', '+fmt(r.b)+'] · J(u) = '+fmt(r.fu)+' · J(v) = '+fmt(r.fv)+(i===rows.length-1?'':r.fu<=r.fv?' · Keep the left portion through v. The lower test value is at u or tied.':' · Keep the right portion from u. The lower test value is at v.'));
  }else{
    if(Number.isFinite(r.c)){
      const model=pts.map(([t])=>[x(t),y(r.y+r.d*(t-r.x)+r.c*(t-r.x)**2/2)]);
      ink+='<clipPath id="fitBox"><rect x="74" y="40" width="472" height="236"/></clipPath><g clip-path="url(#fitBox)">'+stroke(model,orange,'6 4')+'</g>';
    }
    if(Number.isFinite(r.next)) ink+=line(x(r.next),40,x(r.next),276,orange,'4 4');
    get('oneStep').textContent='Slope '+fmt(r.d)+' · curvature '+fmt(r.c)+(Number.isFinite(r.next)?' · The fitted parabola turns at x − slope / curvature ≈ '+fmt(r.next)+(r.c<0?' (a local maximum of the fit).':'.'):' · No further step.');
  }
  get('onePlot').innerHTML=ink+dot(x(r.x),y(r.y),6,orange);
  metrics('oneResults',[['Current x',fmt(r.x)],['J(x)',fmt(r.y)],isGold?['Width',fmt(r.b-r.a)]:['|Slope|',fmt(Math.abs(r.d))],isGold?['Evaluations',r.calls]:['Update',i]]);
  history('oneHistory',rows.slice(0,i+1).map(p=>p.y));
});
function resetOne(){
  const gold=get('method').value==='gold';
  get('initial').closest('label').hidden=gold;
  const tol=Number(get('tol').value),limit=Number(get('limit').value);
  get('oneSettings').textContent=(gold?'Width':'Absolute slope')+' ≤ '+tol+' · '+limit+' updates';
  message='';
  try{
    objective=equation(get('expression').value);
    if(!(num('a')<num('b'))||(!gold&&!Number.isFinite(num('initial')))) throw Error('Check the interval and starting value.');
    rows=gold?golden(t=>objective(t)[0],num('a'),num('b'),tol,limit):newtonMinimum(objective,num('initial'),tol,limit);
  }catch(e){rows=[];message=e.message;}
  scalar(rows.length-1);
}
function choose(){
  const values=presets[get('example').selectedIndex];
  ['expression','a','b','initial'].forEach((id,i)=>get(id).value=values[i]);
  resetOne();
}
get('example').onchange=choose;
watch('method expression a b initial tol limit',resetOne);
choose();

// Draw level curves by intersecting each grid cell with the requested levels.
function contours(fn,levels){
  const axis=grid(-3,3,80);
  const data=axis.map(y=>axis.map(x=>[x,y,fn(x,y)[0]]));
  return levels.map(level=>{
    let d='';
    for(let j=1;j<data.length;j++) for(let i=1;i<data.length;i++){
      const cell=[data[j-1][i-1],data[j-1][i],data[j][i],data[j][i-1]];
      let pen='M';
      cell.forEach(([x,y,v],k)=>{
        const [u,w,z]=cell[(k+1)%4];
        if((v<level)===(z<level)) return;
        const t=(level-v)/(z-v);
        d+=pen+X(x+(u-x)*t)+' '+Y(y+(w-y)*t);
        pen=pen==='M'?'L':'M';
      });
    }
    return '<path d="'+d+'" fill="none" stroke="'+teal+'" opacity=".68" stroke-width="1.4"/>';
  }).join('');
}
const X=x=>280+x*60,Y=y=>205-y*60;
let terrain,track,background,field;
const travel=playback('land',i=>{
  if(!track.length) return;
  const r=track[i],shown=track.slice(0,i+1);
  const random=get('strategy').value==='random';
  const best=shown.find(p=>p.cost===r.best);
  const points=shown.map(p=>[X(p.x),Y(p.y)]);
  get('contour').innerHTML=background+(random?'':path(points,orange))
    +points.map(p=>dot(...p,3,orange)).join('')+dot(X(best.x),Y(best.y),8,'currentColor')+dot(X(r.x),Y(r.y),5,orange);
  get('landStatus').textContent=r.status||(i===track.length-1?'Update limit':'Update '+i)+(random?'': ' · step size '+fmt(r.step));
  const prev=track[i-1];
  get('landGuide').textContent=!prev?'Choose Next. Each teal contour connects points with equal cost.':
    (random?'New trial':'Orange move')+' from cost '+fmt(prev.cost)+' to '+fmt(r.cost)+'. '+
    (r.cost<prev.best?'This is the best point so far.':r.cost>prev.cost?'Cost rose. Compare the orange point with the best location.':'The best cost did not change.');
  metrics('landResults',[['Current (x, y)',fmt(r.x)+', '+fmt(r.y)],['Objective',fmt(r.cost)],['Best seen',fmt(r.best)],['Best location',fmt(best.x)+', '+fmt(best.y)]]);
  history('landHistory',shown.map(p=>random?p.best:p.cost));
});
function resetLand(){
  try{prepareLand();}
  catch(e){
    terrain=null;track=[];travel(0);
    get('landStatus').textContent=e.message;
    for(const id of ['contour','landResults','landHistory','landGuide']) get(id).textContent='';
  }
}
function prepareLand(){
  const key=get('terrain').value,mode=get('strategy').value;
  get('custom').closest('label').hidden=key!=='custom';
  const name=key==='custom'?key+get('custom').value:key;
  if(terrain!==name){
    terrain=name;
    field=key==='custom'?customObjective(get('custom').value):landscapes[key];
    const levels={valley:[.1,.5,1,2,4,8,12,18,26,36,48],wells:[-.35,0,.5,1,2,3,4,5,7,10,15,22,32,44],wifi:[.65,.8,1,1.1,1.3,1.5,1.7,1.85,1.95,1.99]};
    if(key==='custom'){
      const xs=grid(-3,3,20);
      const values=xs.flatMap(x=>xs.map(y=>field(x,y)[0]));
      if(!values.every(Number.isFinite)) throw Error('Use a smooth function defined throughout the square.');
      const min=Math.min(...values),max=Math.max(...values);
      levels.custom=grid(0,1,14).slice(1).map(t=>min+(max-min)*t*t);
    }
    background=line(X(-3),Y(0),X(3),Y(0),'var(--grid)')+line(X(0),Y(-3),X(0),Y(3),'var(--grid)')+contours(field,levels[key]);
    for(let v=-3;v<=3;v++) background+=label(X(v),408,v)+label(84,Y(v)+5,v,'end');
    background+=label(280,430,'x')+label(55,210,'y');
  }
  for(const id of ['x0','y0','alpha']) get(id+'Out').value=num(id);
  get('alpha').disabled=mode==='random';
  track=search(field,num('x0'),num('y0'),mode,num('alpha'),Number(get('budget').value));
  get('landSettings').textContent=get('budget').value+' updates';
  travel(track.length-1);
}
watch('custom terrain strategy alpha x0 y0 budget',resetLand);
get('contour').onclick=e=>{
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(get('contour').getScreenCTM().inverse());
  if(p.x<100||p.x>460||p.y<25||p.y>385) return;
  get('x0').value=(p.x-280)/60;get('y0').value=(205-p.y)/60;resetLand();
};
resetLand();

function beam(){
  const limit=num('cap'),eps=num('allow'),b=num('width'),h=num('depth');
  const best=lightest(limit,eps),worst=deflection(b-eps,h-eps);
  for(const id of ['cap','allow','width','depth']) get(id+'Out').value=num(id);
  const x=v=>90+90*(v-1),y=v=>382-90*(v-1);
  const boundary=(v,e)=>e+Math.cbrt(24/(limit*(v-e)));
  const edge=e=>grid(1,5,240).map(v=>[x(v),y(Math.min(5,boundary(v,e)))]);
  let ink=label(90,16,'Depth h (cm)','start')+label(270,430,'Width b (cm)');
  for(let v=1;v<=5;v++) ink+=line(x(v),22,x(v),382,'var(--grid)')+line(90,y(v),450,y(v),'var(--grid)')+label(x(v),404,v)+label(78,y(v)+5,v,'end');
  if(best) ink+='<polygon fill="'+teal+'" opacity=".2" points="90,22 '+edge(eps).join(' ')+' 450,22"/>';
  if(eps) ink+=stroke(edge(0),'currentColor','5 4');
  if(best) ink+=path(edge(eps),teal)+dot(x(best.b),y(best.h),7,teal);
  const iso=grid(Math.max(1,b*h/5),Math.min(5,b*h),100).map(v=>[x(v),y(b*h/v)]);
  get('design').innerHTML=ink+stroke(iso,orange,'4 3')+dot(x(b),y(h),5,orange);
  get('designStatus').textContent=best?(worst<=limit+1e-10?'Meets the limit':'Exceeds the limit'):'No feasible design in this range';
  get('optimum').disabled=!best;
  get('optimum').onclick=()=>{
    get('width').value=Math.ceil((best.b-1e-10)*100)/100;
    get('depth').value=best.h;beam();
  };
  metrics('beamResults',[['Area',fmt(b*h)+' cm²'],['Nominal deflection',fmt(deflection(b,h))+' mm'],['Worst deflection',fmt(worst)+' mm'],['Minimum area',best?fmt(best.area)+' cm²':'None']]);
}
watch('cap allow width depth',beam);
beam();
