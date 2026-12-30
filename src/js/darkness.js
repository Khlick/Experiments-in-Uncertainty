import {components,equalize,edges} from './rod-experiments.js';
import {integrateBand} from './rod-model.js';
import {label} from './plot.js';

import {el,val,fmt,bind,chart,stats,orange,teal,line,dot,path} from './practice-ui.js';
import {rate,record,pulse} from './rod-model.js';
let seed=314;
const drawRod=bind('rodLab',()=>{
  const {dark,control}=record(seed);
  const condition=el('rodLight').value,flash=condition==='flash';
  const extra=el('spontaneous').value==='yes';
  const trace=dark.map((v,i)=>v+(extra?pulse(i/rate-1):0)+(flash?val('rodScale')*pulse(i/rate-2):0));
  el('rodScale').disabled=!flash;
  el('spontaneous').disabled=condition==='light';
  const selected=condition==='light'?record(seed+1).control:trace;
  const plot=(id,data,color,mark)=>chart(id,'Time (s)','Current change (pA)',[0,4],[-1.5,3.5],(x,y,s)=>
    s(data.slice(0,257),color,1/rate)+(mark?line(x(2),41,x(2),213,'currentColor','4 4'):''));
  plot('rodTrace',selected,teal,flash);
  plot('rodControl',control,orange,false);
  stats('rodLabStats',[['Selected peak',fmt(Math.max(...selected.slice(0,257)))+' pA'],['Control peak',fmt(Math.max(...control.slice(0,257)))+' pA']]);
});
el('newRod').onclick=()=>{seed+=7;drawRod();};

const knobs=edges.slice(1).map((hi,i)=>{
  const id='gain'+i;
  el('gains').insertAdjacentHTML('beforeend',
    '<label>'+edges[i]+'–'+hi+' Hz <input type="range" min="0" max="2" step=".1" value="1" id="'+id+'"><output for="'+id+'"></output>×</label>');
  return el(id);
});
let pairSeed=451, pair=components(pairSeed);
const drawPower=bind('rodPSD',()=>{
  const {dark,control,total,floor,difference}=equalize(pair,knobs.map(k=>Number(k.value)));
  const clip=el('clipPower').checked;
  const visible=difference.map(v=>clip?Math.max(0,v):v);
  const selected=val('powerBand');
  const lo=selected?edges[selected-1]:0,hi=selected?edges[selected]:10;
  const limit=Math.max(2,...dark.slice(0,257).map(Math.abs));
  chart('eqTrace','Time (s)','Current change (pA)',[0,4],[-limit,limit],(x,y,s)=>
    s(dark.slice(0,257),teal,1/rate)+s(control.slice(0,257),orange,1/rate));
  const top=Math.max(...total,...floor)*1.08;
  chart('rodSpectra','Frequency (Hz)','Power density (pA²/Hz)',[0,10],[0,top],(x,y,s)=>
    s(total,teal,.25)+s(floor,orange,.25));
  chart('difference','Frequency (Hz)','Power density (pA²/Hz)',[0,10],[Math.min(0,...visible),top],(x,y,s)=>
    '<rect x="'+x(lo)+'" y="41" width="'+(x(hi)-x(lo))+'" height="172" fill="var(--teal)" opacity=".11"/>'+
    line(x(lo),y(0),x(hi),y(0),orange)+s(visible,teal,.25));
  const area=a=>fmt(integrateBand(a,.25,lo,hi))+' pA²';
  stats('rodPSDStats',[['Dark',area(total)],['Light',area(floor)],['Signed difference',area(difference)],
    ['Absolute difference by bin',area(difference.map(Math.abs))]]);
});
for(const [id,value] of [['muteRod',0],['flatRod',1]]) el(id).onclick=()=>{
  knobs.forEach(knob=>knob.value=value);
  drawPower();
};
el('repeatPSD').onclick=()=>{pair=components(++pairSeed);drawPower();};

// Table 2, rows paired within each comparison. Columns are mean, SEM, N.
const groups=[
  [[[.24,.08,6],[.1,.04,6],[.0014,.007,5]],[[.21,.03,6],[.09,.03,6],[.007,.001,6]]],
  [[[.42,.04,10],[.33,.07,11],[.029,.003,11]],[[.75,.05,6],[.65,.1,6],[.013,.001,6]]]
];
bind('molecularLab',()=>{
  const target=el('protein').selectedIndex;
  const rows=groups[target].map(row=>row[el('measuredBand').selectedIndex]);
  const lo=Math.min(0,...rows.map(([v,se])=>v-se)),hi=Math.max(...rows.map(([v,se])=>v+se));
  const x=v=>42+425*(v-lo)/(hi-lo);
  el('molBars').innerHTML=rows.map(([v,se,n],i)=>{
    const y=64+92*i;
    return label(35,y-23,(i?'Reduced':'Control')+' · '+v+' ± '+se+' pA² · n = '+n,'start')+
      '<rect x="'+x(0)+'" y="'+(y-10)+'" width="'+(x(v)-x(0))+'" height="20" fill="'+(i?orange:teal)+'" opacity=".7"/>'+
      line(x(v-se),y,x(v+se),y)+[-1,1].map(sign=>line(x(v+sign*se),y-8,x(v+sign*se),y+8)).join('');
  }).join('')+line(x(0),49,x(0),179)+label(x(0),203,'0')+label(x(hi),203,fmt(hi));
  el('molPath').innerHTML=['Rhodopsin','Transducin','PDE6','cGMP falls · channels close'].map((name,i)=>{
    const y=29+52*i;
    return (i?line(260,y-40,260,y-21):'')+
      '<rect x="99" y="'+(y-22)+'" width="322" height="34" rx="8" fill="'+(target+1===i?orange:teal)+'" opacity=".18"/>'+
      label(260,y,(target+1===i?'↓  ':'')+name);
  }).join('');
  el('mechanism').textContent=target?'PDE6 hydrolyzes cGMP. Compare the slow and fast bands separately.':'Activated transducin stimulates PDE6. Does lowering transducin lower total power appreciably?';
});
