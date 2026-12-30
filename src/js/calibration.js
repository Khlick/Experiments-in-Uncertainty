import {get,axes,num} from './study-ui.js';
import {dot,line,label,teal,orange} from './plot.js';
import {fleetExperiment,fleetCredit} from './fleet-model.js';
import {brier,average} from './generalization-model.js';
import {adjust,bins,replicate} from './calibration-model.js';

const fleet=fleetExperiment();
const rate=average(fleet.evaluate('train').rows.map(r=>r.fault));
const pct=p=>(100*p).toFixed(1)+'%';
const edge=p=>+(100*p).toFixed(1);
const range=g=>edge(g.low)+'–'+edge(g.high);
for(const credit of document.querySelectorAll('.fleet'))credit.prepend(fleetCredit+' ');
let revealed=false,focus=.12;
function draw(){
  const rows=revealed?fleet.evaluate('validation').rows:fleet.tables.validation;
  const width=num('width'),factor=num('factor');
  const groups=bins(rows,width,get('shift').checked?width/2:0,factor);
  const selected=groups.find(g=>g.high>focus);
  const title=revealed?'Observed shutdowns (%)':'Expected shutdowns (%)';
  const {x,y,ink}=axes([0,100],[0,100],title,'Mean forecast (%)');
  let plot=ink+line(x(0),y(0),x(100),y(100),'currentColor','5 4');
  get('groups').innerHTML=groups.map((g,i)=>{
    const active=selected===g;
    if(g.n){
      const a=x(100*g.mean),b=y(100*(revealed?g.rate:g.mean));
      if(revealed)plot+=line(a,y(100*g.mean),a,b,active?orange:'var(--muted)','3 3');
      plot+=dot(a,b,3+Math.sqrt(g.n)*.18,teal);
      if(active)plot+=`<circle cx="${a}" cy="${b}" r="11" fill="none" stroke="${orange}" stroke-width="3"/>`;
    }
    return `<tr><td><button data-bin="${i}" aria-pressed="${active}">${range(g)}</button></td><td>${g.n}</td><td>${g.total.toFixed(2)}</td><td>${revealed&&g.n?g.hits:'—'}</td></tr>`;
  }).join('');
  get('diagram').innerHTML=plot;
  get('diagram').setAttribute('aria-label',title+' versus mean forecast. The diagonal marks agreement.');
  const g=selected;
  get('detail').textContent=range(g)+'% · '+(g.n?
    g.n+(g.n===1?' shift':' shifts')+' · Mean forecast '+pct(g.mean)+' · Expected '+g.total.toFixed(2)+
    (revealed?' · Observed '+g.hits+' ('+pct(g.rate)+')':' · Outcomes hidden'):'No forecasts here. The observed rate is undefined.');
  get('scores').textContent=revealed?
    'Brier score · Selected '+brier(rows,r=>adjust(r.score,factor)).toFixed(4)+' · Original '+brier(rows,r=>r.score).toFixed(4)+' · Constant ('+pct(rate)+') '+brier(rows,()=>rate).toFixed(4):
    'Dots start at the expected rates. Larger dots represent more shifts. Reveal the log to see how far each dot moves.';
  get('show').disabled=revealed;
  const button=get('groups').querySelector('[aria-pressed=true]');
  button.closest('.binScroll').scrollTop=button.offsetTop-90;
  get('groups').onclick=e=>{
    const target=e.target.closest('button');
    if(!target)return;
    const row=groups[target.dataset.bin];
    focus=(row.low+row.high)/2;
    draw();
    get('groups').querySelector('[aria-pressed=true]').focus({preventScroll:true});
  };
}
for(const id of ['factor','width','shift'])get(id).onchange=draw;
get('show').onclick=()=>{revealed=true;draw();};
function setting(name){
  revealed=name!=='reset';
  get('factor').value=name==='odds'?2:1;
  get('width').value=name==='shift'?20:5;
  get('shift').checked=name==='shift';
  focus=['rare','shift'].includes(name) ? .37 : .12;
  draw();
}
get('reset').onclick=()=>setting('reset');
for(const b of document.querySelectorAll('[data-demo]'))b.onclick=()=>{
  setting(b.dataset.demo);
  get('factor').focus({preventScroll:true});
  get('experiment').scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
};
draw();

const studies=[];
const fmt=v=>v.toFixed(4);
function showStudies(){
  const a=studies.map(s=>s.fixed.gain),b=studies.map(s=>s.refit.gain);
  const low=Math.min(-.002,...a,...b),high=Math.max(.01,...a,...b);
  const y=v=>245-205*(v-low)/(high-low);
  let plot=label(66,21,'Brier improvement','start')+label(170,274,'Fixed')+label(370,274,'Refitted');
  for(const v of [high,0,low]){
    plot+=line(80,y(v),460,y(v),v?'var(--grid)':'currentColor')+label(74,y(v)+5,fmt(v),'end');
  }
  studies.forEach(({fixed,refit},i)=>{
    plot+='<g opacity="'+(i===studies.length-1?1:.22)+'">'+line(170,y(fixed.gain),370,y(refit.gain))+
      dot(170,y(fixed.gain),5,teal)+dot(370,y(refit.gain),5,orange)+'</g>';
  });
  get('paired').innerHTML=plot;
  const stats=values=>fmt(values.at(-1))+' latest, '+fmt(average(values))+' mean, range '+fmt(Math.min(...values))+' to '+fmt(Math.max(...values));
  get('summary').textContent=studies.length?'Studies · '+studies.length+'. Fixed fit · '+stats(a)+'. Refitted · '+stats(b)+'.':'Try one study. Did both strategies beat their constant forecast?';
}
let generation=0;
async function add(count){
  const token=++generation;
  get('one').disabled=get('many').disabled=true;
  for(let i=0;i<count;i++){
    await new Promise(requestAnimationFrame);
    if(token!==generation)return;
    studies.push(replicate(3041+studies.length,fleet.model,rate));
    showStudies();
  }
  get('one').disabled=get('many').disabled=false;
}
get('one').onclick=()=>add(1);
get('many').onclick=()=>add(25);
get('clear').onclick=()=>{
  generation++;
  studies.length=0;
  get('one').disabled=get('many').disabled=false;
  showStudies();
};
showStudies();
