import {responsePairs,responseAt,windowModel,localSummary,dragCenter} from './conditional.js';
import {grid,label,line,path,dot,orange,teal} from './plot.js';

const get=id=>document.getElementById(id);
const scatter=get('windowScatter'),histogram=get('windowHistogram');
const x=v=>40+49*(v-1),y=v=>262-23*v;
const fmt=v=>v===null?'—':v.toFixed(2);
const patterns=['Line','Fan','Curve','Flat'];
const datasets=Object.fromEntries(patterns.map(k=>[k,responsePairs(k)]));

function render(){
  const kind=get('windowKind').value;
  const center=+get('windowCenter').value,width=+get('windowWidth').value;
  const model=windowModel(kind,center,width),point=responseAt(kind,center);
  const {lo,hi}=model,data=datasets[kind];
  const sample=localSummary(data,lo,hi);
  get('centerValue').value=fmt(center);
  get('widthValue').value=fmt(width);
  let ink=label(13,18,'Response Y','start')+label(235,306,'Input X')
    +'<rect x="'+x(lo)+'" y="32" width="'+(x(hi)-x(lo))+'" height="230" fill="'+teal+'" opacity=".13"/>';
  let bars=label(10,18,'Response Y','start')+label(121,306,'Count');
  for(const v of grid(0,10,5)){
    const tick=label(30,y(v)+5,v,'end');
    ink+=tick+line(40,y(v),432,y(v),'var(--grid)');
    bars+=tick+line(40,y(v),204,y(v),'var(--grid)');
  }
  for(const v of grid(1,9,8)) ink+=label(x(v),282,v);
  ink+=line(x(center),32,x(center),262,'currentColor','3 4');
  if(get('windowTruth').checked){
    ink+=path(grid(1,9,100).map(t=>[x(t),y(responseAt(kind,t).mean)]),'currentColor')
      +dot(x(center),y(point.mean),5,'currentColor');
  }
  for(const [a,b] of data) ink+=dot(x(a),y(b),3.7,a>=lo&&a<=hi?teal:'var(--grid)');
  const counts=Array(20).fill(0);
  for(const v of sample.values) counts[Math.floor(v*2)]++;
  const peak=2*Math.ceil(Math.max(4,...counts)/2);
  for(const k of [0,peak/2,peak]) bars+=label(40+164*k/peak,282,k);
  counts.forEach((n,i)=>{
    if(n) bars+='<rect x="40" y="'+(y((i+1)/2)+.5)+'" width="'+164*n/peak+'" height="10.5" fill="'+teal+'"><title>'+i/2+' to under '+(i+1)/2+' · '+n+'</title></rect>';
  });
  if(sample.count){
    const height=y(sample.mean);
    ink+=line(x(lo),height,x(hi),height,orange)+dot(x(center),height,4.5,orange);
    bars+=line(40,height,204,height,orange)+dot(40,height,4,orange);
  }else bars+=label(122,150,'No readings');
  scatter.innerHTML=ink;
  histogram.innerHTML=bars;
  get('windowRange').textContent=fmt(lo)+' ≤ X ≤ '+fmt(hi)+' · '+sample.count+' of 90 pairs';
  get('windowStats').innerHTML=[
    ['Selected readings',sample],['Model in window',model],['Model at x = '+fmt(center),point]
  ].map(([name,s])=>'<div>'+name+'<output>Mean '+fmt(s.mean)+'</output>Variance '+fmt(s.variance)+'</div>').join('');
  get('windowNote').textContent=sample.count<2?'Widen the window. Sample variance needs at least two readings.':
    'Model variance in this window = '+fmt(model.within)+' from noise + '+fmt(model.between)+' from variation in the mean response. Components rounded separately.';
}
for(const id of ['windowCenter','windowWidth','windowKind','windowTruth']) get(id).oninput=render;
get('windowReset').onclick=()=>{
  get('windowCenter').value=5;
  get('windowWidth').value=2;
  get('windowKind').value='Curve';
  get('windowTruth').checked=true;
  render();
};
dragCenter(scatter,get('windowCenter'),v=>1+(v-40)/49,render);
render();
