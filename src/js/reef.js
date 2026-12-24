import {liveIDs,tiles,mean,sd} from './reef-model.js';
import {chooser,get} from './reef-source.js';
import {chart,stats,teal,orange,line,dot} from './practice-ui.js';

const W=2048,H=1024;
const screen=get('reefPhoto'),ctx=screen.getContext('2d');
const overlay=document.createElement('canvas');
overlay.width=W;overlay.height=H;
const ink=overlay.getContext('2d',{willReadFrequently:true});
const pct=p=>(100*p).toFixed(2)+'%';
const pick=n=>Math.floor(Math.random()*n);
const num=id=>Number(get(id).value);
let image, mask, truth, units, samples=[], selection=[], timer;
function stop(){clearInterval(timer);get('reefPlay').textContent='Play';}
function reset(){
  stop();samples=[];selection=[];
  units=tiles(mask,W,num('tileSize'));
  render();
}
function draw(n){
  const blocks=get('scheme').value==='tiles';
  for(let k=0;k<n;k++){
    selection=Array.from({length:blocks?units.length:num('points')},()=>pick(blocks?units.length:mask.length));
    samples.push(mean(selection.map(i=>blocks?units[i]:mask[i])));
  }
  render();
}
function render(){
  const blocks=get('scheme').value==='tiles', b=num('tileSize');
  get('tileLabel').hidden=!blocks;get('pointLabel').hidden=blocks;
  get('pointN').value=num('points');
  get('maskLabel').hidden=!get('maskOn').checked;
  ctx.drawImage(image,0,0);
  if(get('maskOn').checked){
    ctx.globalAlpha=num('opacity')/100;ctx.drawImage(overlay,0,0);ctx.globalAlpha=1;
  }
  ctx.lineWidth=3;ctx.strokeStyle='#fff';
  if(blocks){
    for(let y=0;y<H;y+=b)for(let x=0;x<W;x+=b)ctx.strokeRect(x,y,b,b);
    const times=new Uint16Array(units.length);
    for(const i of selection)times[i]++;
    const strip=get('patches');
    strip.replaceChildren();
    if(selection.length){
      times.forEach((n,i)=>{
        const x=i*b%W,y=Math.floor(i*b/W)*b;
        ctx.fillStyle=n?'#091321bb':'#09132177';
        if(!n){ctx.fillRect(x,y,b,b);return;}
        ctx.fillRect(x+3,y+3,72,44);ctx.fillStyle='#fff';ctx.font='bold 32px sans-serif';
        ctx.fillText(n+'×',x+10,y+36);
      });
      selection.slice(0,4).forEach((i,j)=>{
        const x=i*b%W,y=Math.floor(i*b/W)*b;
        const tile=document.createElement('canvas');tile.width=tile.height=96;
        tile.getContext('2d').drawImage(image,x,y,b,b,0,0,96,96);
        const item=document.createElement('div');
        item.append(tile,pct(units[i]));strip.append(item);
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
          const rect=screen.getBoundingClientRect(),dest=tile.getBoundingClientRect();
          const u=rect.left+rect.width*(x+b/2)/W-dest.left-dest.width/2;
          const v=rect.top+rect.height*(y+b/2)/H-dest.top-dest.height/2;
          tile.animate([{transform:'translate('+u+'px,'+v+'px)',opacity:.45},{transform:'none',opacity:1}],
            {duration:420,delay:j*55,fill:'backwards'});
        }
      });
    }
  }else{
    for(const i of selection){
      ctx.beginPath();ctx.arc(i%W,Math.floor(i/W),10,0,2*Math.PI);
      ctx.fillStyle=mask[i]?'#16e6bd':'#ff9433';ctx.fill();ctx.strokeStyle='#132333';ctx.stroke();
    }
  }
  get('patches').hidden=!blocks||!selection.length;
  get('reefKey').textContent=blocks?'Tile labels count selections. Dim tiles were omitted. The strip shows up to four draws and their labeled fractions.':'Teal points hit a selected coral class. Orange points miss.';
  const bins=Array(25).fill(0);
  const index=v=>Math.min(24,Math.floor(v*25));
  for(const v of samples)bins[index(v)]++;
  chart('reefHist','Labeled area (%)','Replicates',[0,100],[0,Math.max(4,Math.ceil(1.18*Math.max(...bins)))],(x,y)=>
    bins.map((v,i)=>'<rect x="'+x(i*4)+'" y="'+y(v)+'" width="15" height="'+(213-y(v))+'" fill="'+teal+'"/>').join('')+
    line(x(truth*100),41,x(truth*100),213,orange,'4 3')+
    (samples.length?dot(x(samples.at(-1)*100),y(bins[index(samples.at(-1))])-7,5,orange):''));
  stats('reefStats',[['Whole frame',pct(truth)],['Units per draw',blocks?units.length:num('points')],
    ...(!blocks&&selection.length?[['Hits',selection.reduce((n,i)=>n+mask[i],0)]]:[]),
    ['Latest',samples.length?pct(samples.at(-1)):'—'],['Replicates',samples.length],
    ['SE (percentage points)',samples.length>1?(100*sd(samples)).toFixed(2):'—']]);
}

