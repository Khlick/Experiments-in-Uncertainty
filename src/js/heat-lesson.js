import {showMath} from './math.js';
import {initialRod,advanceRod,end,ambient} from './heat-steps.js';
import {dot,line,path,label,teal,orange} from './plot.js';

const get=id=>document.getElementById(id);
const num=id=>Number(get(id).value);
const fmt=v=>Number(v.toFixed(3));
const site=()=>num('hotSite');
const held=()=>get('heating').value==='held';
const profile=get('rodProfile');
let history=[],timer=null;
const cells=Array.from({length:end+1},(_,i)=>{
  const cell=document.createElement('button');

  cell.onclick=()=>{get('hotSite').value=i;reset();};
  get('rod').append(cell);
  return cell;
});

function plot(row,next,probe){
  const narrow=profile.clientWidth<580;
  const width=narrow?390:860,base=narrow?166:200;
  const x=i=>44+(width-62)*i/end,y=T=>base-(base-32)*(T-ambient)/100;
  const rod=get('rod');
  rod.style.marginLeft=100*(44-(width-62)/48)/width+'%';
  rod.style.marginRight=100*(18-(width-62)/48)/width+'%';
  profile.setAttribute('viewBox','0 0 '+width+' '+(base+35));
  let ink=label(44,16,'Temperature (°C)','start')+label(width-18,16,'Position (cm)','end');
  for(const v of [20,45,70,95,120]){
    ink+=line(44,y(v),width-18,y(v),'var(--grid)')+label(37,y(v)+5,v,'end');
  }
  for(let i=0;i<=end;i+=narrow?6:3) ink+=label(x(i),base+23,i);
  ink+=line(x(site()),30,x(site()),base,orange,'3 3');
  ink+=path(row.map((v,i)=>[x(i),y(v)]),teal);
  ink+=path(next.map((v,i)=>[x(i),y(v)]),orange).replace('<polyline','<polyline stroke-dasharray="5 4"');
  row.forEach((v,i)=>ink+=dot(x(i),y(v),i===probe?5:2.6,i===probe?'currentColor':teal));
  profile.innerHTML=ink+dot(x(probe),y(next[probe]),3.5,orange);
}

const ends=()=>Object.fromEntries([0,end].map(i=>[i,{mode:get('end'+i).value,temp:num('temp'+i)}]));
function draw(){
  const row=history.at(-1),i=num('probeHeat'),dt=num('heatDt');
  const next=advanceRod(row,site(),held(),dt,ends());
  const step=history.length-1;
  get('heatPrev').disabled=!step;
  get('heatState').textContent=(timer?'Running':step?'Paused':'Ready')+' · Step '+step+' · '+fmt(step*dt)+' s';
  get('heatRateOut').value=num('heatRate')+'×';
  get('hotSiteOut').value=site()+' cm';
  get('tempOut').value=num('heatTemp')+' °C';
  get('dtOut').value=dt+' s';
  get('probeOut').value=i+' cm';
  cells.forEach((cell,j)=>{
    const amount=(row[j]-ambient)/100;
    cell.style.backgroundColor='hsl('+(202-192*amount)+' 78% '+(37+15*amount)+'%)';
    cell.title=j+' cm · '+fmt(row[j])+' °C';
    cell.setAttribute('aria-label',cell.title);
    cell.setAttribute('aria-pressed',j===site());
  });
  plot(row,next,i);
  get('heatValues').textContent='At '+i+' cm · Step '+step+' → '+(step+1)+' · '+fmt(row[i])+' °C → '+fmt(next[i])+' °C';
  const boundary=ends()[i];
  const exchange=boundary?.mode==='air'?' + 0.1 × (20 − '+fmt(row[i])+')':'';
  const calculation=boundary?.mode==='fixed'?'The clamp holds this end at '+row[i]+' °C.':held()&&i===site()?
    'The heater holds this point at '+row[i]+' °C. Inspect a neighbor to see the diffusion calculation.':
    boundary?'Next ≈ '+fmt(row[i])+' + 2 × '+dt+' × ('+fmt(row[i===0?1:end-1])+' − '+fmt(row[i])+exchange+') = '+fmt(next[i])+' °C':
    'Next ≈ '+fmt(row[i])+' + '+dt+' × ('+fmt(row[i-1])+' − 2 × '+fmt(row[i])+' + '+fmt(row[i+1])+') = '+fmt(next[i])+' °C';
  if(calculation.includes('≈')) showMath(get('heatMath'),calculation);
  else get('heatMath').textContent=calculation;
}
function pause(){
  clearTimeout(timer);timer=null;
  get('heatRun').textContent='Run';
}
function reset(){
  pause();
  for(const i of [0,end]){
    if(site()===i && ends()[i].mode==='fixed') get('end'+i).value='sealed';
    get('set'+i).style.display=ends()[i].mode==='fixed'?'flex':'none';
    get('out'+i).value=num('temp'+i);
  }
  history=[initialRod(site(),num('heatTemp'),ends())];
  get('probeHeat').value=held()?site()+(site()<12?1:-1):site();
  draw();
}
function step(){
  history.push(advanceRod(history.at(-1),site(),held(),num('heatDt'),ends()));
  draw();
}
function run(){
  timer=setTimeout(run,380/num('heatRate'));
  step();
}
get('heatRun').onclick=()=>{
  if(timer){pause();draw();}
  else{get('heatRun').textContent='Pause';run();}
};
get('heatNext').onclick=()=>{pause();step();};
get('heatPrev').onclick=()=>{pause();if(history.length>1) history.pop();draw();};
get('heatReset').onclick=reset;
for(const id of ['heatDt','heatTemp','hotSite','heating']) get(id).oninput=reset;
for(const i of [0,end]){
  get('end'+i).oninput=()=>{
    if(site()===i && ends()[i].mode==='fixed') get('hotSite').value=i===0?1:end-1;
    reset();
  };
  get('temp'+i).oninput=reset;
}
get('heatRate').oninput=get('probeHeat').oninput=draw;
profile.onclick=e=>{
  const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(profile.getScreenCTM().inverse());
  get('probeHeat').value=Math.round((point.x-44)*end/(profile.viewBox.baseVal.width-62));
  draw();
};
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();draw();}});
reset();
new ResizeObserver(draw).observe(profile);
