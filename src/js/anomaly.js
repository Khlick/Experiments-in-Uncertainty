import {get,axes,num,listen} from './study-ui.js';
import {teal,orange,line,label,dot,path,grid} from './plot.js';
import {simulateFleet} from './fleet-model.js';
import {baseline,pool} from './review-model.js?v=10';
import {shortcuts} from './review-ui.js';

const fleet=simulateFleet().filter(r=>r.period==='train');
const own=fleet.filter(r=>r.device==='D22');
const probes={
  warm:[6,1.8,'A heavy production load raised both readings. The machine completed the shift normally.'],
  quiet:[6,-1,'The motor had just stopped for a scheduled break. The housing stayed warm while vibration dropped. No shutdown fault occurred.'],
  offset:[10,1.8,'A replacement sensor reports 4 °C higher than the old one. The load and actual temperature are unchanged from the heavy production shift.']
};
let open=false,shown=false;
function draw(){
  const mode=get('base').value,rotated=mode==='axes',joint=rotated||mode==='joint',limit=num('limit');
  const rows=mode==='fleet'?fleet:own;
  const {x,y,ink}=axes([-12,12],[-5,5],'Vibration deviation (mm/s)','Temperature deviation (°C)');
  const ref=baseline(rows);
  const [t,v,note]=probes[get('probe').value];
  const distance=ref.distance(t,v,joint);
  let marks='<g opacity="'+(rows===own ? .8 : .22)+'">'+rows.map(r=>dot(x(r.temperature),y(r.vibration),rows===own?3:1.6,teal)).join('')+'</g>';
  if(joint){
    const {a,b,c}=ref;
    marks+=path(grid(0,2*Math.PI,120).map(theta=>{
      const u=limit*Math.cos(theta),w=limit*Math.sin(theta);
      return [x(ref.x+Math.sqrt(a)*u),y(ref.y+c*u/Math.sqrt(a)+Math.sqrt(b-c*c/a)*w)];
    }),orange);
  }else for(const sign of [-1,1]){
    const edge=x(ref.x+sign*limit*Math.sqrt(ref.a));
    marks+=line(edge,40,edge,245,orange,'5 3');
  }
  get('cloud').innerHTML=ink+'<defs><clipPath id="plotBox"><rect x="66" y="40" width="390" height="205"/></clipPath></defs><g clip-path="url(#plotBox)">'+marks+'</g>'+
    `<circle cx="${x(t)}" cy="${y(v)}" r="8" fill="var(--paper)" stroke="${orange}" stroke-width="3"/>`+dot(x(t),y(v),3,orange);
  get('directions').textContent='';
  if(rotated){
    const X=n=>240+29*n,Y=n=>153-29*n;
    const [a,b]=ref.components(t,v);
    let plot=label(240,19,'Mismatch (SD)')+label(240,304,'Shared movement (SD)');
    for(let i=-4;i<=4;i+=2){
      const color=i?'var(--grid)':'currentColor';
      plot+=line(X(-4),Y(i),X(4),Y(i),color)+line(X(i),Y(-4),X(i),Y(4),color)
        +label(X(i),285,i)+label(112,Y(i)+5,i,'end');
    }
    for(const row of rows){
      const [u,w]=ref.components(row.temperature,row.vibration);
      plot+=dot(X(u),Y(w),3,teal);
    }
    get('cloud').innerHTML=plot+
      '<circle cx="240" cy="153" r="'+29*limit+'" stroke="'+orange+'" stroke-width="2" fill="none"/>'+
      line(X(a),Y(b),X(a),Y(0),orange,'4 3')+line(X(a),Y(b),X(0),Y(b),orange,'4 3')+
      dot(X(a),Y(b),8,orange)+dot(X(a),Y(b),4,'var(--paper)');
    get('directions').textContent='Shared movement '+a.toFixed(2)+' SD · Mismatch '+b.toFixed(2)+' SD';
  }
  get('cloud').setAttribute('aria-label',rotated?'Shared movement and mismatch in standard deviations with a circular distance limit':'Temperature and vibration deviations with a reference boundary');
  get('alarm').textContent=distance===null?'Distance undefined':(distance>limit?'Flagged':'Within limit')+' · distance '+distance.toFixed(2);
  get('reading').textContent='Temperature +'+t+' °C · Vibration '+(v>0?'+':'')+v+' mm/s. Reference · '+rows.length+' readings, mean temperature deviation '+ref.x.toFixed(2)+' °C.';
  get('log').textContent=open?'Close operating log':'Open operating log';
  get('context').textContent=open?note:'What operating condition could explain this combination?';
}
function timeline(){
  const result=pool(num('copies'),num('slots'),get('merge').checked,shown);
  const x=m=>60+m*44,y=id=>54+(id.charCodeAt(0)-65)*43;
  let plot=label(60,20,'Ticket','start')+label(256,300,'Minutes since logging began');
  for(const id of 'ABCDE')plot+=label(36,y(id)+5,id)+line(x(0),y(id),x(9),y(id),'var(--grid)');
  for(let i=0;i<=9;i++)plot+=label(x(i),273,i);
  for(const r of result.reports)plot+=`<circle cx="${x(r.time)}" cy="${y(r.id)}" r="4.4" fill="${r.review?teal:'none'}" stroke="${teal}" stroke-width="1.5"/>`;
  if(shown)for(const [id,start] of [['A',0],['C',2],['E',5]])plot+=line(x(start),y(id)-12,x(start),y(id)+12,orange).replace('<line','<line stroke-width="3"');
  get('timeline').innerHTML=plot;
  get('volume').textContent=result.reports.length+' messages · '+result.used+' checked';
  get('reveal').textContent=shown?'Hide register':'Reveal register';
  get('counts').textContent=shown?'Alert precision '+(result.used?result.hits+'/'+result.used+' ('+(result.precision*100).toFixed(1)+'%)':'undefined')+' · Event coverage '+result.covered+'/3.':'Outcomes available the following morning.';
  get('times').textContent=shown?'Detection delay · '+result.lags.map((v,i)=>'ACE'[i]+' '+(v===null?'missed':v+' min')).join(' · '):'Checked tickets · '+(result.reports.filter(r=>r.review).map(r=>r.id).join(', ')||'none');
}
function setup(name){
  if(['queue','fast','merge','complete'].includes(name)){
    shown=name!=='queue';
    get('copies').value=shown?4:1;
    get('merge').checked=name==='merge'||name==='complete';
    get('slots').value=get('slotsOut').value=name==='complete'?5:4;
    timeline();
    return 'copies';
  }
  open=false;
  const rotated=name==='together'||name==='apart';
  if(rotated)name=name==='apart'?'quiet':'warm';
  get('base').value=rotated?'axes':['fleet','local'].includes(name)?name:'joint';
  get('probe').value=Object.hasOwn(probes,name)?name:'warm';
  get('limit').value=get('limitOut').value=2;
  draw();
  return 'base';
}
listen('base probe limit',draw);
listen('copies slots merge',timeline);
get('log').onclick=()=>{open=!open;draw();};
get('reveal').onclick=()=>{shown=!shown;timeline();};
get('reset').onclick=()=>setup('fleet');
get('restart').onclick=()=>setup('queue');
shortcuts(setup);
draw();
timeline();