function neighbors(){
  const d=num('separation');
  let count=0,different=0;
  for(let y=0;y<H;y+=4)for(let x=0;x<W-d;x+=4){
    const i=y*W+x;
    count++;different+=mask[i]!==mask[i+d]?1:0;
  }
  get('lagN').value=d+' px';
  get('pairMeasure').textContent=pct(different/count)+' of '+count.toLocaleString('en-US')+
    ' pairs disagree. Semivariance = '+(different/(2*count)).toFixed(4)+'.';
}
get('separation').oninput=neighbors;
get('reefOnce').onclick=()=>draw(1);
get('reefMany').onclick=()=>draw(500);
get('reefReset').onclick=reset;
get('reefPlay').onclick=()=>{
  if(get('reefPlay').textContent==='Pause')return stop();
  draw(1);timer=setInterval(()=>draw(1),1000);get('reefPlay').textContent='Pause';
};
for(const id of ['scheme','points','tileSize'])get(id).oninput=reset;
for(const id of ['maskOn','opacity'])get(id).oninput=render;
get('reefScene').addEventListener('change',stop);
chooser((photo,labels,expected)=>{
  image=photo;
  ink.drawImage(labels,0,0);
  const pixels=ink.getImageData(0,0,W,H);
  mask=new Uint8Array(W*H);
  let sum=0;
  for(let i=0;i<mask.length;i++){
    const k=i*4;
    mask[i]=Number(liveIDs.has(pixels.data[k]));sum+=mask[i];
    pixels.data[k]=0;pixels.data[k+1]=242;pixels.data[k+2]=191;pixels.data[k+3]=255*mask[i];
  }
  if(sum!==expected)throw Error('Annotation values changed');
  truth=sum/mask.length;
  ink.putImageData(pixels,0,0);
  reset();neighbors();
});

function budget(){
  const sites=num('transects'), photos=num('photos'), points=num('labels');
  const contributions=[100/sites,64/(sites*photos),400/(sites*photos*points)];
  const se=Math.sqrt(contributions.reduce((a,b)=>a+b));
  get('budgetBars').innerHTML=['Transects','Photos','Points'].map((name,i)=>
    '<div>'+name+'<meter aria-label="'+name+'" max="100" value="'+contributions[i]+'"></meter>'+contributions[i].toFixed(2)+'</div>').join('');
  get('budget').textContent=(sites*photos*points).toLocaleString('en-US')+' labels · SE '+se.toFixed(2)+' percentage points';
}
for(const id of ['transects','photos','labels'])get(id).oninput=budget;
budget();
