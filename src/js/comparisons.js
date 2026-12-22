import {alphaControl,markNull,hatch,criticalLabel} from './rejection.js';
import './expand.js';
import {grid, dot, line, label, path, teal, orange} from './plot.js';
import {stream} from './study-ui.js';
import {normal,gaussian} from './sampling.js';
import {average} from './runs.js';
import {pooledDraw,antCounts,permutationCounts,anova,shuffle,testDesign} from './inference.js';

import {get,render,slider,axis,strip} from './experiment-plots.js';
const observed = anova(antCounts);
const nullValues=[];
let nullCounts = permutationCounts(observed.f);
let shuffleTimer,playingF=false;
function validSample() {
  // A constant resample has zero total variation and no defined F.
  let sample;
  do sample=pooledDraw(antCounts);
  while(Number.isNaN(anova(sample.groups).f));
  return sample;
}
const bootstrapMode=()=>get('antMode').value==='bootstrap';
const probability=()=>bootstrapMode()?nullCounts.tail/nullCounts.total:nullCounts.p;


const alphaF=alphaControl(get('playF'),()=>get('nullF').refreshAlpha(),'alphaF');
function drawNull() {
  const {bins,total} = nullCounts;
  const x = f => 50+40*f;
  const peak = Math.max(1,...bins.map(b=>b.count));
  const cutoff = x(observed.f);
  let ink = label(8,19,'Null distribution','start')+label(469,19,'Observed F = '+observed.f.toFixed(3),'end')
    + label(8,47,'Count','start')
    + `<rect x="${cutoff}" y="32" width="${460-cutoff}" height="199" fill="${orange}" opacity=".14"/>`;
  for (const n of new Set([0,Math.round(peak/2),peak])) {
    const y = 231-164*n/peak;
    ink += label(44,y+5,n>=10000 ? Math.round(n/1000)+'k' : n,'end')+line(50,y,460,y,'var(--grid)');
  }
  bins.forEach(({low,count},i) => {
    if (!count) return;
    const h = 164*count/peak;
    const width = x(bins[i+1]?.low ?? 10.25)-x(low);
    const color = low>=observed.f ? orange : teal;
    ink += `<rect x="${x(low)}" y="${231-h}" width="${width*.93}" height="${h}" fill="${color}"><title>${count} draws</title></rect>`;
  });

  if (!total) ink += label(160,145,'Draw to begin');
  else ink += label((cutoff+460)/2,64,'p ≈ '+probability().toPrecision(3))
    +label((cutoff+460)/2,89,nullCounts.tail+' in tail');
  ink += line(cutoff,32,cutoff,231,orange)+line(50,231,460,231);
  for (const t of grid(0,10,5)) ink += label(x(t),253,t===10?'10+':t);
  get('nullF').innerHTML = ink+label(255,276,'Simulated F','middle','axis');
  markNull(get('nullF'),alphaF,nullValues,false,x,0,10.25,48,231,!bootstrapMode());
}

function compare(count,pending) {
  const original = antCounts;
  let groups = original;
  if (!count) {nullValues.length=0; nullCounts = permutationCounts(observed.f); }
  for (let i=0;i<count;i++) {
    groups = pending || (bootstrapMode()?validSample().groups:shuffle(original));
    const f=anova(groups).f;
    nullCounts.add(f);
    nullValues.push(f);
  }
  const trials = nullCounts.total;
  drawNull();
  const x = t => 50+410*t/80;
  const grand = x(average(groups.flat()));
  let ink = axis(x,grid(0,80,8),'Ants after five minutes')+line(grand,28,grand,224,'currentColor','4 4')
    + label(255,18,trials ? 'Draw '+trials+' · F = '+anova(groups).f.toFixed(2) : 'Original counts');
  const names = ['Vegemite','Peanut butter','Ham and pickles'];
  get('antMeans').textContent = groups.map((row,i) => names[i]+' · '+average(row)).join('\n');
  groups.forEach((row,i) => {
    const y = 60+i*65, center = x(average(row));
    ink += label(23,y+5,'VPH'[i])+strip(row,x,y,teal,11)
      +`<rect x="${center-1.5}" y="${y-24}" width="3" height="48" fill="${orange}"/>`;
  });
  let result = 'Original F = '+observed.msb.toFixed(2)+' / '+observed.msw.toFixed(2)+' ≈ '+observed.f.toFixed(2);
  if (trials) result += ' · Tail '+nullCounts.tail+' of '+trials+' · p ≈ '+probability().toPrecision(3);
  render('anova',ink,result);
}

