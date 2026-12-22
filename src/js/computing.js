import {showMath} from './math.js';
import {duration} from './step-motion.js';
import './expand.js';
import {playback} from './playback.js';
import {dot,line,label,path,teal,orange} from './plot.js';
import {deck,rank,traceDeck,windRecord,integrateWind} from './computing-model.js';

const get=id=>document.getElementById(id),num=id=>Number(get(id).value);
const results=(id,list)=>get(id).innerHTML=list.map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join('');
const f=v=>v.toFixed(2);

function windLab(data){
  let trace,first,last,reference;
  const x=t=>58+8.4*t,y=p=>248-.32*p;
  const show=playback('explore',step=>{
    const {i,area,energy}=trace[step],threshold=num('threshold');
    const active=data.slice(first,last+1),left=data[i-1],right=data[i];
    let ink=label(58,20,'Available power (W)','start')+label(310,304,'Time (s)');
    for(let p=0;p<=600;p+=150) ink+=line(58,y(p),562,y(p),'var(--grid)')+label(50,y(p)+5,p,'end');
    for(let t=0;t<=60;t+=10) ink+=label(x(t),272,t);
    ink+=path(data.map(r=>[x(r.t),y(r.p)]),'var(--muted)');
    if(step){
      const vertices=[[x(first),y(0)]];
      for(const r of trace.slice(1,step+1)){
        const a=data[r.i-1],b=data[r.i];
        vertices.push([x(a.t),y(a.p)],[x(b.t),y(get('bug').value==='repeat'?a.p:b.p)]);
      }
      vertices.push([x(i),y(0)]);
      ink+='<polygon points="'+vertices.join(' ')+'" fill="'+teal+'" opacity=".2"/>';
      ink+='<rect x="'+x(i-1)+'" y="32" width="8.4" height="216" fill="'+orange+'" opacity=".35"/>';
    }
    for(const r of active) ink+=dot(x(r.t),y(r.p),3,r.v>=threshold?teal:'var(--muted)');
    ink+=line(x(i),y(0),x(i),y(right.p),orange,'4 3')+dot(x(i),y(right.p),5,orange);
    get('power').innerHTML=ink;
    get('thresholdOut').value=threshold.toFixed(1)+' m/s';
    const count=active.filter(r=>r.v>=threshold).length;
    get('maskResult').textContent=count+' of '+active.length+' selected readings pass the mask.';
    const begin=Math.max(first,Math.min(last-4,i-2));
    get('records').innerHTML=data.slice(begin,Math.min(last+1,begin+5)).map(r=>
      '<tr class="'+(r.t===i?'now':step&&r.t===i-1?'before':'')+'">'+[r.t+1,r.t,f(r.v),f(r.p),r.v>=threshold?'Yes':'No'].map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('');
    const second=get('bug').value==='repeat'?left:right;
    if(step) showMath(get('trace'),'('+f(left.p)+' + '+f(second.p)+') / 2 × 1 s ≈ '+f(area)+' J');
    else get('trace').textContent='Initialize energy to 0 J. The first interval needs two readings.';
    results('windResults',[['Intervals used',step+' / '+(last-first)],['Energy',f(energy)+' J'],['Full slice reference',f(reference)+' J'],['Difference',f(energy-reference)+' J']]);
    get('cursor').value=step;
    get('cursorOut').value='Row '+(i+1);
  });
  function rebuild(){
    first=num('from')-1;last=num('to')-1;
    get('from').max=last;get('to').min=first+2;
    get('fromOut').value=first+1;get('toOut').value=last+1;
    trace=integrateWind(data,first,last,get('bug').value);
    reference=integrateWind(data,first,last,'none').at(-1).energy;
    get('cursor').max=trace.length-1;
    show(trace.length-1,1);
  }
  get('cursor').oninput=get('threshold').oninput=()=>show(trace.length-1,num('cursor'));
  get('from').oninput=get('to').oninput=get('bug').onchange=rebuild;
  rebuild();
}
fetch('src/data/wind_timeseries.csv').then(r=>r.text()).then(windRecord).then(windLab)
  .catch(()=>get('trace').textContent='Could not read the wind record. Check the CSV and reload.');

const cornerText=id=>['A','2','3','4','5','6','7','8','9','10','J','Q','K'][rank(id)]+'♠♥♦♣'[id%4];
const card=id=>'<span class="card suit'+id%4+'">'+cornerText(id)+'</span>';
const table=document.querySelector('.cardTable');
function face(id,match=false){
  const corner=cornerText(id);
  const suit=corner.slice(-1);
  return '<span data-card="'+id+'" class="face suit'+id%4+(match?' match':'')+'" aria-label="'+corner+'">'+
    '<b>'+corner+'</b><i>'+suit+'</i><b>'+corner+'</b></span>';
}
function positions(){
  return new Map([...table.querySelectorAll('[data-card]')].map(node=>[node.dataset.card,{node,box:node.getBoundingClientRect()}]));
}
function moveCards(before,action){
  const ms=duration(get('cards'));
  if(!ms) return;
  const after=positions(),origin=get('stock').getBoundingClientRect();
  for(const [id,{node,box}] of after){
    const from=before.get(id)?.box;
    if(!from){
      node.animate([{transform:'translateY(-6px)'},{transform:'none'}],ms);
      continue;
    }
    const dx=from.left-box.left,dy=from.top-box.top;
    if(dx||dy) node.animate([{transform:'translate('+dx+'px,'+dy+'px)',zIndex:10},{transform:'none',zIndex:10}],
      {duration:ms,easing:'cubic-bezier(.25,.7,.25,1)'});
  }
  if(!['Discard four','Collect in order'].includes(action)) return;
  const target=action==='Discard four'?get('waste').getBoundingClientRect():origin;
  const bounds=table.getBoundingClientRect();
  for(const [id,{node,box}] of before){
    if(after.has(id)) continue;
    node.removeAttribute('data-card');
    node.setAttribute('aria-hidden','true');
    node.style.cssText='position:absolute;z-index:12;left:'+(box.left-bounds.left)+'px;top:'+(box.top-bounds.top)+'px';
    table.append(node);
    const flight=node.animate([{}, {transform:'translate('+(target.left-box.left)+'px,'+(target.top-box.top)+'px)',opacity:0}],ms);
    flight.onfinish=()=>node.remove();
  }
}
let states,total,previous;
const showCards=playback('cards',i=>{
  const s=states[i],before=positions();
  const tops=s.piles.filter(p=>p.length).map(p=>rank(p.at(-1)));
  get('stock').innerHTML=s.stock.slice(0,4).map(id=>face(id)).join('')||'Empty';
  get('stacks').innerHTML=s.piles.map((p,j)=>'<div><small>Pile '+(j+1)+' · '+p.length+'</small>'+
    '<div class="pile">'+p.slice(-5).map(id=>face(id,id===p.at(-1)&&tops.filter(r=>r===rank(id)).length>1)).join('')+'</div></div>').join('');
  const last=states.slice(0,i).findLast(row=>row.next==='Discard four');
  get('waste').innerHTML=last?face(last.piles[0].at(-1)):'–';
  if(Math.abs(previous-i)===1) moveCards(before,i>previous?s.action:'Reverse');
  previous=i;
  const held=s.piles.flat().length;
  results('cardResults',[['Round',s.round],['In deck',s.stock.length],['In piles',held],['Discarded',total-held-s.stock.length]]);
  get('action').textContent='Move '+i+' · '+s.action;
  get('pending').textContent=i===states.length-1?s.next:'Next · '+s.next;
  get('move').value=i;
  get('moveOut').value=i;
  get('rounds').innerHTML=states.slice(0,i+1).filter(r=>r.action==='Start'||r.action==='Collect in order').slice(-5)
    .map(r=>'<div class="'+(s.first===r.round||r.first?'repeat':'')+'">Round '+r.round+' · '+r.stock.map(card).join('')+'</div>').join('');
});
function setup(){
  const [ranks,seed]=get('deal').value.split(',').map(Number);
  previous=null;
  total=ranks*4;
  states=traceDeck(deck(ranks,seed));
  get('move').max=states.length-1;
  showCards(states.length-1,1);
}
get('move').oninput=()=>showCards(states.length-1,num('move'));
get('deal').onchange=setup;
setup();
