import './expand.js';
import {inspect,increments,roots} from './precision-model.js';
import {grid,line,label,path,dot,teal,orange} from './plot.js';

const get=id=>document.getElementById(id),num=id=>Number(get(id).value);
const compact=x=>Number(x.toPrecision(6)).toString();
function bits(){
  const value=num('decimal'),width=num('format');
  const r=inspect(value,width);
  if(!get('decimal').value || !Number.isFinite(r.stored)){
    get('bits').replaceChildren();get('decoded').textContent='Enter a finite number that fits the selected format.';
    get('stored').textContent='';return;
  }
  get('bits').innerHTML=[['Sign',r.sign],['Exponent',r.exponent],['Fraction',r.fraction]].map(([name,group])=>
    '<div><small>'+name+' · '+group.length+'</small><div>'+[...group].map(b=>'<b>'+b+'</b>').join('')+'</div></div>').join('');
  get('stored').textContent='Stored · '+r.stored.toPrecision(21);
  get('decoded').innerHTML='<math>'+(r.sign==='1'?'<mo>−</mo>':'')+'<mn>'+r.mantissa.toPrecision(17)+
    '</mn><mo>×</mo><msup><mn>2</mn><mn>'+r.e+'</mn></msup></math> · spacing in this exponent range '+compact(r.spacing);
}
get('format').onchange=get('decimal').oninput=bits;
for(const button of document.querySelectorAll('[data-value]')) button.onclick=()=>{
  get('decimal').value=button.dataset.value;bits();
};
bits();

function accumulate(){
  const n=num('n'),e=num('exponent'),width=num('width'),p=width===32?23:52;
  get('nOut').value=n;
  get('exponentOut').value=e;
  const result=increments(e,n,width);
  const x=k=>62+488*(k-p+4)/10,y=v=>230-180*v/128;
  let ink=label(62,23,'Recovered increment','start')+label(306,286,'Exponent e in starting value 2ᵉ');
  for(const v of [0,32,64,96,128]) ink+=label(54,y(v)+5,v,'end')+line(62,y(v),550,y(v),'var(--grid)');
  const points=grid(p-4,p+6,10).map(k=>[k,increments(k,n,width)]);
  for(const [k] of points) ink+=label(x(k),255,k);
  ink+=line(x(e),35,x(e),230,'currentColor','4 4');
  for(const [field,color,r] of [['grouped',teal,5],['running',orange,3]]){
    const pts=points.map(([k,v])=>[x(k),y(v[field])]);
    ink+=path(pts,color)+pts.map(q=>dot(...q,r,color)).join('');
  }
  get('sumPlot').innerHTML=ink;
  get('totals').textContent='Expected '+n+' · one at a time '+result.running+' · grouped '+result.grouped;
  get('gap').textContent='Spacing at 2^'+e+' · '+2**(e-p);
}
get('width').onchange=()=>{
  const p=num('width')===32?23:52;
  get('exponent').min=p-4;get('exponent').max=p+6;get('exponent').value=p+1;
  accumulate();
};
get('exponent').oninput=get('n').oninput=accumulate;
accumulate();

function cancellation(){
  const width=num('precision'),e=num('scale');
  const x=k=>68+480*(k-1)/9,y=err=>238-12*(Math.log10(Math.max(1e-16,err))+16);
  const rows=grid(1,10,9).map(k=>roots(10**k,width));
  const error=(row,field)=>Math.abs(row[field]-row.reference)/row.reference;
  let ink=label(68,22,'Relative error','start')+label(305,294,'Exponent k in B = 10ᵏ');
  for(let k=-16;k<=0;k+=4) ink+=label(58,y(10**k)+5,'1e'+k,'end')+line(68,y(10**k),548,y(10**k),'var(--grid)');
  for(let k=1;k<=10;k++) ink+=label(x(k),262,k);
  ink+=line(x(e),35,x(e),238,'currentColor','4 4');
  for(const [field,color] of [['direct',orange],['stable',teal]]){
    const pts=rows.map((row,i)=>[x(i+1),y(error(row,field))]);
    ink+=path(pts,color)+pts.map(q=>dot(...q,4,color)).join('');
  }
  get('errorPlot').innerHTML=ink;
  get('scaleOut').value=e;
  const row=rows[e-1];
  get('answers').innerHTML=[['Direct',row.direct],['Rearranged',row.stable],['Reference',row.reference]]
    .map(([title,v])=>'<div>'+title+'<strong>'+compact(v)+'</strong></div>').join('');
  get('loss').textContent='Direct relative error · '+compact(error(row,'direct')*100)+'%';
}
get('precision').onchange=get('scale').oninput=cancellation;
cancellation();
