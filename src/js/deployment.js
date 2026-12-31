import {get,num,listen,axes} from './study-ui.js';
import {dot,line,label,orange,teal} from './plot.js';
import {fleetExperiment,fleetSeed} from './fleet-model.js';
import {evaluate,history,monitor} from './review-model.js?v=10';
import {shortcuts} from './review-ui.js';

const {model}=fleetExperiment();
const records=history(fleetSeed,model);
const devices=records.slice(0,48).map(r=>r.device);
for(const id of devices)get('device').add(new Option(id,id));
const choice=id=>get(id).selectedOptions[0].text;
const settings=()=>({error:num('error')/100,slots:num('slots'),missCost:num('loss'),drift:get('drift').value,policy:get('policy').value});
let reference,candidate,revision=0,interval='';
function roster(){
  let plot='';
  for(const [i,batch] of [reference,candidate].entries()){
    const y=24+121*i;
    plot+=label(20,y,i?choice('policy'):'Existing rule','start');
    for(const [j,id] of devices.entries()){
      const x=56+26*(j%16),top=y+10+27*Math.floor(j/16);
      if(j%16===0)plot+=label(30,top+16,'ABC'[j/16]);
      const r=batch.decisions.find(a=>a.day===num('day')&&a.device===id);
      const border=r.abstain?'var(--crest)':'var(--line)';
      plot+=`<rect x="${x}" y="${top}" width="20" height="20" rx="3" fill="${r.review?teal:'var(--panel)'}" stroke="${border}" stroke-width="${r.abstain?3:1}"/>`;
      if(r.score===null)plot+=line(x,top+20,x+20,top);
      if(r.fault)plot+=dot(x+10,top+10,5,orange);
      if(r.overlooked)plot+=line(x+4,top+4,x+16,top+16);
      if(id===get('device').value)plot+=`<rect x="${x-2}" y="${top-2}" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"/>`;
      plot+=`<rect data-device="${id}" x="${x}" y="${top}" width="20" height="20" fill="transparent"><title>${id}</title></rect>`;
    }
  }
  get('roster').innerHTML=plot;
  const pick=b=>b.decisions.find(r=>r.device===get('device').value&&r.day===num('day'));
  const r=pick(candidate);
  const action=a=>a.review?'review':'skip';
  const outcome=a=>a.fault===null?'unknown':a.overlooked?'incident overlooked':a.fault?'incident':'clear';
  get('record').textContent=r.device+' · '+(r.score===null?'Missing readings':'Index '+r.signal.toFixed(2)+' · Score '+(100*r.score).toFixed(1)+'%')+
    ' · Existing '+action(pick(reference))+' ('+outcome(pick(reference))+') · Candidate '+(r.abstain?'deferred, ':'')+action(r)+' ('+outcome(r)+')';
}
get('roster').onclick=e=>{
  if(e.target.dataset.device){get('device').value=e.target.dataset.device;roster();}
};
function watch(){
  const blocks=monitor(candidate.decisions);
  const top=Math.max(16,...blocks.map(b=>Math.ceil(Math.max(b.expected,b.actual)*25)*4));
  const {x,y,ink}=axes([0,24],[0,top],'Incident rate (%)','Mornings since start');
  let plot=ink+line(x(12),40,x(12),245,'currentColor','4 4');
  const rate=p=>(100*p).toFixed(1)+'%';
  get('windows').innerHTML=blocks.map((b,i)=>{
    const mid=x(i*6+3);
    if(b.n){
      plot+=line(mid,y(100*b.expected),mid,y(100*b.actual))+
        dot(mid,y(100*b.expected),7,teal)+dot(mid,y(100*b.actual),4,orange);
    }
    return '<p>Days '+b.start+'–'+(b.start+5)+' · '+b.n+' matched'+
      (b.n?' · '+rate(b.expected)+' forecast, '+rate(b.actual)+' observed':'')+
      (b.missing?' · '+b.missing+' missing scores':'')+'</p>';
  }).join('');
  get('monitor').innerHTML=plot;
  get('feed').value=get('drift').value;
  get('labels').value=get('view').value;
  get('scope').textContent=choice('policy')+' · '+num('slots')+' slots per morning · '+
    (get('view').value==='reviewed'?'Only reviewed cases can contribute.':get('view').value==='pending'?'Waiting for the register.':'All scored cases can contribute.');
}
function memo(){
  get('note').textContent=choice('decision')+'. Evaluate '+get('scenario').textContent+
    ' Population · 48 monitored devices across three sites for 24 mornings. One unit per review. '+
    (candidate.cost===null?'Total cost unknown until independent outcomes arrive. ':
    'Observed cost · '+candidate.cost+' versus '+reference.cost+' under the existing rule. ')+
    'Candidate evidence · '+candidate.reviews+' reviews, '+candidate.unknown+' unknown outcomes, '+
    candidate.decisions.filter(r=>r.score===null).length+' missing scores. '+
    (candidate.missed===null?'':candidate.missed+' misses including '+candidate.overlooked+' overlooked in review, versus '+reference.missed+' misses under the existing rule. ')+
    (candidate.abstentions?(candidate.abstentions-candidate.handled)+' deferrals left unchecked. ':'')+
    (interval||candidate.cost===null?'Simulation requires complete outcomes.':'Simulation range pending.')+' Monitor missed incidents and reporting gaps by site. Pause on a lost feed or if audited cost exceeds the existing rule over the next 24 mornings.';
}
function clear(){
  revision++;
  interval='';
  get('simulate').disabled=candidate.cost===null;
  get('costs').innerHTML=label(240,144,'Candidate cost − existing cost')+label(240,172,'← lower cost      higher cost →');
  get('range').textContent=candidate.cost===null?'Select the complete next-day register above to compare costs.':'Compare 100 fleets using the settings above.';
  memo();
}
function render(){
  const s=settings(),view=get('view').value;
  reference=evaluate(records,{...s,policy:'rule'},view);
  candidate=evaluate(records,s,view);
  roster();
  watch();
  const fields={reviews:'Investigations',extra:'Reviews without incident',overlooked:'Overlooked in review',missed:'All missed incidents',cost:'Total cost'};
  get('totals').innerHTML='<table><tr><th>Measure</th><th>Existing</th><th>Candidate</th></tr>'+
    Object.entries(fields).map(([k,title])=>`<tr><td>${title}</td><td>${reference[k]??'—'}</td><td>${candidate[k]??'—'}</td></tr>`).join('')+'</table>'+
    (s.policy==='assist'?'<p>'+candidate.handled+' of '+candidate.abstentions+' deferrals received human review.</p>':'')+
    (candidate.unknown?'<p>Unknown outcomes in candidate log · '+candidate.unknown+'</p>':
    '<p>Incidents per 576 cases · '+[true,false].map(first=>candidate.decisions.filter(r=>r.fault&&(r.day<84)===first).length).join(' before day 84, ')+' afterward.</p>');
  get('scenario').textContent=choice('policy')+' · '+s.slots+' slots per day · '+s.missCost+' units per miss · '+num('error')+'% reviewer miss chance · '+choice('drift')+'.';
  clear();
}
function distribution(values){
  const sorted=values.slice().sort((a,b)=>a-b);
  const step=Math.max(1,Math.ceil((Math.max(0,sorted.at(-1))-Math.min(0,sorted[0]))/18));
  const lo=Math.floor(Math.min(0,sorted[0])/step)*step-step;
  const bins=Array(22).fill(0);
  for(const value of values)bins[Math.floor((value-lo)/step)]++;
  const {x,y,ink}=axes([lo,lo+step*bins.length],[0,Math.ceil(Math.max(...bins)/4)*4],'Fleets','Change in cost (units)');
  get('costs').innerHTML=ink+bins.map((n,i)=>{
    const v=lo+i*step;
    return `<rect x="${x(v)}" y="${y(n)}" width="${x(v+step)-x(v)-1}" height="${y(0)-y(n)}" fill="${v<0?teal:orange}"><title>${n} fleets from ${v} to under ${v+step}</title></rect>`;
  }).join('')+line(x(0),40,x(0),245,'currentColor','4 3');
  const quantile=p=>{
    const j=99*p,i=Math.floor(j);
    return (sorted[i]+(j-i)*(sorted[i+1]-sorted[i])).toFixed(1);
  };
  interval='Central 90% simulation range for cost change · '+quantile(.05)+' to '+quantile(.95)+' units. Candidate cheaper in '+sorted.filter(v=>v<0).length+' of 100 fleets.';
  get('range').textContent=interval;
  memo();
}
get('simulate').onclick=async()=>{
  const token=++revision,s=settings(),values=[];
  get('simulate').disabled=true;
  for(let i=1;i<=100;i++){
    if(i%4===0){
      get('range').textContent='Comparing fleet '+i+' of 100';
      await new Promise(requestAnimationFrame);
      if(token!==revision)return;
    }
    const sample=history(fleetSeed+i,model);
    values.push(evaluate(sample,s).cost-evaluate(sample,{...s,policy:'rule'}).cost);
  }
  distribution(values);
  get('simulate').disabled=false;
};
function preset(name){
  get('device').value=name==='blind'?'D01':'D29';
  get('day').value=get('dayOut').value=87;
  get('slots').value=get('slotsOut').value=name==='staff'?10:4;
  get('error').value=get('errorOut').value=['staff','fallible'].includes(name)?25:0;
  get('loss').value=get('lossOut').value=10;
  get('policy').value=['assist','blind','staff','fallible'].includes(name)?'assist':name==='audit'?'audit':'model';
  get('drift').value=['blind','rise'].includes(name)?name:'none';
  get('view').value=name==='reset'?'pending':name==='partial'?'reviewed':'full';
  render();
  return 'policy';
}
listen('policy slots loss drift view error',render);
get('feed').onchange=()=>{get('drift').value=get('feed').value;render();};
get('labels').onchange=()=>{get('view').value=get('labels').value;render();};
shortcuts(name=>{
  preset(name==='selective'?'rise':name);
  if(name==='selective'){get('view').value='reviewed';render();}
  return 'feed';
},'watch');
listen('day device',roster);
get('decision').onchange=memo;
get('clear').onclick=clear;
get('restore').onclick=()=>preset('full');
get('reset').onclick=()=>preset('reset');
shortcuts(preset);
preset('reset');
