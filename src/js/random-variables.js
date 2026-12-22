import {showMath} from './math.js';
import {intervalArea,horizontalDensity,layout,trial,project,cellIndex,width,height,summarize} from './hex-model.js';
import {get,num,results} from './study-ui.js';
import {label,line,dot,path,orange,teal} from './plot.js';

const colors=[teal,orange,'#8971ce','#3885bc','#bd5f8b','#969329','#369872'];
const pct=v=>(100*v).toFixed(2)+'%';
// Store hits per cell for each grid size so regrouping needs no new draws.
const records=new Map();
const binCount=30;
let density=false;
for(let n=1;n<=7;n++){
  const shape=layout(n);
  records.set(shape.columns,{shape,hits:Array(shape.cells.length).fill(0),bins:Array(binCount).fill(0),hundredths:Array(100).fill(0)});
}
let grid,hex,timer,total=0;
const trail=[];

function regroup(){
  const n=num('rvGroups');
  const slider=get('rvImbalance');
  slider.disabled=n===1;
  if(slider.disabled) slider.value=0;
  const tilt=Number(slider.value);
  get('rvTilt').value=tilt===0?'Equal':Math.abs(tilt)+(tilt>0?' right':' left');
  slider.setAttribute('aria-valuetext',get('rvTilt').value);
  grid=layout(n,tilt);
  const {cells,radius,sizes}=grid;
  hex=Array.from({length:6},(_,i)=>[radius*Math.cos(i*Math.PI/3),radius*Math.sin(i*Math.PI/3)]).join(' ');
  get('rvGroupOut').value=n;
  get('rvArea').innerHTML=sizes.map((size,k)=>
    '<span><b style="color:'+colors[k]+'">X = '+k+'</b> '+size+' cells · '+pct(size/cells.length)+'</span>'
  ).join('');
  get('rvKeys').innerHTML=sizes.map((size,k)=>{
    const band=cells.filter(c=>c.group===k);
    return label(20+band.reduce((sum,c)=>sum+c.x,0)/size,14,k);
  }).join('');
  get('rvCells').innerHTML=cells.map(c=>
    '<polygon transform="translate('+c.x+' '+c.y+')" points="'+hex+'"/>'
  ).join('');
  get('rvGrid').innerHTML=cells.map(c=>
    '<polygon transform="translate('+c.x+' '+c.y+')" points="'+hex+'" fill="color-mix(in srgb, '+colors[c.group]+' 40%, var(--paper))" stroke="var(--paper)" stroke-width=".85"/>'
  ).join('');
  draw();
}

function drawDensity(last){
  const {bins,hundredths}=records.get(grid.columns);
  const lo=num('rvLow'),hi=num('rvHigh');
  get('rvBounds').value=lo.toFixed(2)+' ≤ U < '+hi.toFixed(2);
  const track=get('rvTrack');
  track.style.setProperty('--lo',lo*100+'%');
  track.style.setProperty('--hi',hi*100+'%');
  get('rvStrip').innerHTML='<rect clip-path="url(#rvCells)" x="'+lo*width+'" width="'+(hi-lo)*width+'" height="'+height+'" fill="'+orange+'" opacity=".53"/>'+
    [lo,hi].map(u=>line(width*u,0,width*u,height,orange,'4 2')).join('');
  const curve=horizontalDensity(grid);
  const heights=bins.map(count=>count*binCount/(total||1));
  const top=Math.ceil(Math.max(...heights,curve[2][1])*2)/2;
  const x=u=>60+330*u,y=h=>211-164*h/top;
  const bar=330/binCount;
  let ink=label(12,19,'Density','start')+label(388,19,total.toLocaleString('en-US')+(total===1?' drop':' drops'),'end');
  for(const h of [0,top/2,top]){
    ink+=line(60,y(h),390,y(h),'var(--grid)')+label(54,y(h)+5,h,'end');
  }
  heights.forEach((h,i)=>{
    ink+='<rect x="'+x(i/binCount)+'" y="'+y(h)+'" width="' +bar+'" height="'+(211-y(h))+'" fill="'+teal+'" opacity=".65"><title>'+bins[i]+' drops</title></rect>';
  });
  const linePoints=curve.map(([u,h])=>[x(u),y(h)]);
  ink+='<defs><clipPath id="rvSelected"><rect x="'+x(lo)+'" y="47" width="'+(x(hi)-x(lo))+'" height="164"/></clipPath></defs>'+
    '<polygon points="'+linePoints.join(' ')+'" clip-path="url(#rvSelected)" fill="'+orange+'" opacity=".48"/>'+
    [lo,hi].map(u=>line(x(u),47,x(u),211,orange,'4 2')).join('')+path(linePoints,orange);
  for(const u of [0,.2,.4,.6,.8,1]) ink+=label(x(u),230,u);
  if(last) ink+=dot(x(last.x/width),211,4,'currentColor');
  get('rvBars').innerHTML=ink+label(225,251,'Horizontal position U');
  get('rvScore').textContent='Orange curve · model density. Teal bars · observed density. The dot marks the latest position.';
  const inside=hundredths.slice(Math.round(lo*100),Math.round(hi*100)).reduce((sum,v)=>sum+v,0);
  results('rvStats',[['Model probability',pct(intervalArea(curve,lo,hi))],['Drops inside',inside+' of '+total],['Observed fraction',total?pct(inside/total):'—']]);
}

