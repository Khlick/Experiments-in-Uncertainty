import {mathMarkup} from './math.js';
import {get,num,fmt,results,listen,trace,axes,strip,muted} from './spectral-ui.js';
import {teal,orange,path,dot} from './plot.js';
import {signal,background,welch,fs} from './spectrum-model.js';
import {playback} from './playback.js';

let noise=background(1,.5),data,frames,length,current=0;
const play=playback('windows',i=>{
  current=i;
  const p=frames[i],end=p.start+length;
  trace('record',[[data,muted]],'Temperature deviation (°C)',192,false,x=>
    strip(x(24*p.start/fs),x(24*end/fs),teal,.2));
  const segment=data.slice(p.start,end),weighted=segment.map((v,j)=>v*p.w[j]);
  trace('segment',[[segment,muted],[weighted,orange]],'Before and after taper (°C)',length*24/fs);
  const mode=get('units').value,psd=mode==='power',df=fs/length;
  const scale=mode==='raw'?p.gain:1;
  const series=psd?[p.power,p.average]:[p.amplitude.map(v=>v*scale)];
  const top=Math.max(.1,...series.flatMap(s=>s.slice(0,Math.floor(8/df)+1)));
  const {x,y,ink}=axes(8,0,top*1.08,psd?'Power density (°C² per cycle/day)':'Segment amplitude (°C)','Frequency (cycles/day)',8);
  let marks=ink;
  series.forEach((s,j)=>{
    const pts=s.slice(0,Math.floor(8/df)+1).map((v,k)=>[x(k*df),y(v)]);
    marks+=path(pts,j?teal:orange)+pts.map(pt=>dot(...pt,j?3:2,j?teal:orange)).join('');
  });
  get('estimate').innerHTML=marks;
  const k=Math.round(num('frequency')/df);
  const power=p.average.reduce((a,b)=>a+b,0)*df;
  const timePower=frames.slice(0,i+1).reduce((s,f)=>s+f.weightedPower,0)/(i+1);
  const showPower=v=>v.toFixed(6);
  get('powerCheck').hidden=!psd;
  get('powerCheck').innerHTML='Through segment '+(i+1)+'. Average weighted mean square '+mathMarkup('= '+showPower(timePower))+' °C². Sum of '+mathMarkup('PSD × bin width = '+showPower(power))+' °C². Absolute difference '+Math.abs(timePower-power).toExponential(1)+' °C².';
  results('welchStats',[['Segment',(i+1)+' / '+frames.length],['Bin width',fmt(df)+' cycles/day'],['Mean window',fmt(p.gain)],['Mean square',fmt(p.meanSquare)],
    psd?['Integrated PSD',showPower(power)+' °C²']:['At '+fmt(k*df)+' cycles/day',fmt(p.amplitude[k]*scale)+' °C']]);
  get('welchNote').textContent=psd?'Orange is this segment. Teal averages '+(i+1)+' power spectra through this step. The integral uses all bins through 32 cycles/day.':
    mode==='raw'?'Dividing by segment length alone leaves the taper’s attenuation in the amplitude.':'Dividing by the sum of window weights corrects coherent gain. A frequency between bins still spreads across bins.';
  get('binNote').textContent='The 0.32 °C component falls '+(Math.abs(k*df-num('frequency'))<1e-8?'on':'between')+' Fourier bins. Its nearest displayed bin is '+fmt(k*df)+' cycles/day.';
});
function rebuild(){
  length=num('length');
  data=signal({frequency:num('frequency')}).map((v,i)=>v+num('noise')*noise[i]);
  frames=welch(data,length,get('taper').checked,get('overlap').checked);
  play(frames.length-1);
}
listen('length frequency noise taper overlap',rebuild);
get('units').oninput=()=>play(frames.length-1,current);
get('newNoise').onclick=()=>{noise=background(1,.5);rebuild();};
rebuild();
