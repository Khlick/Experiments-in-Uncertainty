import {chooser,get} from './reef-source.js';
import {mean,poisson,exposureSE} from './reef-model.js';
import {normal} from './sampling.js';
import {stats} from './practice-ui.js';

const W=160,H=80;
let reference,frames=[],stack,timer;
const num=id=>Number(get(id).value);
const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
function paint(id,values,heat=false){
  const canvas=get(id),ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,W,H);
  if(!values)return;
  const img=ctx.createImageData(W,H);
  values.forEach((v,i)=>{
    const t=Math.min(1,Math.max(0,heat?v/.25:v));
    const gray=255*(t<=.0031308?12.92*t:1.055*t**(1/2.4)-.055);
    img.data.set(heat?[18+237*t,28+132*t,55-18*t,255]:[gray,gray,gray,255],4*i);
  });
  ctx.putImageData(img,0,0);
}
function stop(){
  clearInterval(timer);timer=null;
  get('playFrames').textContent='Play';
}
function show(){
  const n=frames.length;
  const se=n>1?exposureSE(frames,100):null;
  paint('latestFrame',frames.at(-1));
  paint('stack',stack);
  paint('seMap',se,true);
  const rms=a=>Math.sqrt(mean(a.map(v=>v*v))).toFixed(4);
  const expected=reference.map(v=>Math.sqrt((v/num('light')+(num('readNoise')/num('light'))**2)/n));
  stats('frameStats',[['Exposures',n+' / 64'],['Stack RMSE',rms(stack.map((v,i)=>v-reference[i]))],
    ['RMS bootstrap SE',se?rms(se):'Need two frames'],['Model RMS SE',rms(expected)]]);
  for(const id of ['capture','playFrames','addFrames'])get(id).disabled=n>=64;
  if(n>=64)stop();
}
function capture(count){
  const light=num('light'),read=num('readNoise');
  while(count-- && frames.length<64){
    const frame=reference.map(v=>(poisson(light*v)+read*normal())/light);
    frames.push(frame);
    for(let i=0;i<stack.length;i++)stack[i]+=(frame[i]-stack[i])/frames.length;
  }
  show();
}
function reset(){
  stop();frames=[];stack=new Float64Array(W*H);
  get('lightOut').value=num('light');get('readOut').value=num('readNoise');
  capture(1);
}
get('playFrames').onclick=()=>{
  if(timer)return stop();
  get('playFrames').textContent='Pause';
  timer=setInterval(()=>capture(1),420);
};
get('capture').onclick=()=>capture(1);
get('addFrames').onclick=()=>capture(10);
get('restartFrames').onclick=reset;
for(const id of ['light','readNoise'])get(id).oninput=reset;
get('reefScene').addEventListener('change',stop);
chooser(image=>{
  const temp=document.createElement('canvas');temp.width=W;temp.height=H;
  const ctx=temp.getContext('2d');
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(image,0,0,W,H);
  const {data}=ctx.getImageData(0,0,W,H);
  reference=Float64Array.from({length:W*H},(_,i)=>
    .2126*linear(data[i*4]/255)+.7152*linear(data[i*4+1]/255)+.0722*linear(data[i*4+2]/255));
  paint('reference',reference);reset();
});
