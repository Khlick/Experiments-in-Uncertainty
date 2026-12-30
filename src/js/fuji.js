import {get,num,fmt,listen,results,trace,axes,strip,muted,violet} from './spectral-ui.js';
import {threshold,signal,days,sequence,background,centered,resample,amplitudes,summarize} from './spectrum-model.js';
import {alphaControl} from './rejection.js';
import {orange,teal,line,path,dot,label} from './plot.js';

const searched=64;
const spectrum=a=>amplitudes(a).slice(1,searched+1);
alphaControl(get('scopeLabel'),refresh,'fujiAlpha',1);
let seed=2,random,source,observed,latest,rows,tests,timer;
function paint(){
  const selected=num('focus')-1;
  get('focusOut').value=fmt((selected+1)/days)+' cycles/day';
  const top=Math.max(.8,...observed,...tests.map(t=>t.cutoff||0),...(latest?rows.at(-1):[]))*1.08;
  const {x,y,ink}=axes(8,0,top,'One-sided amplitude (°C)','Frequency (cycles/day)',8);
  const px=k=>x((k+1)/days);
  let graph=ink;
  if(tests[0].cutoff!==null){
    const ridge=tests.map((t,k)=>[px(k),y(t.cutoff)]);
    graph+='<polygon points="'+[[px(0),215],...ridge,[495,215]].join(' ')+'" fill="'+violet+'" opacity=".19"/>'+path(ridge,violet);
  }
  if(latest&&get('showNull').checked) graph+=path(rows.at(-1).map((v,k)=>[px(k),y(v)]),muted).replace('<polyline','<polyline stroke-dasharray="3 4"');
  graph+=line(px(selected),44,px(selected),215,'currentColor','3 4');
  observed.forEach((v,k)=>{
    const color=tests[k].pass?orange:teal;
    graph+=line(px(k),215,px(k),y(v),color)+dot(px(k),y(v),k===selected?5:tests[k].pass?3.5:1.9,color);
    if(get('model').value==='mixed' && [7,23,39].includes(k)){
      graph+=label(px(k),36,fmt(24*days/(k+1))+' h');
    }
  });
  get('mountain').innerHTML=graph;
  const {cutoff,p,pass}=tests[selected],level=num('fujiAlpha')/100;
  results('fujiStats',[['Surrogates',rows.length],['Period',fmt(24*days/(selected+1))+' h'],['Measured',fmt(observed[selected])+' °C'],['Cutoff',cutoff===null?'—':fmt(cutoff)+' °C'],['Tail p',rows.length?fmt(p):'—']]);
  const compare=get('scopeCompare');
  compare.hidden=!rows.length;
  if(rows.length){
    const local=rows.map(row=>row[selected]);
    const maxima=rows.map(row=>Math.max(...row));
    const describe=(title,values)=>{
      const hits=values.filter(v=>v>=observed[selected]).length;
      const limit=threshold(values,level);
      return '<div><strong>'+title+'</strong><br>'+hits+' of '+values.length+
        ' at or above the observed amplitude<br>p ≈ '+fmt((hits+1)/(values.length+1))+
        (limit===null?'':' · Cutoff '+fmt(limit)+' °C')+'</div>';
    };
    compare.innerHTML=describe('At '+fmt((selected+1)/days)+' cycles/day',local)+describe('Maximum over 64 bins',maxima);
  }
  const peaks=tests.flatMap((t,i)=>t.pass?[(i+1)/days]:[]);
  get('fujiNote').textContent=cutoff===null?'Build at least '+(Math.ceil(1/level)-1)+' surrogates for this tail. Use 999 or more for a finer estimate.':
    (pass?'Selected bin exceeds':'Selected bin does not exceed')+' the '+(get('scope').value==='global'?'whole-search':'per-bin')+' cutoff at α = '+level+'. '+(peaks.length?'Above the ridge (cycles/day) · '+peaks.join(', '):'No bins above the ridge.');
}
function refresh(){
  tests=summarize(rows,observed,num('fujiAlpha')/100,get('scope').value==='global');
  paint();
}
function update(){
  const L=num('block');
  const count=Math.min(64,L*4);
  const hours=count*24/64;
  trace('original',[[source,teal]],'Source for resampling (°C)',192,false,x=>{
    if(!latest) return '';
    const a=latest.starts[0];
    return strip(x(a*24/64),x(Math.min(512,a+L)*24/64),orange,.28)+
      (a+L>512?strip(x(0),x((a+L-512)*24/64),orange,.28):'');
  });
  trace('copy',[[latest?latest.values.slice(0,count):[],orange]],'Start of newest surrogate (°C)',hours,false,x=>{
    if(!latest) return '';
    let ink='';
    for(let i=0;i<count;i+=L) ink+=strip(x(i*24/64),x((i+L)*24/64),i===0?orange:muted,i% (2*L)===0 ? .22:.04);
    return ink;
  });
  get('blockNote').textContent='Each surrogate joins '+512/L+' blocks of '+L+' sample'+(L===1?'':'s')+' ('+fmt(L*24/64)+' h each). '+(latest?'The first starts at index '+latest.starts[0]+' in the source.':'Choose One draw to follow the first block.');
  refresh();
}
function draw(n){
  for(let i=0;i<n;i++){
    latest=resample(source,num('block'),random);
    rows.push(spectrum(latest.values));
  }
  update();
}
function pause(){
  clearTimeout(timer);timer=null;get('play').textContent='Play';
  get('fujiStats').setAttribute('aria-live','polite');
}
function reset(n=0){
  pause();
  random=sequence(seed);
  const raw=background(num('sigma'),num('rho'),random);
  const model=get('model').value==='null'?raw:signal().map((s,i)=>s+raw[i]);
  source=centered(get('source').value==='noise'?raw:model);
  trace('measured',[[model,teal]],'Observed deviation (°C)',192);
  observed=spectrum(model).map(v=>v<1e-12?0:v);
  rows=[];latest=null;
  draw(n);
}
function tick(){
  draw(1);
  timer=setTimeout(tick,700/num('speed'));
}
get('play').onclick=()=>{
  if(timer){pause();paint();return;}
  get('fujiStats').setAttribute('aria-live','off');
  get('play').textContent='Pause';
  tick();
};
get('speed').oninput=()=>get('speedOut').value=num('speed')+'×';
function setNoise(sd){
  get('sigma').value=sd;
  get('sigmaOut').value=sd;
  reset(999);
}
get('clean').onclick=()=>setNoise(0);
get('noisy').onclick=()=>setNoise(.45);
get('one').onclick=()=>{pause();draw(1);};
get('many').onclick=()=>{pause();draw(999);};
get('reset').onclick=()=>reset();
get('fresh').onclick=()=>{seed=Math.floor(Math.random()*2**32);reset(999);};
get('mountain').onclick=e=>{
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(e.currentTarget.getScreenCTM().inverse());
  if(p.x<55||p.x>501) return;
  get('focus').value=Math.round((p.x-60)*searched/435);
  paint();
};
listen('focus showNull',paint);
listen('scope',refresh);
listen('sigma block model source rho',()=>reset(999));
document.addEventListener('visibilitychange',pause);
reset(999);
