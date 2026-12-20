import {alphaControl,criticalLabel,hatch} from './rejection.js';
import {binomial} from './probability.js';
import {label,line,dot,teal,orange} from './plot.js';

const get = id=>document.getElementById(id);
let bins,latest,total,timer;
const pct = p=>(100*p).toFixed(2)+'%';
const mouseAlpha=alphaControl(get('pups').closest('label'),()=>run(0),'mouseAlpha');
function run(number) {
  const n = +get('pups').value, threshold = +get('female').value;
  const resampling = get('litterModel').value==='observed';
  const p = resampling ? threshold/n : .5;
  get('pupValue').value = n;
  get('femaleValue').value = threshold;
  for (let i=0;i<number;i++) {
    latest = Array.from({length:n},()=>resampling ? Math.floor(Math.random()*n)<threshold : Math.random()<.5);
    bins[latest.filter(Boolean).length]++;
    total++;
  }
  const mass = binomial(n,p);
  const tail = bins.slice(threshold).reduce((s,b)=>s+b,0);
  const peak = Math.max(...bins,14);
  const width = 405/(n+1);
  let ink = label(6,17,'Litters','start')+label(475,17,resampling?'Resampling distribution':'Null distribution','end');
  for (const tick of new Set([0,Math.round(peak/2),peak])) {
    const y = 200-148*tick/peak;
    ink += label(58,y+5,tick,'end')+line(65,y,470,y,'var(--grid)');
  }
  bins.forEach((count,k)=>{
    const x = 65+(k+.5)*width;
    const color = k>=threshold ? orange : teal;
    ink += label(x,222,k);
    if (peak<=14) {
      for (let j=0;j<count;j++) ink += dot(x,200-148*(j+.5)/peak,4,color);
    } else {
      const h = 148*count/peak;
      ink += `<rect x="${x-width*.39}" y="${200-h}" width="${width*.78}" height="${h}" fill="${color}"><title>${count} litters</title></rect>`;
    }
  });
  const critical=mass.findIndex((_,k)=>mass.slice(k).reduce((a,b)=>a+b,0)<=mouseAlpha.value/100);
  if(!resampling && critical>=0) {
    const edge=65+critical*width;
    ink+=hatch('mouseRegion',[[edge,470,edge]],43,200);
  }
  mouseAlpha.closest('label').hidden=resampling;
  if(!resampling) ink+=criticalLabel(267,37,critical<0?'No rejecting count':'Reject for X ≥ '+critical);
  get('mouseAlphaKey').hidden=resampling;
  get('mouseAlphaKey').textContent=(critical<0?'No count has an upper tail this small.':'Reject at '+critical+' or more females. Purple hatching marks this region.');
  get('litterChart').innerHTML = ink+label(265,249,'Female pups per litter','middle','axis');
  get('lineup').innerHTML = latest.map(f=>`<span class="${f?'girl':'boy'}"><img src="src/images/mouse.svg" alt="">${f?'F':'M'}</span>`).join('');
  const females = latest.filter(Boolean).length;
  get('lastLitter').textContent = total ? 'Latest litter · '+females+' female, '+(n-females)+' male' : 'Choose Breed to simulate a litter.';
  get('mouseScore').textContent = total ? tail+' of '+total+' litters with at least '+threshold+' females · '+pct(tail/total) : 'No simulated litters yet';
  const allFemales=bins.reduce((sum,count,k)=>sum+k*count,0);
  get('pupTotals').textContent=total ? 'All pups: '+allFemales+' female, '+(n*total-allFemales)+' male' : '';
  get('litterExact').textContent = (resampling?'Empirical model':'Null model')+' · P(X ≥ '+threshold+') = '+pct(mass.slice(threshold).reduce((a,b)=>a+b,0));
}
function pause() {
  clearInterval(timer);
  timer=null;
  get('breedPlay').textContent='Play';
}
function reset() {
  pause();
  const n = +get('pups').value;
  get('female').max=n;
  bins=Array(n+1).fill(0);
  latest=[];
  total=0;
  run(0);
}
get('breedPlay').onclick=()=>{
  if (timer) return pause();
  run(1);
  get('breedPlay').textContent='Pause';
  timer=setInterval(()=>run(1),400);
};
for (const [id,count] of [['breed',1],['breedTen',10],['breedMany',1000]]) {
  get(id).onclick=()=>{pause();run(count);};
}
get('pups').oninput=get('litterModel').onchange=reset;
get('female').oninput=()=>get('litterModel').value==='observed'?reset():run(0);
get('clearMice').onclick=reset;
document.addEventListener('visibilitychange',()=>{if(document.hidden) pause();});
reset();
