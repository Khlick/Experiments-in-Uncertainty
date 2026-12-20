import './expand.js';
import {calibration,chain,stiffness,loads,factor,solve,inner,leastSquares} from './linear-model.js';
import {label,grid,line,path,dot,teal,orange} from './plot.js';

const get=id=>document.getElementById(id),num=id=>Number(get(id).value);
const fmt=x=>Number(x.toPrecision(6));
const F=factor(chain(stiffness));
const response=solve(F,[0,1,0]),base=solve(F,[5,0,-3]),truth=solve(F,loads);
function inverse(){
  const noise=num('error');
  const y=truth.map((v,i)=>v-base[i]+[.06,-.04,.08][i]*noise);
  const best=leastSquares(response.map(v=>[v]),y)[0];
  const force=get('auto').checked?best:num('trial');
  get('trial').disabled=get('auto').checked;
  get('trialOut').value=fmt(force)+' N';get('errorOut').value=noise+'×';
  const pred=response.map(v=>force*v),r=y.map((v,i)=>v-pred[i]);
  const x=i=>130+156*i,Y=v=>247-87*v;
  let ink=label(60,22,'Added displacement (m)','start');
  for(const v of [0,.5,1,1.5,2,2.5]) ink+=line(60,Y(v),516,Y(v),'var(--grid)')+label(50,Y(v)+4,v,'end');
  for(let i=0;i<3;i++){
    ink+=line(x(i),Y(y[i]),x(i),Y(pred[i]),'currentColor','3 2')
      +dot(x(i),Y(y[i]),8,orange)+dot(x(i),Y(pred[i]),5,teal)+label(x(i),270,'Gauge '+(i+1))
      +label(x(i),296,fmt(y[i]/response[i])+' N');
  }
  get('gauges').innerHTML=ink;
  const direction=inner(response,r);
  get('forceGuide').textContent='Each dashed gap is a reading minus its prediction. '+
    (Math.abs(direction)<1e-13?'The weighted gaps cancel. Moving the force either way increases the sum of squared gaps.':
    'The weighted sum aᵀr is '+(direction>0?'positive. Increase':'negative. Decrease')+' the force slightly to reduce the sum of squared gaps.');
  get('fitResults').innerHTML=[['Best F',fmt(best)+' N'],['Σ residual²',fmt(inner(r,r))+' m²'],['aᵀr',(Math.abs(inner(r,response))<1e-13?'≈ 0':fmt(inner(r,response)))+' m²/N']].map(([name,v])=>'<div>'+name+'<strong>'+v+'</strong></div>').join('');
}
for(const id of ['error','trial','auto']) get(id).oninput=inverse;
inverse();

const seed=()=>[1,2,3,4,5,6].map((x,i)=>[x,.52*x+[.08,-.1,.16,-.08,.02,.04][i]]);
let points=seed();
const x=v=>64+70*v,y=v=>303-61*v;
function draw(){
  const offset=num('offset')===0?0:10**num('offset');
  get('offsetOut').value=offset.toLocaleString('en-US');
  const {qr,normal,centered,center}=points.length<2?{}:calibration(points.map(([t,v])=>[t+offset,v]));
  let ink=label(64,23,'Added displacement (m)','start')+label(310,355,'Load (N)');
  for(const v of grid(0,4,4)) ink+=line(64,y(v),554,y(v),'var(--grid)')+label(51,y(v)+4,v,'end');
  for(const v of grid(0,7,7)) ink+=label(x(v),326,v);
  if(centered){
    ink+='<defs><clipPath id="calibrationArea"><rect x="64" y="59" width="490" height="244"/></clipPath></defs><g clip-path="url(#calibrationArea)">';
    const predict=t=>centered[0]+centered[1]*(t+offset-center);
    if(get('residuals').checked) for(const [t,v] of points) ink+=line(x(t),y(v),x(t),y(predict(t)),orange,'4 3');
    ink+=path([0,7].map(t=>[x(t),y(predict(t))]),teal)+'</g>';
  }
  ink+=points.map(([t,v])=>dot(x(t),y(v),5,orange)).join('');
  get('scatter').innerHTML=ink;
  get('slopes').innerHTML=[['Normal equations',normal],['QR',qr],['Centered QR',centered]].map(([name,p])=>'<div>'+name+'<strong>'+(p?fmt(p[1])+' m/N':'Unresolved')+'</strong></div>').join('');
  get('fitNote').textContent=centered?points.length+' points · centered QR intercept at 0 N = '+fmt(centered[0]+centered[1]*(offset-center))+' m':'Choose at least two distinct loads.';
  get('undo').disabled=!points.length;
  get('add').disabled=points.length>=40;
}
function add(t,v){
  if(points.length>=40||t<0||t>7||v<0||v>4||!Number.isFinite(t+v)){
    get('fitNote').textContent='Enter a load from 0 to 7 N and a displacement from 0 to 4 m.';
    return;
  }
  points.push([Math.round(t*100)/100,Math.round(v*100)/100]);draw();
}
get('scatter').onclick=e=>{
  const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(get('scatter').getScreenCTM().inverse());
  add((pt.x-64)/70,(303-pt.y)/61);
};
get('offset').oninput=get('residuals').onchange=draw;
get('add').onclick=()=>add(get('load').valueAsNumber,get('reading').valueAsNumber);
get('undo').onclick=()=>{if(points.length)points.pop();draw();};
get('clearData').onclick=()=>{points=[];draw();};
get('reset').onclick=()=>{points=seed();get('offset').value=0;draw();};
draw();
