import {alignSweeps} from './learning.js?v=2';
import {get,axes} from './study-ui.js';
import {dot,line,path,grid,teal,orange} from './plot.js';
import {simulateFleet,fleetExperiment,fleetCredit} from './fleet-model.js';
import {readings,compare,evaluateSplit,average} from './generalization-model.js?v=2';

let seed=3040,shown=false;
const fixed=x=>x.toFixed(2);
function draw(){
  alignSweeps(seed);
  const data=readings(seed),degree=get('degree').value;
  const fit=compare(data,degree);
  const {x,y,ink}=axes([0,10],[-4,20],'Response (mV)','Input (V)');
  const marks=(points,color)=>points.map(([v,r])=>dot(x(v),y(r),4,color)).join('');
  const residuals=data.later.map(([v,r])=>line(x(v),y(r),x(v),y(fit.at(v)),orange)).join('');
  get('sweep').innerHTML=ink+line(x(0),y(fit.mean),x(10),y(fit.mean),'currentColor','5 5')
    +path(grid(.2,9.8,180).map(v=>[x(v),y(fit.at(v))]),teal)
    +marks(data.train,teal)+(shown?residuals+marks(data.later,orange):'');
  get('reveal').disabled=shown;
  get('repeat').disabled=!shown;
  get('trial').textContent='First sweep '+fixed(fit.train)+' mV'+
    (shown?' · Later sweep '+fixed(fit.later)+' mV · Later using the first mean '+fixed(fit.baseline)+' mV':' · Later readings hidden');
  get('repeats').hidden=true;
}
function repeat(){
  const experiments=Array.from({length:100},(_,i)=>readings(seed+i));
  const errors=['1','3','9'].map(d=>experiments.map(e=>compare(e,d).later));
  const scale=96/Math.max(...errors.flat());
  const panel=get('repeats');
  panel.hidden=false;
  panel.innerHTML='<strong>Later error across 100 pairs of sweeps</strong>'+errors.map((values,i)=>{
    const dots=values.map((v,j)=>dot(2+v*scale,1+j%6,0.48,i===2?orange:teal)).join('');
    return '<div>'+['Line','Cubic','Degree 9'][i]+' · mean '+fixed(average(values))+' mV<svg viewBox="0 0 100 7" aria-hidden="true">'+dots+'</svg></div>';
  }).join('')+'Each dot is one later RMSE. All rows run from 0 to '+fixed(96/scale)+' mV. Degree 9 beat the cubic in '+errors[2].filter((v,i)=>v<errors[1][i]).length+' of 100 pairs.';
}
get('degree').onchange=draw;
get('reveal').onclick=()=>{shown=true;draw();};
get('repeat').onclick=repeat;
get('fresh').onclick=()=>{seed++;shown=false;draw();};
get('resetFit').onclick=()=>{seed=3040;shown=false;get('degree').value='3';draw();};
draw();

const fleet=fleetExperiment();
const records=simulateFleet();
const explanations={
  random:'Both colors can occur on the same day and on the same instrument. This asks about missing rows within a familiar history.',
  devices:'The orange instruments never appear in training. Their sites and dates are familiar. This asks about a new device at a known site.',
  later:'Training stops on day 70. After a gap, the same 48 instruments return on days 72–95. This matches the next-shift task.',
  leak:'Invalid forecast. The answer arrives 24 hours after the decision. Copying that answer produces a perfect score even without sensors.'
};
function split(){
  const mode=get('split').value;
  const result=evaluateSplit(records,mode);
  const devices=[...new Set(result.train.concat(result.test).map(r=>r.device))].sort();
  const ctx=get('map').getContext('2d');
  ctx.clearRect(0,0,950,480);
  for(const [rows,color] of [[result.train,teal],[result.test,orange]]){
    ctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue(color.slice(4,-1));
    for(const r of rows)ctx.fillRect((r.day-1)*10,devices.indexOf(r.device)*10,9,9);
  }
  get('meaning').textContent=explanations[mode];
  get('splitResult').textContent=result.train.length+' training · '+result.test.length+' held out · '+
    (mode==='leak'?'Invalid':'Sensor')+' error '+result.error.toFixed(4)+' · Constant forecast '+(100*result.rate).toFixed(2)+'% → error '+result.baseline.toFixed(4);
}
get('split').onchange=split;
get('resetSplit').onclick=()=>{get('split').value='random';split();};
new MutationObserver(split).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
split();
for(const node of document.querySelectorAll('.credit'))node.prepend(fleetCredit+' ');
const queue=fleet.decide('validation').filter(r=>r.day===87&&r.flagged).sort((a,b)=>b.score-a.score);
get('alarms').innerHTML=queue.map(r=>`<li>${r.device}<span style="width:${r.score*200}%"></span>${(100*r.score).toFixed(1)}%</li>`).join('');
for(const b of document.querySelectorAll('[data-setting]')){
  b.onclick=()=>{
    const control=get(b.dataset.control);
    control.value=b.dataset.setting;
    if(control.id==='degree'){
      shown=true;
      draw();
      if(b.hasAttribute('data-repeat'))repeat();
    }else split();
    control.focus({preventScroll:true});
    control.closest('.lab').scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  };
}