function pauseShuffles() {
  cancelAnimationFrame(shuffleTimer);
  playingF=false;
  get('playF').textContent='Play';
  const flight=get('anova').querySelector('.flight');
  if(flight) flight.parentNode.innerHTML=flight.previousElementSibling.innerHTML;
  drawNull();
}
function drawF() {
  if(!bootstrapMode()) {
    compare(1);
    if(!playingF) return;
  }
  const sample=validSample();
  const f=anova(sample.groups).f;
  const svg=get('anova').querySelector('svg');
  const base=svg.innerHTML;
  const pool=antCounts.flat();
  const px=i=>52+i*17;
  const py=i=>60+65*i;
  const tx=v=>50+410*v/80;
  let elapsed=0,prev=performance.now();
  function frame(now) {
    elapsed+=(now-prev)*Number(get('speedF').value);
    prev=now;
    const t=elapsed/2800;
    if(bootstrapMode() && t<1) {
      let ink=label(240,18,'Pooled counts · sampling with replacement')
        +pool.map((v,i)=>dot(px(i),39,5,teal)).join('');
      sample.indices.forEach((row,i)=>{
        const y=py(i)+24;
        ink+=label(21,y+5,'VPH'[i]);
        row.forEach((k,j)=>{
          const u=Math.max(0,Math.min(1,(t-j*.045-i*.06)/.26));
          if(u) ink+=dot(px(k)+(tx(pool[k])-px(k))*u,39+(y-39)*u+((j%3)-1)*7*u,4.5);
        });
        if(t>.7) {
          const m=tx(average(sample.groups[i]));
          ink+=line(m,y-16,m,y+16,orange);
        }
      });
      if(t>.73) ink+=label(240,263,'F = '+f.toFixed(3));
      svg.innerHTML='<g visibility="hidden">'+base+'</g><g class="flight">'+ink+'</g>';
      if(t>.8) {
        drawNull();
        const u=(t-.8)*5;
        get('nullF').insertAdjacentHTML('beforeend',dot(240+(40*Math.min(f,10)-190)*u,20+202*u*u,5,f>=observed.f?orange:teal));
      }
    }
    if(t<(bootstrapMode()?1:.35)) shuffleTimer=requestAnimationFrame(frame);
    else {
      if(bootstrapMode()) compare(1,sample.groups);
      if(playingF) drawF();
    }
  }
  shuffleTimer=requestAnimationFrame(frame);
}
get('playF').onclick=()=>{
  const start=!playingF;
  pauseShuffles();
  if(start) {
    playingF=true;
    get('playF').textContent='Pause';
    drawF();
  }
};
get('speedF').oninput=()=>slider('speedF','x');
get('mix').onclick=()=>{pauseShuffles();drawF();};
get('batch').onclick=()=>{pauseShuffles();compare(999);};
get('antMode').onchange=get('original').onclick=()=>{pauseShuffles();compare(0);};
document.addEventListener('visibilitychange',()=>{ if (document.hidden) pauseShuffles(); });
compare(0);

const tests=[];
const alphaInput=alphaControl(get('delta').closest('label'),power,'alpha');
function addTest(){
  // Generate sample means directly from their exact normal sampling laws.
  tests.push([normal(),normal()]);
}
function power(){
  const n=slider('size',''),delta=slider('delta',' s'),sd=slider('cycleSD',' s');
  const alpha=+alphaInput.value;
  const {se,cutoff,power:prob}=testDesign(n,delta,alpha,sd);
  const means=[20,20+delta],colors=[teal,orange];
  const last=tests.at(-1)?.map((z,i)=>means[i]+se*z);
  const left=Math.min(20-3.6*se,...(last||[])),right=Math.max(20+delta+3.6*se,...(last||[]));
  const x=v=>50+410*(v-left)/(right-left);
  let ink=axis(x,grid(left,right,4).map(v=>+v.toFixed(2)),'Sample mean (seconds)');
  ink+=label(50,42,'Target · 20 s','start','observed')+label(460,42,'Slower · '+means[1]+' s','end','theory');
  ink+=hatch('powerAlpha',[[x(cutoff),460,x(cutoff)]],52,231);
  means.forEach((mean,i)=>{
    const curve=t=>[x(t),231-390*gaussian((t-mean)/se)];
    const area=[[x(cutoff),231],...grid(cutoff,right,180).map(curve),[460,231]];
    ink+='<polygon points="'+area.join(' ')+'" fill="'+colors[i]+'" opacity=".27"/>'+path(grid(left,right,400).map(curve),colors[i]);
    if(last) ink+=dot(x(last[i]),219-i*13,5,colors[i]);
  });
  ink+=criticalLabel(Math.min(395,Math.max(95,x(cutoff))),17,'Critical '+cutoff.toFixed(3)+' s');
  const state=last?'Latest · '+last.map((v,i)=>v.toFixed(3)+' s '+(v>cutoff?(i?'detected':'false alarm'):(i?'missed':'no alarm'))).join(' · '):'Choose One test to draw a mean from each process.';
  render('power',ink,'SE '+se.toFixed(3)+' s · '+state);
  let alarms=0,hits=0;
  for(const [a,b] of tests){
    if(20+a*se>cutoff) alarms++;
    if(20+delta+b*se>cutoff) hits++;
  }
  const percent=p=>p>0&&p<.0005?'<0.05%':p>.9995?'≈100%':(100*p).toFixed(1)+'%';
  const observed=k=>tests.length?(100*k/tests.length).toFixed(1)+'%':'—';
  get('testRates').innerHTML=[['False alarm',alpha/100,alarms],['Miss',1-prob,tests.length-hits],['Power',prob,hits]].map(([name,p,k])=>
    '<div>'+name+'<strong>'+percent(p)+'</strong>'+observed(k)+'</div>').join('');
  get('testCount').textContent='Predicted above · observed below · '+tests.length.toLocaleString()+' tests per process';
}
const stopTests=stream('power',addTest,power);
function clearTests(){stopTests();tests.length=0;power();}
for(const id of ['delta','size','cycleSD']) get(id).oninput=clearTests;
get('powerReset').onclick=clearTests;
power();
