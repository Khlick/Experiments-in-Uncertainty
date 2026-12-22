import {get,num,listen,results} from './study-ui.js';
import {chart,stats,fmt,val,el,dot,path} from './practice-ui.js';
import {shiftedPairs,modelGamma,field,mean,resample,trueSE,size} from './image-model.js';
import {line,label,teal,orange} from './plot.js';

let source,center,timer,last;
const origins=[];
function trace(id,start){
  const b=num('block');
  let ink='';
  if(last){
    for(const x of [start%size,start%size-size]){
      for(const y of [Math.floor(start/size),Math.floor(start/size)-size]){
        ink+='<rect x="'+x+'" y="'+y+'" width="'+b+'" height="'+b+'" fill="none" stroke="#ff922b" stroke-width=".48"/>';
      }
    }
  }
  get('trace'+id).innerHTML=ink;
}
const samples=[[],[]];
function paint(id,image,low=35){
  const ctx=get('im'+id).getContext('2d');
  ctx.clearRect(0,0,size,size);
  get('cap'+id).textContent=image?'Mean '+mean(image).toFixed(3):'Waiting for a draw';
  image?.forEach((v,i)=>{
    const t=Math.max(0,Math.min(1,(v-low)/30));
    ctx.fillStyle='hsl('+(225-65*t)+' 65% '+(10+78*t)+'%)';
    ctx.fillRect(i%size,Math.floor(i/size),1,1);
  });
}
function se(a){
  if(a.length<2) return '—';
  const m=mean(a);
  return Math.sqrt(a.reduce((s,v)=>s+(v-m)**2,0)/(a.length-1)).toFixed(3);
}
function render(){
  paint(0,source);
  trace(0,origins[0]);
  trace(2,0);
  paint(1,last?.[0]);
  paint(2,last?.[1]);
  get('count').textContent=samples[0].length.toLocaleString()+' draws';
  const exact=trueSE(num('width'));
  let span=3*exact,peak=1;
  for(const a of samples) for(const v of a) span=Math.max(span,1.04*Math.abs(v-center));
  const bins=samples.map(a=>{
    const counts=Array(41).fill(0);
    for(const v of a) peak=Math.max(peak,++counts[Math.round(20*(1+(v-center)/span))]);
    return counts;
  });
  bins.forEach((counts,k)=>{
    let ink=label(16,16,'Count · axis max '+peak,'start')+line(16,120,344,120);
    counts.forEach((n,i)=>{
      const h=94*n/peak;
      ink+='<rect x="'+(16+i*8)+'" y="'+(120-h)+'" width="7.5" height="'+h+'" fill="'+teal+'"/>';
    });
    ink+=line(180,22,180,120,orange,'4 3')+label(180,141,center.toFixed(2))+
      label(16,141,(center-span).toFixed(2),'start')+label(344,141,(center+span).toFixed(2),'end')+label(180,162,'Image mean');
    get(k?'blocks':'pixels').innerHTML=ink;
  });
  results('errors',[['Pixel SE',se(samples[0])],['Block SE',se(samples[1])],['Known SE',exact]]);
}
function add(n){
  for(let i=0;i<n;i++){
    origins.length=0;
    last=[resample(source,1),resample(source,num('block'),Math.random,origins)];
    last.forEach((a,k)=>samples[k].push(mean(a)));
  }
  render();
}
function pause(){
  clearInterval(timer);
  timer=null;
  get('play').textContent='Play';
}
function reset(){
  pause();
  samples.forEach(a=>a.length=0);
  last=null;
  render();
}
function fresh(){
  source=field(num('width'));
  center=mean(source);
  inspectOffset();
  reset();
}
get('play').onclick=()=>{
  if(timer) return pause();
  get('play').textContent='Pause';
  add(1);
  timer=setInterval(()=>add(1),220);
};
get('one').onclick=()=>{pause();add(1);};
get('batch').onclick=()=>{pause();add(1000);};
get('clear').onclick=reset;
get('fresh').onclick=fresh;
listen('width',fresh);
listen('block',reset);
document.addEventListener('visibilitychange',()=>{if(document.hidden) pause();});
fresh();

function inspectOffset(){
  const diag=el('direction').value==='diagonal',d=val('shift'),w=num('width');
  const perStep=diag?Math.SQRT2:1;
  const {pairs,gamma}=shiftedPairs(source,d,diag);
  paint('Original',source);
  paint('Shift',pairs.map(p=>p[1]));
  paint('Delta',pairs.map(([a,b])=>Math.abs(a-b)),0);
  el('shiftOut').value=d;
  const limit=Math.max(15,...source.map(v=>Math.abs(v-50)));
  const range=[50-limit,50+limit];
  const counts=new Map();
  for(const point of pairs)counts.set(point.join(','),(counts.get(point.join(','))||0)+1);
  chart('pixelPairs','Original intensity','Shifted intensity',range,range,(x,y)=>
    line(x(range[0]),y(range[0]),x(range[1]),y(range[1]),'currentColor','4 4')+
    [...counts].map(([key,count])=>{
      const [a,b]=key.split(',').map(Number);
      return dot(x(a),y(b),1+Math.sqrt(count)*.55);
    }).join(''));
  const estimates=Array.from({length:13},(_,h)=>shiftedPairs(source,h,diag).gamma);
  chart('variogram','Separation (pixels)','Semivariance (intensity²)',[0,12*perStep],[0,Math.max(30,...estimates)],(x,y,s)=>
    s(estimates.map((_,h)=>modelGamma(w,h,diag)),orange,perStep)+
    estimates.map((v,h)=>dot(x(h*perStep),y(v),h===d?7:3)).join(''));
  stats('offsetLabStats',[['Separation',fmt(d*perStep)+' px'],['Empirical',fmt(gamma)],['Expected',fmt(modelGamma(w,d,diag))],['Effective pixels',1024/w**2]]);
}
el('offsetLab').oninput=inspectOffset;
