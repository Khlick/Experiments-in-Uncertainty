import {correctedPath,difference,length,position} from './orbit-model.js';

export const budget=9.5;
const tick=.5;
const cost=(u,v)=>Math.abs(u)+Math.abs(v);
export function* plans(){
  for(let u=-budget;u<=budget;u+=tick){
    const limit=budget-Math.abs(u);
    for(let v=-limit;v<=limit;v+=tick)yield [u,v];
  }
}

export function arrivalExperiment(data,end){
  // Before the first error the edited and reference states coincide.
  const day=86400/data.step, last=240*day;
  const segment={step:data.step,clipper:data.clipper.slice(end-last,end+1)};
  const target=position(segment.clipper[last]);
  return (u,v,history=false)=>{
    if(!(cost(u,v)<=budget))throw RangeError('Delta-v budget exceeded');
    const burns=new Map([
      [0,{amount:4,axis:'forward'}],[day,{amount:2,axis:'side'}],
      [60*day,{amount:u,axis:'forward'}],[120*day,{amount:v,axis:'side'}]
    ]);
    const flight=correctedPath(segment,last,burns);
    if(history)return flight.map((r,i)=>length(difference(r,segment.clipper[i])));
    return length(difference(flight[last],target));
  };
}

export function setupChallenge(data,end){
  const el=id=>document.getElementById(id);
  const map=el('targetMap'), a=el('burnU'), b=el('burnV');
  const evaluate=arrivalExperiment(data,end);
  const baseline=evaluate(0,0,true);
  function showHistory(u,v){
    const samples=evaluate(u,v,true);
    const scale=Math.ceil(Math.max(...baseline,...samples)/10000)*10000;
    const curve=values=>values.map((gap,i)=>i%4?'':(70+400*i/(values.length-1))+','+(98-72*gap/scale)).join(' ');
    el('missHistory').querySelector('svg').innerHTML=`
      <g fill="currentColor" text-anchor="middle" font-size="12">
      <text x="62" y="29" text-anchor="end">${km(scale)}</text>
      <text x="62" y="101" text-anchor="end">0</text>
      <text x="70" y="118">−240 d</text><text x="170" y="118">−180 d</text>
      <text x="270" y="118">−120 d</text><text x="470" y="118">Arrival</text>
      <text x="170" y="15">Along</text><text x="270" y="15">Sideways</text></g>
      <g fill="none" stroke-width="2">
      <path d="M70 26V98H470M170 22V98M270 22V98" stroke="currentColor" opacity=".25" stroke-width="1"/>
      <polyline points="${curve(samples)}" stroke="var(--teal)"/>
      <polyline points="${curve(baseline)}" stroke="var(--orange)" stroke-dasharray="5 5"/>
      </g>`;
  }
  const cache=new Map(), attempts=new Set();
  const signed=n=>(n>0?'+':'')+n+' m/s';
  const km=x=>Math.round(x).toLocaleString('en-US')+' km';
  const x=u=>185+14*u, y=v=>158-14*v;
  let best, reveal=false, generation=0;
  function trial(u,v){
    const key=u+','+v;
    if(!cache.has(key))cache.set(key,{u,v,error:evaluate(u,v)});
    return cache.get(key);
  }
  function render(plan){
    const marks=reveal?cache.values():attempts;
    let dots='';
    for(const p of marks){
      const opacity=reveal?Math.max(.12,1-p.error/145000):.6;
      dots+='<circle cx="'+x(p.u)+'" cy="'+y(p.v)+'" r="3" fill="var(--teal)" opacity="'+opacity+'"/>';
    }
    map.innerHTML='<path d="M52 158L185 25L318 158L185 291Z" fill="var(--teal)" fill-opacity=".07" stroke="var(--teal)"/>'+
      '<path d="M52 158H318M185 25V291" stroke="currentColor" stroke-opacity=".4"/>'+
      '<g fill="currentColor" text-anchor="middle" font-size="13"><text x="185" y="15">+9.5</text><text x="185" y="308">−9.5</text>'+
      '<text x="30" y="163">−9.5</text><text x="334" y="163">+9.5</text><text x="185" y="333">Along flight (m/s)</text>'+
      '<text transform="translate(13 80) rotate(-90)">Sideways (m/s)</text></g>'+dots+
      '<circle cx="'+x(plan.u)+'" cy="'+y(plan.v)+'" r="6" stroke="var(--orange)" stroke-width="3" fill="none"/>';
    el('mapKey').textContent=reveal?'The ring marks your plan. Stronger teal means less arrival error.':'The ring marks your plan. Dots show the plans you tried.';
  }
  function select(u,v){
    const p=trial(u,v);
    attempts.add(p);
    if(!best||p.error<best.error)best=p;
    a.value=u;b.value=v;
    el('uVal').value=signed(u);el('vVal').value=signed(v);
    el('fuel').value=cost(u,v);
    el('allowance').textContent=cost(u,v)+' of 9.5 m/s used · '+(budget-cost(u,v))+' left';
    el('targetGap').textContent=km(p.error)+' from target · '+(p.error<=5000?'Target reached':'Outside tolerance');
    el('targetBest').textContent='Your best · '+km(best.error)+' at '+signed(best.u)+' along and '+signed(best.v)+' sideways';
    render(p);
    showHistory(u,v);
  }
  function slide(changed,other){
    const limit=budget-Math.abs(+other.value);
    changed.value=Math.max(-limit,Math.min(limit,+changed.value));
    select(+a.value,+b.value);
  }
  a.oninput=()=>slide(a,b);
  b.oninput=()=>slide(b,a);
  map.onclick=e=>{
    const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(map.getScreenCTM().inverse());
    const u=Math.round((point.x-185)/7)*tick,v=Math.round((158-point.y)/7)*tick;
    if(cost(u,v)<=budget)select(u,v);
  };
  el('restorePlan').onclick=()=>select(best.u,best.v);
  el('resetTarget').onclick=()=>{
    generation++;reveal=false;best=null;attempts.clear();
    el('checkGrid').disabled=false;el('gridAnswer').textContent='';
    select(0,0);
  };
  el('checkGrid').onclick=async()=>{
    const run=++generation;
    el('checkGrid').disabled=true;
    let optimum,count=0;
    for(const [u,v] of plans()){
      const p=trial(u,v);
      if(!optimum||p.error<optimum.error)optimum=p;
      if(++count%20===0){
        el('gridAnswer').textContent=count+' plans checked…';
        await new Promise(requestAnimationFrame);
        if(run!==generation)return;
      }
    }
    reveal=true;
    render(trial(+a.value,+b.value));
    el('gridAnswer').textContent='Best of '+count+' plans · '+km(optimum.error)+' at '+signed(optimum.u)+' along and '+signed(optimum.v)+' sideways.';
  };
  select(0,0);
}
