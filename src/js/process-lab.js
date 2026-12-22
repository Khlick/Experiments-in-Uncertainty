import {get,num,results,axes,muted} from './spectral-ui.js';
import {orange,teal,line,label,dot,path} from './plot.js';
import {sensors,measure,expected,hours,size} from './process-model.js';

const [history,field]=document.querySelectorAll('#processLab svg');
let bank=sensors(), timer;
const temp=v=>v.toFixed(3)+' °C';
const marker=(x,y)=>dot(x,y,8,'currentColor')+dot(x,y,6,'var(--paper)')+dot(x,y,4,teal);

function draw(){
  const mode=get('processMode').value, hour=num('clockHour'), index=num('sensorIndex')-1;
  for(const id of ['clockHour','sensorIndex','clockSpeed']) get(id+'Out').value=num(id);
  const {trace,snapshot,timeMean,ensembleEstimate,target,timeTarget}=measure(bank,mode,index,hour);
  const top=Math.max(1.6,Math.ceil(2*Math.max(...trace.map(Math.abs),...snapshot.map(Math.abs)))/2);
  const {x,y,ink}=axes(hours,-top,top,'Error (°C)','Hour',5);
  const across=i=>60+435*i/(size-1);
  const faint=path(trace.map((v,t)=>[x(t),y(v)]),muted);
  history.innerHTML=ink+'<g opacity=".26">'+faint+'</g>'+
    line(x(0),y(expected(mode,0)),x(hours),y(expected(mode,hours)),'currentColor','5 5')+
    path(trace.slice(0,hour+1).map((v,t)=>[x(t),y(v)]),teal)+
    path([[x(0),y(timeMean)],[x(hour),y(timeMean)]],orange)+
    line(x(hour),44,x(hour),215,muted,'3 3')+marker(x(hour),y(trace[hour]));
  let dots=label(60,22,'Error (°C)','start')+label(278,262,'Sensor number');
  for(const v of [-top,-top/2,0,top/2,top]){
    dots+=line(60,y(v),495,y(v),'var(--grid)')+label(52,y(v)+5,v,'end');
  }
  for(const id of [1,12,24,36,48]) dots+=label(across(id-1),236,id);
  field.innerHTML=dots+line(60,y(target),495,y(target),'currentColor','5 5')+
    snapshot.map((v,i)=>dot(across(i),y(v),4,teal)).join('')+
    path([[60,y(ensembleEstimate)],[495,y(ensembleEstimate)]],orange)+
    marker(across(index),y(snapshot[index]));
  history.setAttribute('aria-label','Sensor '+(index+1)+' through hour '+hour+', average '+temp(timeMean));
  field.setAttribute('aria-label','All sensors at hour '+hour+', average '+temp(ensembleEstimate));
  results('processStats',[
    ['Selected reading',temp(trace[hour])],['Time average ('+(hour+1)+')',temp(timeMean)],
    ['Snapshot average (48)',temp(ensembleEstimate)],['Ensemble mean now',temp(target)]
  ]);
  get('processNote').textContent='The dashed line gives the model mean across sensors. '+
    (mode==='offset'?'This sensor keeps an offset of '+temp(timeTarget)+' however long you wait.':
    mode==='drift'?'The expected average through this hour is '+temp(timeTarget)+'. The model mean rises each hour.':
    'Both averages target zero. Only the time average gains readings as the clock advances.');
}

function pause(){
  clearInterval(timer);
  timer=null;
  get('runClock').textContent='Play';
}
function step(){
  const next=(num('clockHour')+1)%(hours+1);
  get('clockHour').value=next;
  if(next===hours) pause();
  draw();
}
function play(){
  pause();
  if(num('clockHour')===hours) step();
  get('runClock').textContent='Pause';
  timer=setInterval(step,1000/num('clockSpeed'));
}
get('runClock').onclick=()=>timer?pause():play();
get('advanceClock').onclick=()=>{pause();step();};
get('newSensors').onclick=()=>{bank=sensors();draw();};
get('resetClock').onclick=()=>{
  pause();
  for(const el of document.querySelectorAll('#processLab input')) el.value=el.defaultValue;
  get('processMode').value='noise';
  draw();
};
get('processLab').oninput=e=>{
  if(e.target.id==='clockHour') pause();
  if(e.target.id==='clockSpeed' && timer) play();
  draw();
};
for(const svg of [history,field]){
  const select=e=>{
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const fraction=Math.max(0,Math.min(1,(p.x-60)/435));
    if(svg===history){
      pause();
      get('clockHour').value=Math.round(hours*fraction);
    }else get('sensorIndex').value=1+Math.round((size-1)*fraction);
    draw();
  };
  svg.onpointerdown=e=>{svg.setPointerCapture(e.pointerId);select(e);};
  svg.onpointermove=e=>{if(svg.hasPointerCapture(e.pointerId)) select(e);};
}
document.addEventListener('visibilitychange',()=>{if(document.hidden) pause();});
draw();
