import {get,num,fmt,results,listen,trace,stems,pickBin,muted,axes} from './spectral-ui.js';
import {teal,orange,line} from './plot.js';
import {signal,wave,times,days,fft,amplitudes,band,N} from './spectrum-model.js';

function match(){
  const f=num('test'),phase=num('angle')*Math.PI/180;
  const data=signal().slice(0,64);
  const ref=data.map((_,i)=>wave(f,times[i],phase));
  const products=data.map((v,i)=>v*ref[i]);
  const positive=products.reduce((sum,v)=>sum+Math.max(0,v),0);
  const negative=products.reduce((sum,v)=>sum+Math.min(0,v),0);
  const score=2*(positive+negative)/products.length;
  trace('reference',[[data,teal],[ref,orange]],'One day and a reference wave',24);
  const {x,y,ink}=axes(24,-1.2,1.2,'Signed product (°C)','Time (h)');
  get('products').innerHTML=ink+products.map((v,i)=>line(x(times[i]*24),y(0),x(times[i]*24),y(v),v>0?teal:orange)).join('');
  get('matchNote').textContent='Twice the average product gives the signed match. '+
    (Math.abs(score)<1e-10?'The sum cancels. Turn the reference by 90° before concluding that this frequency is absent.':
    score>0?'Like signs dominate. Try a quarter turn to see what one reference can miss.':'Opposite signs dominate. A negative match means the phase matters.');
  results('matchStats',[['Positive sum',fmt(positive)],['Negative sum',fmt(negative)],['2 × sum / 64',+score.toFixed(5)+' °C']]);
}
listen('test angle',match);
match();

function inspect(){
  const k=num('bin'),f=k/days;
  const square=get('square').checked;
  const data=square?times.map(t=>t%1<.5 ? .65:-.65):
    signal({daily:num('daily'),fast:num('fast'),phase:num('phase')*Math.PI/180});
  for(const id of ['daily','fast','phase']) get(id).disabled=square;
  const {re,im}=fft(data),amp=amplitudes(data);
  const mode=get('filter').value;
  const keep=v=>mode==='all'||(mode==='solo'?v===f:v!==f);
  const result=band(data,keep).re;
  const a=2*re[k]/N,b=-2*im[k]/N;
  const clean=v=>Math.abs(v)<1e-10?0:fmt(v);
  get('binOut').value=fmt(f)+' cycles/day';
  trace('mixed',[[data,teal],[result,orange,mode==='all']],'Deviation from mean (°C)');
  stems('components',amp,v=>v===f);
  results('fitStats',[['Bin k',k],['Period',fmt(24/f)+' h'],['Cosine a',clean(a)+' °C'],['Sine b',clean(b)+' °C'],['Amplitude',clean(amp[k])+' °C']]);
  const discrepancy=Math.max(...data.map((v,i)=>Math.abs(v-result[i])));
  get('fitNote').textContent=mode==='all'?'All coefficient pairs retained. Largest reconstruction error '+fmt(discrepancy)+' °C.':
    (mode==='solo'?'Keep only':'Remove')+' bins '+k+' and '+(N-k)+'. '+(amp[k]<1e-10?'This frequency has no measurable component in the constructed record.':'The selected component repeats '+k+' times in eight days.');
}
listen('daily fast phase bin filter square',inspect);
pickBin('components',get('bin'),inspect);
inspect();

function envelope(){
  const depth=num('depth'),balance=num('offset');
  const strength=times.map(t=>.35*(1+depth*wave(1,t-.25-balance/24)));
  const carrier=times.map((t,i)=>strength[i]*wave(3,t));
  const y=times.map((t,i)=>.65*wave(1,t)+carrier[i]);
  const mode=get('pass').value;
  const analytic=band(y,f=>mode==='full'||(mode==='narrow'?f===3:f>=2&&f<=4),true);
  const magnitude=analytic.re.map((v,i)=>Math.hypot(v,analytic.im[i]));
  trace('phases',[[analytic.re,teal],[analytic.im,orange]],'Real and quadrature signals (°C)',48,true);
  trace('amplitude',[[analytic.re,muted],[magnitude,teal],[strength,orange,true]],'Envelope (°C)',48,true);
  const avg=start=>magnitude.slice(start,start+32).reduce((s,v)=>s+v,0)/32;
  results('analyticStats',[['First dark mean',fmt(avg(0))+' °C'],['First light mean',fmt(avg(32))+' °C'],['Largest envelope',fmt(Math.max(...magnitude))+' °C']]);
  get('analyticNote').textContent=mode==='full'?'The daily component mixes with the faster rhythm. The magnitude describes their sum.':
    mode==='narrow'?'Keeping only 3 cycles/day removes both sidebands. The recovered amplitude is constant.':'Keeping 2, 3 and 4 cycles/day recovers the planted envelope. Teal and dashed orange coincide.';
}
listen('depth offset pass',envelope);
envelope();