function draw(){
  const n=grid.groups,prob=get('rvMode').value==='frequency';
  const {counts,mass,mean,variance}=summarize(records.get(grid.columns).hits,grid);
  const points=trail.map(sample=>project(grid,sample));
  const last=points.at(-1);
  const current=last ? last.cell.group : -1;
  get('rvMarks').innerHTML=points.slice(0,-1).map(p=>dot(p.x,p.y,1.55,'currentColor')).join('');
  get('rvPoint').innerHTML=last?
    '<polygon transform="translate('+last.cell.x+' '+last.cell.y+')" points="'+hex+'" fill="'+(density?'none':colors[current])+'" stroke="currentColor" stroke-width="1.5"/>'+
    line(last.x,last.y,last.x,height,'currentColor','3 3')+dot(last.x,last.y,5,'var(--paper)')+dot(last.x,last.y,3,'currentColor'):'';
  get('rvLocation').textContent=last?'('+(last.x/width).toFixed(3)+', '+(1-last.y/height).toFixed(3)+')':'Drop a point';
  showMath(get('rvPosition'),last?'U ≈ '+(last.x/width).toFixed(4):'U = —');
  showMath(get('rvValue'),'X = '+(last?current:'—'));
  get('rvReading').textContent='Coordinates run from 0 to 1, measured from the lower left. The outlined point is the latest drop.';
  if(density) return drawDensity(last);
  get('rvStrip').replaceChildren();
  const unit=prob?1:total;
  const values=counts.map(k=>prob?k/(total||1):k);
  const peak=prob?1:Math.max(2,...counts,Math.ceil(total*Math.max(...mass)));
  const y=v=>211-164*v/peak;
  let ink=label(12,19,prob?'Relative frequency':'Number of drops','start')+label(388,19,total.toLocaleString('en-US')+(total===1?' drop':' drops'),'end');
  for(const v of [0,prob ? .5 : Math.round(peak/2),peak]){
    ink+=line(60,y(v),390,y(v),'var(--grid)')+label(54,y(v)+5,prob?100*v+'%':v,'end');
  }
  const step=330/n,w=Math.min(86,.72*step);
  values.forEach((v,k)=>{
    const x=60+(k+.5)*step;
    const info='X = '+k+' · '+counts[k]+' drops · P = '+pct(mass[k]);
    ink+='<g><title>'+info+'</title><rect x="'+(x-w/2)+'" y="'+y(v)+'" width="'+w+'" height="'+(211-y(v))+'" fill="'+colors[k]+'" opacity=".8"/>';
    ink+='<g stroke-width="2.5">'+line(x-w/2,y(unit*mass[k]),x+w/2,y(unit*mass[k]))+'</g>';
    ink+=label(x,230,k)+'</g>';
    if(current===k) ink+=dot(x,y(v),4,'currentColor');
  });
  get('rvBars').innerHTML=ink+label(225,251,'Group number X');
  get('rvScore').textContent=current<0?'Horizontal marks show the model prediction.':
    'X = '+current+' · '+counts[current]+(counts[current]===1?' hit · ':' hits · ')+pct(counts[current]/total)+' observed · '+pct(mass[current])+' of the area';
  results('rvStats',[['Model mean',mean.toFixed(3)],['Average group number',total?(counts.reduce((s,c,i)=>s+c*i,0)/total).toFixed(3):'—'],['Model variance',variance.toFixed(3)]]);
}
function drop(count){
  for(let i=0;i<count;i++){
    const sample=trial();
    for(const {shape,hits,bins,hundredths} of records.values()){
      hits[cellIndex(shape,sample)]++;
      const u=project(shape,sample).x/width;
      bins[Math.floor(u*binCount)]++;
      hundredths[Math.floor(u*100)]++;
    }
    total++;
    trail.push(sample);
    if(trail.length>80) trail.shift();
  }
  draw();
}
function stop(){
  clearTimeout(timer);
  timer=null;
  get('rvPlay').textContent='Play';
}
function play(){
  drop(1);
  timer=setTimeout(play,600/num('rvSpeed'));
  get('rvPlay').textContent='Pause';
}
get('rvPlay').onclick=()=>timer?stop():play();
get('rvOne').onclick=()=>{stop();drop(1);};
get('rvMany').onclick=()=>{stop();drop(1000);};
get('rvSpeed').oninput=()=>get('rvRate').value=num('rvSpeed')+'×';
get('rvGroups').oninput=get('rvImbalance').oninput=regroup;
get('rvMode').onchange=draw;
function adjustInterval(id){
  const low=id==='rvLow';
  const bound=num(low?'rvHigh':'rvLow');
  const value=low?Math.min(num(id),bound-.01):Math.max(num(id),bound+.01);
  get(id).value=value.toFixed(2);
  draw();
}
for(const id of ['rvLow','rvHigh']) get(id).oninput=()=>adjustInterval(id);
const track=get('rvTrack');
track.onpointerdown=e=>{
  if(e.target!==track||!e.isPrimary||e.button!==0) return;
  const box=track.getBoundingClientRect();
  const start=(e.clientX-box.left-9)/(box.width-18);
  const lo=num('rvLow'),hi=num('rvHigh');
  const slide=start>lo&&start<hi;
  const id=start<(lo+hi)/2?'rvLow':'rvHigh';
  track.setPointerCapture(e.pointerId);
  track.onpointermove=move=>{
    const u=(move.clientX-box.left-9)/(box.width-18);
    if(slide){
      const shift=Math.max(-lo,Math.min(1-hi,u-start));
      get('rvLow').value=(lo+shift).toFixed(2);
      get('rvHigh').value=(hi+shift).toFixed(2);
      draw();
    }else{
      get(id).value=u;
      adjustInterval(id);
    }
  };
  track.onlostpointercapture=()=>{track.onpointermove=null;};
  track.onpointermove(e);
};
function showDensity(enabled){
  density=enabled;
  get('rvWindow').hidden=!enabled;
  get('rvPMF').setAttribute('aria-pressed',!density);
  get('rvPDF').setAttribute('aria-pressed',density);
  get('rvScale').style.display=density?'none':'';
  get('rvTitle').textContent=density?'How are positions distributed?':'Which number did we record?';
  get('rvBars').setAttribute('aria-label',density?'Density histogram of horizontal positions with exact model curve':'Observed group frequencies and model predictions');
  draw();
}
get('rvPMF').onclick=()=>showDensity(false);
get('rvPDF').onclick=()=>showDensity(true);
get('rvReset').onclick=()=>{
  stop();
  total=0;trail.length=0;
  for(const {hits,bins,hundredths} of records.values()){hits.fill(0);bins.fill(0);hundredths.fill(0);}
  draw();
};
document.addEventListener('visibilitychange',()=>{if(document.hidden) stop();});
regroup();
