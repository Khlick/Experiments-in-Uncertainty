import {centers,errors} from './center-model.js';
import {line,label,path,dot,teal,orange,grid} from './plot.js';

const get=id=>document.getElementById(id);
const beam=get('beam');
const x=v=>40+(v-40)*8;
const fmt=v=>Number(v.toFixed(2));
const initial=[50,55,60,65,70];
let values=initial.slice(),prediction=60;
const included=i=>i!==2||!get('evenWaits').checked;
const sample=()=>values.filter((_,i)=>included(i));

function lossPlot(id,data,key,lo,hi){
  const loss=v=>errors(data,v)[key];
  const max=Math.max(loss(40),loss(120));
  const y=v=>161-127*loss(v)/max;
  const axis=v=>25+(v-40)*4;
  const unit=key==='absolute'?'min':'min²';
  let ink=label(25,19,'Total · '+unit,'start')+label(345,19,fmt(loss(prediction))+' '+unit,'end','cost');
  for(const v of [40,60,80,100,120]){
    ink+=line(axis(v),34,axis(v),161,'var(--grid)')+label(axis(v),182,v);
  }
  ink+=line(25,161,345,161,'var(--line)')+label(185,205,'Prediction (min)');
  if(lo<hi) ink+='<rect x="'+axis(lo)+'" width="'+(axis(hi)-axis(lo))+'" y="34" height="127" fill="'+teal+'" opacity=".14"/>';
  ink+=path(grid(40,120,320).map(v=>[axis(v),y(v)]),teal)
    +line(axis(prediction),34,axis(prediction),161,orange,'4 4')
    +dot(axis(prediction),y(prediction),5,orange);
  get(id).innerHTML=ink;
  get(id).setAttribute('aria-label',key+' error at '+fmt(prediction)+' minutes is '+fmt(loss(prediction))+' '+unit);
  get(id+'Best').textContent='Minimum at '+fmt(lo)+(lo===hi?'':'–'+fmt(hi))+' min';
}

function draw(){
  const data=sample(),{mean,median,lo,hi}=centers(data);
  const {left,right}=errors(data,prediction);
  get('prediction').value=prediction;
  get('guessOut').value=fmt(prediction)+' min';
  get('meanGuess').textContent='Mean · '+fmt(mean);
  get('medianGuess').textContent='Median · '+fmt(median);
  get('pull').textContent=fmt(left)+' min left  ·  '+fmt(right)+' min right  ·  '+(Math.abs(left-right)<1e-8?'Balanced':left>right?'Left pulls harder':'Right pulls harder');
  const menu=get('editIndex');
  menu.options[2].disabled=!included(2);
  if(!included(menu.selectedIndex)) menu.selectedIndex=0;
  get('editWait').value=values[menu.selectedIndex];
  get('editMinutes').value=get('editWait').value+' min';
  const pivot=x(prediction);
  for(const tick of get('ticks').querySelectorAll('text')){
    tick.style.visibility=Math.abs(+tick.getAttribute('x')-pivot)<28?'hidden':'';
  }
  get('support').innerHTML='<path d="M'+pivot+' 206 l-12 28 h24 Z" fill="'+orange+'"/>'+label(pivot,252,fmt(prediction));
  // Pack equal and nearby waits into separate rows without changing their x positions.
  const lanes=[];
  values.forEach((v,i)=>{
    const mass=get('mass'+i);
    mass.style.display=included(i)?'':'none';
    if(!included(i)) return;
    let row=0;
    while(lanes[row]?.some(w=>Math.abs(v-w)<5)) row++;
    (lanes[row]??=[]).push(v);
    const y=170-row*37;
    mass.setAttribute('transform','translate('+x(v)+' '+y+')');
    mass.setAttribute('aria-valuenow',v);
    mass.setAttribute('aria-valuetext',v+' minutes');
    mass.querySelector('text').textContent=v;
    mass.querySelector('line').setAttribute('y2',184-y);
  });
  const top=Math.min(108,140-(lanes.length-1)*37);
  beam.setAttribute('viewBox','0 '+top+' 720 '+(265-top));
  lossPlot('squared',data,'squared',mean,mean);
  lossPlot('absolute',data,'absolute',lo,hi);
}

function slider(el,move){
  function update(e){
    const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(beam.getScreenCTM().inverse());
    move(Math.min(120,Math.max(40,Math.round(40+(point.x-40)/8))));
  }
  el.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0) return;
    el.setPointerCapture(e.pointerId);
    if(el.id==='ruler') update(e);
  };
  el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId)) update(e);};
}

get('ticks').innerHTML=grid(40,120,16).map((v,i)=>line(x(v),185,x(v),i%2?190:194,'var(--paper)')+
  (i%2?'':label(x(v),224,v))).join('');
values.forEach((v,i)=>{
  const mass=get('mass'+i);
  mass.innerHTML=line(0,0,0,14,'var(--line)')+'<circle r="18"/>'+label(0,6,v);
  const move=v=>{get('editIndex').selectedIndex=i;values[i]=v;draw();};
  slider(mass,move);
  mass.onkeydown=e=>{
    const v=values[i];
    const next={ArrowLeft:v-1,ArrowDown:v-1,ArrowRight:v+1,ArrowUp:v+1,Home:40,End:120}[e.key];
    if(next!==undefined){e.preventDefault();move(Math.min(120,Math.max(40,next)));}
  };
});
function guess(v){prediction=v;draw();}
slider(get('ruler'),guess);
get('prediction').oninput=e=>guess(+e.target.value);
get('meanGuess').onclick=()=>guess(centers(sample()).mean);
get('medianGuess').onclick=()=>guess(centers(sample()).median);
get('editIndex').onchange=draw;
get('editWait').oninput=e=>{values[get('editIndex').selectedIndex]=+e.target.value;draw();};
get('evenWaits').onchange=draw;
get('longWait').onclick=()=>{get('editIndex').selectedIndex=4;values[4]=110;draw();};
get('balanceReset').onclick=()=>{
  values=initial.slice();
  get('editIndex').selectedIndex=0;
  get('evenWaits').checked=false;
  guess(60);
};
draw();
