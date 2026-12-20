import {models,theory,replicate} from './coverage-model.js';
import {grid,path,line,label,dot,teal,orange} from './plot.js';

const lab = document.querySelector('#coverage');
const el = id => lab.querySelector('#'+id);
const chart = lab.querySelector('svg');
const red = '#ff303f';
const fmt = v => v.toFixed(2);
let config,total,hits,history,timer,levels;

function render(animate=false) {
  const {model,stat,level,target,se,margin} = config;
  const last = history.at(-1);
  const lo = Math.min(0,target-margin,...history.map(d=>d.low),last?.sample[0] ?? 0);
  const hi = Math.max(100,target+margin,...history.map(d=>d.high),last?.sample.at(-1) ?? 100);
  const x = t => 48+416*(t-lo)/(hi-lo);
  const center = x(target);
  const band = x(target+margin)-center;
  const population = model===models.uniform ? [[lo,0],[20,0],[20,1/60],[80,1/60],[80,0],[hi,0]]
    : grid(lo,hi,300).map(t=>[t,model.pdf(t)]);
  const peak = Math.max(...population.map(p=>p[1]));
  let ink = label(7,18,'Population','start')+label(469,18,stat+' = '+fmt(target),'end')
    +path(population.map(([v,h])=>[x(v),91-61*h/peak]),teal)
    +line(48,91,464,91,'var(--grid)');
  if (last) ink += '<g opacity=".55">'+last.sample.map(v=>line(x(v),91,x(v),103,teal)).join('')+'</g>';
  ink += label(7,127,'Sampling distribution','start')+label(469,127,level+'% region','end')
    +`<rect x="${center-band}" y="135" width="${2*band}" height="306" fill="${orange}" opacity=".14"/>`
    +path(grid(Math.max(-5,(lo-target)/se),Math.min(5,(hi-target)/se),200).map(z=>[x(target+z*se),204-66*Math.exp(-z*z/2)]),orange)
    +line(48,204,464,204)+line(center,26,center,105,'currentColor','4 3')
    +line(center,135,center,441,'currentColor','4 3');
  if (last) ink += dot(x(last.value),204,4.5,last.hit ? teal : red);
  else ink += label(256,325,'Draw a sample or press Play');
  ink += '<g class="stream">';
  history.forEach(({value,low,high,hit},i)=>{
    const y = 430-17*(history.length-i-1), color = hit ? teal : red;
    ink += label(42,y+5,total-history.length+i+1,'end')
      +`<line x1="${x(low)}" x2="${x(high)}" y1="${y}" y2="${y}" stroke="${color}" stroke-width="2.5"/>`
      +dot(x(value),y,4,color);
    if (!hit) ink += label(472,y+5,'×');
  });
  ink += '</g>'+line(48,442,464,442);
  for (const t of grid(0,100,5)) ink += label(x(t),462,t);
  chart.innerHTML = ink+label(256,485,'Value','middle','axis');
  if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    chart.querySelector('.stream').animate([{transform:'translateY(15px)'},{transform:'none'}],
      {duration:Math.min(240,800/+el('rate').value),easing:'ease-out'});
  }
  el('rateValue').value = el('rate').value+'/s';
  el('observedCoverage').textContent = total ? (100*hits/total).toFixed(1)+'%' : '—';
  el('score').textContent = hits+' of '+total+' captured · '+(total-hits)+' missed';
  el('latestCI').textContent = last ? stat+' '+fmt(last.value)+' · '+level+'% CI ['+fmt(last.low)+', '+fmt(last.high)+'] · '+(last.hit?'Captured':'Missed') : 'No samples yet';
}

function step() {
  const result = replicate(config);
  total++;
  for(const level of levels){
    if(Math.abs(result.value-level.target)<=level.margin) level.hits++;
  }
  hits=config.hits;
  history.push(result);
  if (history.length>13) history.shift();
  render(true);
}
function pause() {
  clearInterval(timer);
  timer = null;
  el('streamPlay').textContent = 'Play';
}
function play() {
  pause();
  el('streamPlay').textContent = 'Pause';
  timer = setInterval(step,1000/+el('rate').value);
}
function reset() {
  pause();
  history = [];
  total = hits = 0;
  const n = +el('streamN').value;
  el('streamSize').value = n;
  levels=Array.from(el('confidence').options,option=>({
    ...theory(models[el('streamDist').value],el('streamStat').value,n,+option.value),hits:0
  }));
  changeLevel();
}
function changeLevel(){
  config=levels[el('confidence').selectedIndex];
  hits=config.hits;
  for(const row of history){
    row.low=row.value-config.margin;
    row.high=row.value+config.margin;
    row.hit=row.low<=config.target && config.target<=row.high;
  }
  render();
}
el('streamPlay').onclick = () => { if (timer) pause(); else { step(); play(); } };
el('streamOne').onclick = () => { pause(); step(); };
el('streamReset').onclick = reset;
el('rate').oninput = () => {
  el('rateValue').value = el('rate').value+'/s';
  if (timer) play();
};
for (const id of ['streamN','streamDist','streamStat']) el(id).oninput = reset;
el('confidence').oninput=changeLevel;
document.addEventListener('visibilitychange',()=>{ if (document.hidden) pause(); });
reset();
