import {readout} from './math.js';
import {confidence,acceleration,omitEach,effectDomain} from './effect-ci.js';
import {alphaControl,markNull} from './rejection.js';
import {stage,pairStage} from './box-motion.js';
import {get,slider,strip} from './experiment-plots.js';
import {label,line,dot,orange,teal,grid} from './plot.js';
import {paired} from './inference.js';
import {catalyst,tests,center,boxes,pairedModel} from './two-sample.js';

const related=!!get('matches'), unit=related?'s':'mol';
const fmt=v=>v.toFixed(2);
let model,stat,last,timer,hits,extent;
let playing=false, prepared=false, resume;
const stages=[];
const nulls=[],effects=[];

function experiment() {
  const a=catalyst(8,89.91,1.712);
  const b=catalyst(slider('sizeB',''),slider('meanB',' mol'),slider('varianceB',' mol²'),true);
  const x=v=>50+400*(v-78)/30;
  let ink=line(50,178,450,178);
  for(const t of grid(78,108,6)) ink+=label(x(t),198,t);
  for(const [i,row] of [a,b].entries()) {
    const y=55+i*76, color=i?orange:teal;
    ink+=label(15,y+4,i?'B':'A')+strip(row,x,y,color,9)
      +line(x(center(row,'Mean')),y-24,x(center(row,'Mean')),y+24,color,'4 3');
  }
  get('yields').innerHTML=ink+label(250,224,'Yield (mol)');
  const [student,welch]=tests(a,b);
  for(const [id,r] of [['student',student],['welch',welch]]) {
    readout(get(id),'SE '+fmt(r.se)+' mol · t = '+r.t.toFixed(3)+' · df '+fmt(r.df)+' · p = '+r.p.toFixed(4));
  }
  readout(get('gap'),'Mean B − A = '+fmt(center(b)-center(a))+' mol');
  stat=get('descriptor').value;
  return boxes(a,b,stat,get('boxMethod').value);
}

const alpha=alphaControl(get('boxSpeed').closest('label'),()=>get('nullPlot').refreshAlpha(),'boxAlpha');
const ci=confidence(get('boxes'),()=>{stop();run(0);});
function jackAcceleration() {
  if(related) return acceleration([omitEach(paired(0).differences,center)]);
  const [a,b]=model.originals;
  return acceleration([omitEach(a,row=>center(b,stat)-center(row,stat)),
    omitEach(b,row=>center(row,stat)-center(a,stat))]);
}
function plot(id,values,rows,isNull,animating=false,pending) {
  const limit=related?2:Math.max(4,Math.ceil(extent));
  const ends=isNull?null:ci.bounds(values,model.observed,jackAcceleration);
  const [lo,hi]=isNull?[-limit,limit]:effectDomain(values,model.observed,ends,pending);
  const x=v=>46+408*(v-lo)/(hi-lo);
  const indexOf=v=>Math.round(48*(v-lo)/(hi-lo));

  const scene=stages[isNull?0:1];
  const display=rows?scene.draw(rows,values.at(-1),null,last.indices)(1):scene.setup(prepared?1:0);
  let ink='<g class="motion">'+display+'</g>';
  if(!rows && !animating) ink+=label(240,65,'Choose One draw to begin');
  const bins=Array.from({length:49},()=>[0,0]);
  for(const v of values) {
    const bin=indexOf(v);
    bins[bin][isNull && extreme(v)?1:0]++;
  }
  const peak=Math.max(5,...bins.map(([a,b])=>a+b));
  ink+=label(40,143,peak,'end')+line(46,138,454,138,'var(--grid)');
  bins.forEach((counts,i)=>{
    let y=278;
    counts.forEach((count,j)=>{
      const h=count*140/peak;
      y-=h;
      if(count) ink+='<rect x="'+(42+i*8.5)+'" y="'+y+'" width="8" height="'+h+'" fill="'+(j?orange:teal)+'"/>';
    });
  });
  ink+=line(46,278,454,278);
  if(lo<=0 && hi>=0) ink+=line(x(0),130,x(0),278,'currentColor','2 4');
  for(const t of grid(lo,hi,4)) ink+=label(x(t),298,+t.toPrecision(4));
  if(!isNull) {
    if(ends) for(const t of ends) ink+=line(x(t),138,x(t),278,'currentColor','3 3');
    get('limits').textContent=ends?ci.title+' ['+ends.map(fmt).join(', ')+'] '+unit:ci.message(values.length);
  }

  const marks=isNull?[model.observed,-model.observed]:[model.observed];
  for(const t of marks) ink+=line(x(t),128,x(t),278,orange,'6 3');
  if(values.length && !animating) {
    const index=indexOf(values.at(-1));
    const [body,tail]=bins[index];
    ink+=dot(46+index*8.5,273-140*(body+tail)/peak,4,'currentColor');
  }
  const svg=get(id);
  svg.setAttribute('viewBox','0 -162 480 502');
  svg.innerHTML=ink+label(250,324,(related?'Mean change':stat+' B − A')+' ('+unit+')');
  if(isNull) markNull(svg,alpha,values,true,x,-limit,limit,141,278,false);
  if(animating) {
    const bin=indexOf(pending);
    return [46+bin*8.5,273-140*(bins[bin][0]+bins[bin][1])/peak];
  }
}

