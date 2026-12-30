import {simulateFleet,scoreFleet} from './fleet-model.js';
import {sequence} from './sequence.js';

export function baseline(rows){
  const mean=f=>rows.reduce((sum,r)=>sum+f(r),0)/rows.length;
  const x=mean(r=>r.temperature),y=mean(r=>r.vibration);
  const a=mean(r=>(r.temperature-x)**2),b=mean(r=>(r.vibration-y)**2);
  const c=mean(r=>(r.temperature-x)*(r.vibration-y));
  function distance(t,v,joint){
    if(!joint)return a?Math.abs(t-x)/Math.sqrt(a):null;
    if(a*b-c*c<=1e-10*a*b)return null;
    const u=t-x,w=v-y;
    return Math.sqrt((b*u*u-2*c*u*w+a*w*w)/(a*b-c*c));
  }
  return {x,y,a,b,c,distance};
}

// An observable ticket identifies repeated reports, never the hidden label.
export const tickets=[
  {id:'A',start:0,first:1,count:4,fault:true},
  {id:'B',first:2,count:1,fault:false},
  {id:'C',start:2,first:4,count:2,fault:true},
  {id:'D',first:6,count:1,fault:false},
  {id:'E',start:5,first:8,count:1,fault:true}
];
export function pool(copies,limit,merge,reveal){
  const reports=tickets.flatMap(t=>Array.from({length:t.count*(t.id==='A'?copies:1)},(_,i)=>({
    id:t.id,time:t.first+i/(t.id==='A'?copies:1)
  }))).sort((a,b)=>a.time-b.time||a.id.localeCompare(b.id));
  const seen=new Set();
  let used=0;
  for(const r of reports){
    r.review=used<limit&&(!merge||!seen.has(r.id));
    if(r.review){used++;seen.add(r.id);}
  }
  if(!reveal)return {reports,used};
  const events=tickets.filter(t=>t.fault);
  const hits=reports.filter(r=>r.review&&events.some(t=>t.id===r.id)).length;
  const lags=events.map(t=>{
    const first=reports.find(r=>r.review&&r.id===t.id);
    return first?first.time-t.start:null;
  });
  return {reports,used,hits,precision:used?hits/used:null,lags,covered:lags.filter(v=>v!==null).length};
}

// Reinterpret the two sensor deviations as abstract telemetry indices.
// One case per device-day. Draw audits and additional events separately.
export function history(seed,model){
  const audit=sequence(seed+100000),extra=sequence(seed+200000);
  return simulateFleet({seed}).filter(r=>r.period==='validation').map(r=>({
    day:r.day,device:r.device,site:r.site,score:scoreFleet(model,r),
    signal:r.temperature,fault:r.fault,lot:audit(),shock:extra()
  }));
}

export function evaluate(rows,{policy,slots,drift,missCost},view='full'){
  const days=new Map();
  for(const r of rows){
    const changed=r.day>=84;
    const blind=changed&&drift==='blind'&&r.site==='A';
    const extra=changed&&drift==='rise'&&r.shock<.06;
    const score=blind?null:r.score;
    const abstain=policy==='assist'&&(blind||(score>=.07&&score<.13));
    const item={device:r.device,day:r.day,score,abstain,lot:r.lot,
      signal:blind?null:r.signal,truth:Boolean(r.fault||extra)};
    if(!days.has(r.day))days.set(r.day,[]);
    days.get(r.day).push(item);
  }
  let reviews=0,hits=0,missed=0,unknown=0,abstentions=0,handled=0;
  const decisions=[];
  for(const batch of days.values()){
    const rule=policy==='rule';
    const key=r=>rule?r.signal:r.score;
    batch.sort((a,b)=>(key(b)??-Infinity)-(key(a)??-Infinity)||a.device.localeCompare(b.device));
    let queue=batch.filter(r=>key(r)!==null&&key(r)>=(rule?3:.10)&&!r.abstain).slice(0,slots);
    if(policy==='audit'&&slots){
      queue=queue.slice(0,slots-1);
      queue.push(batch.filter(r=>!queue.includes(r)).sort((a,b)=>a.lot-b.lot)[0]);
    }
    if(policy==='assist')queue.push(...batch.filter(r=>r.abstain).slice(0,slots-queue.length));
    for(const r of batch){
      const review=queue.includes(r);
      const known=view==='full'||(view==='reviewed'&&review);
      if(review)reviews++;
      if(r.abstain){abstentions++;if(review)handled++;}
      if(!known)unknown++;
      else if(r.truth){if(review)hits++;else missed++;}
      decisions.push({device:r.device,day:r.day,review,score:r.score,signal:r.signal,
        abstain:r.abstain,fault:known?r.truth:null});
    }
  }
  return {decisions,reviews,unknown,abstentions,handled,hits:view==='pending'?null:hits,
    extra:view==='pending'?null:reviews-hits,missed:unknown?null:missed,
    cost:unknown?null:reviews+missed*missCost};
}
