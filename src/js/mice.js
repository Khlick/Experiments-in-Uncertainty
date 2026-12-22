import {showMath} from './math.js';
import {binomial} from './probability.js';
import {label,line,teal,orange} from './plot.js';

const get=id=>document.getElementById(id);
const n=28;
const mass=binomial(n,.5);
const pct=p=>(100*p).toFixed(2)+'%';
const models=[
  {svg:'litterChart',row:'lineup',caption:'lastLitter'},
  {svg:'copyChart',row:'copies',caption:'lastCopy'}
];
let observed,total,timer;

function histogram(model,peak,equal){
  const difference=get('mouseScale').value==='difference';
  const value=k=>difference?k-14:k;
  const width=400/(n+1),x=k=>50+(k+.5)*width;
  const y=v=>196-148*v/peak;
  let ink=label(9,17,'Replicates','start');
  for(const v of [0,Math.round(peak/2),peak]){
    ink+=label(44,y(v)+5,v,'end')+line(50,y(v),450,y(v),'var(--grid)');
  }
  model.bins.forEach((v,k)=>{
    const color=equal&&k>=observed?orange:teal;
    ink+='<rect x="'+(x(k)-width*.42)+'" y="'+y(v)+'" width="'+width*.84+'" height="'+(196-y(v))+'" fill="'+color+'"><title>'+k+' females · '+v+' replicates</title></rect>';
    if(value(k)%4===0) ink+=label(x(k),215,value(k));
  });
  const center=equal?14:observed;
  ink+=line(x(center),44,x(center),196,'currentColor','4 3')+label(450,17,'Expected '+value(center),'end');
  get(model.svg).innerHTML=ink+label(250,240,difference?'Female count − 14':'Female pups per replicate');
}

function draw(){
  const peak=Math.max(2,...models.flatMap(m=>m.bins));
  models.forEach((model,i)=>{
    histogram(model,peak,i===0);
    get(model.row).innerHTML=model.latest.map(f=>'<span class="'+(f?'girl':'boy')+'"><img src="src/images/mouse.svg" alt="">'+(f?'F':'M')+'</span>').join('');
    const k=model.latest.filter(Boolean).length;
    get(model.caption).textContent=total?'Latest · '+k+' F and '+(n-k)+' M':'Choose One replicate to begin';
  });
  const tail=models[0].bins.slice(observed).reduce((s,b)=>s+b,0);
  const exact=mass.slice(observed).reduce((s,b)=>s+b,0);
  const delta=observed-14;
  get('femaleValue').value=observed+' of 28';
  get('difference').textContent='Difference from 14 · '+(delta>0?'+':'')+delta+' pups';
  get('mouseScore').textContent=total?tail+' of '+total+' at or above '+observed+' · '+pct(tail/total):'No simulated litters yet';
  const percent=v=>v<.00005?'< 0.005%':v>.99995&&v<1?'> 99.995%':'= '+pct(v);
  showMath(get('litterExact'),'P(X = '+observed+') ≈ '+percent(mass[observed])+' · P(X ≥ '+observed+') ≈ '+percent(exact));
  const mean=total?models[1].bins.reduce((s,v,k)=>s+v*k,0)/total:0;
  const variance=total>1?models[1].bins.reduce((s,v,k)=>s+v*(k-mean)**2,0)/(total-1):0;
  get('copyScore').textContent=total?'Mean count '+mean.toFixed(2)+' · Mean difference '+(mean-14).toFixed(2):'No resamples yet';
  showMath(get('resampleRate'),' = '+observed+'/'+n+' ('+pct(observed/n)+')');
  if(total>1)get('resampleRate').append(' · Bootstrap SD '+Math.sqrt(variance).toFixed(2)+' pups');
}
function run(number){
  for(let j=0;j<number;j++){
    for(const model of models){
      model.latest=Array.from({length:n},()=>model===models[0]?Math.random()<.5:Math.floor(Math.random()*n)<observed);
      model.bins[model.latest.filter(Boolean).length]++;
    }
    total++;
  }
  draw();
}
function pause(){
  clearInterval(timer);
  timer=null;
  get('breedPlay').textContent='Play';
}
function reset(){
  pause();
  observed=Number(get('female').value);
  total=0;
  for(const model of models){
    model.bins=Array(n+1).fill(0);
    model.latest=[];
  }
  draw();
}
get('breedPlay').onclick=()=>{
  if(timer) return pause();
  run(1);
  get('breedPlay').textContent='Pause';
  timer=setInterval(()=>run(1),450);
};
for(const [id,count] of [['breed',1],['breedTen',10],['breedMany',1000]]){
  get(id).onclick=()=>{pause();run(count);};
}
get('female').oninput=reset;
get('mouseScale').oninput=draw;
get('clearMice').onclick=reset;
document.addEventListener('visibilitychange',()=>{if(document.hidden) pause();});
reset();