function extreme(v) {return Math.abs(v)>=Math.abs(model.observed)-1e-10;}
function run(count,pending) {
  for(let i=0;i<count;i++) {
    last=pending || model.step();
    nulls.push(last.nullValue);
    effects.push(last.effect);
    if(extreme(last.nullValue)) hits++;
    extent=Math.max(extent,Math.abs(last.nullValue));
  }
  plot('nullPlot',nulls,last?.nullRows,true);
  plot('effectPlot',effects,last?.effectRows,false);
  get('tail').textContent=nulls.length?hits+' / '+nulls.length+' as extreme · estimated p = '+(hits/nulls.length).toFixed(4):'No draws yet';
  get('observedGap').textContent='Observed '+fmt(model.observed)+' '+unit+' · '+effects.length.toLocaleString()+ (effects.length===1?' draw':' draws');
}

function animateDraw() {
  const next=model.step();
  extent=Math.max(extent,Math.abs(next.nullValue));
  function prepare(id,values,rows,value,isNull) {
    const target=plot(id,values,null,isNull,true,value);
    const svg=get(id);
    const layer=svg.querySelector('.motion');
    const render=stages[isNull?0:1].draw(rows,value,target,next.indices);
    return t=>{layer.innerHTML=render(t);};
  }
  const left=prepare('nullPlot',nulls,next.nullRows,next.nullValue,true);
  const right=prepare('effectPlot',effects,next.effectRows,next.effect,false);
  let elapsed=prepared?0:-950, previous=performance.now(), landed=false;
  resume=()=>{
    previous=performance.now();
    timer=requestAnimationFrame(tick);
  };
  function tick(now) {
    elapsed+=(now-previous)*Number(get('boxSpeed').value);
    previous=now;
    const t=elapsed<0?elapsed/950:elapsed/3400;
    if(t<1) {
      left(t);
      right(t);
    } else if(!landed) {
      landed=true;
      prepared=true;
      run(1,next);
      timer=null;
      if(!playing) {resume=null;return;}
    }
    if(t>=1.2) return animateDraw();
    timer=requestAnimationFrame(tick);
  }
  timer=requestAnimationFrame(tick);
}

function stop() {
  if(timer || resume) {
    cancelAnimationFrame(timer);
    run(0);
  }
  resume=null;
  playing=false;
  timer=null;
  get('playBoxes').textContent='Play';
}
function reset() {
  stop();
  model=related?pairedModel(paired(0).differences):experiment();
  stat=related?'Mean':get('descriptor').value;
  prepared=false;
  if(related) stages.splice(0,2,pairStage(paired(0),true),pairStage(paired(0),false));
  else stages.splice(0,2,stage(model,stat,true),stage(model,stat,false));
  nulls.length=effects.length=hits=0;
  last=null;
  extent=Math.abs(model.observed);
  run(0);
}
for(const button of document.querySelectorAll('[data-draws]')) button.onclick=()=>{
  stop();
  const count=+button.dataset.draws;
  if(count===1) return animateDraw();
  prepared=true;
  run(count);
};
get('playBoxes').onclick=()=>{
  if(playing) {
    cancelAnimationFrame(timer);
    timer=null;
    playing=false;
    get('playBoxes').textContent='Resume';
    return;
  }
  if(resume && !timer) {
    playing=true;
    get('playBoxes').textContent='Pause';
    return resume();
  }

  stop();
  playing=true;
  get('playBoxes').textContent='Pause';
  animateDraw();
};
get('clearBoxes').onclick=reset;
get('boxSpeed').oninput=()=>slider('boxSpeed','×');
if(!related) {
  get('catalysts').oninput=reset;
  get('descriptor').onchange=get('boxMethod').onchange=reset;
  get('originalYield').onclick=()=>{
    for(const control of get('catalysts').querySelectorAll('input')) control.value=control.defaultValue;
    reset();
  };
}
document.addEventListener('visibilitychange',()=>{if(document.hidden) stop();});
reset();
