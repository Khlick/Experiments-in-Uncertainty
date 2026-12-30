import {sequence} from './sequence.js';

export const fleetSeed=3040;
export const fleetCredit='Data · Simulated instrument fleet, 60 devices at three sites over 120 days. Each score estimates the chance of a fault during the next shift.';
export const policy=Object.freeze({threshold:.1,capacity:4,reviewCost:1,missCost:10});
const logistic=x=>1/(1+Math.exp(-x));
const freezeRows=rows=>Object.freeze(rows.map(row=>Object.freeze(row)));

function period(day,newDevice){
  if(newDevice)return day>=97?'unseen':'reserved';
  if(day<=70)return 'train';
  if(day===71||day===96)return 'gap';
  return day<=95?'validation':'future';
}

// One decision per device at 08:00 UTC. Timestamps are hours since day 1 midnight.
// The reference scenario uses the same random streams with independent 5% faults.
export function simulateFleet({seed=fleetSeed,reference=false}={}){
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw RangeError('Use a 32-bit unsigned seed');
  const random=sequence(seed);
  const normal=()=>Math.sqrt(-2*Math.log(1-random()))*Math.cos(2*Math.PI*random());
  const devices=Array.from({length:60},(_,i)=>({
    device:'D'+String(i+1).padStart(2,'0'),site:'ABC'[Math.floor(i/20)],
    heldOut:i%5===4,bias:normal(),state:normal()
  }));
  const records=[];
  for(let day=1;day<=120;day++){
    const disturbance=Array.from('ABC',()=>random()<.06);
    for(const d of devices){
      const {device,site}=d;
      const event=!reference&&disturbance['ABC'.indexOf(site)];
      const drift=reference?0:.8*(day-1)/119;
      const innovation=normal();
      d.state=reference?innovation:.8*d.state+.6*innovation;
      const load=d.state+(reference?0:.5*d.bias)+Number(event)*1.6;
      const temperature=2*load+normal()+drift;
      const vibration=.6*load+.7*normal();
      const risk=reference ? .05 : logistic(-4+1.05*load+.55*drift);
      const cutoff=24*(day-1)+8;
      records.push({
        id:device+'-'+day,device,site,day,period:period(day,d.heldOut),
        event:event?site+'-'+day:null,cutoff,temperature,vibration,
        labelAt:cutoff+24,fault:Number(random()<risk)
      });
    }
  }
  return freezeRows(records);
}

// Fit an intercept and two standardized slopes by full-batch gradient descent.
export function fitFleet(records){
  const train=records.filter(r=>r.period==='train');
  if(!train.length)throw RangeError('Missing training period');
  function scale(key){
    const mean=train.reduce((s,r)=>s+r[key],0)/train.length;
    const sd=Math.sqrt(train.reduce((s,r)=>s+(r[key]-mean)**2,0)/train.length);
    return Object.freeze({mean,sd:sd||1});
  }
  const t=scale('temperature'),v=scale('vibration');
  const inputs=train.map(r=>[(r.temperature-t.mean)/t.sd,(r.vibration-v.mean)/v.sd,r.fault]);
  let intercept=0,bT=0,bV=0;
  for(let iteration=0;iteration<400;iteration++){
    let sum=0,dt=0,dv=0;
    for(const [x,y,fault] of inputs){
      const error=logistic(intercept+bT*x+bV*y)-fault;
      sum+=error;dt+=error*x;dv+=error*y;
    }
    intercept-=sum/train.length;bT-=dt/train.length;bV-=dv/train.length;
  }
  return Object.freeze({t,v,intercept,bT,bV});
}

export function scoreFleet(model,row){
  const {t,v,intercept,bT,bV}=model;
  return logistic(intercept+bT*(row.temperature-t.mean)/t.sd+bV*(row.vibration-v.mean)/v.sd);
}

// Apply capacity separately each morning. Break exact ties by device identifier.
export function reviewQueue(rows,{threshold=policy.threshold,capacity=policy.capacity}={}){
  if(!Number.isFinite(threshold)||threshold<0||threshold>1||!Number.isInteger(capacity)||capacity<0)
    throw RangeError('Invalid inspection policy');
  const eligible=rows.filter(r=>r.score>=threshold).sort((a,b)=>
    a.day-b.day||b.score-a.score||a.device.localeCompare(b.device));
  let day,used;
  const selected=new Set();
  for(const r of eligible){
    if(r.day!==day){day=r.day;used=0;}
    if(used<capacity){selected.add(r.id);used++;}
  }
  return freezeRows(rows.map(r=>({...r,flagged:r.score>=threshold,review:selected.has(r.id)})));
}

export function fleetExperiment(options){
  const records=simulateFleet(options);
  const model=fitFleet(records);
  const outcomes=new Map(records.map(r=>[r.id,r]));
  const tables={};
  for(const name of ['train','validation','future','unseen']){
    tables[name]=freezeRows(records.filter(r=>r.period===name).map(r=>({
      id:r.id,day:r.day,device:r.device,site:r.site,cutoff:r.cutoff,
      temperature:r.temperature,vibration:r.vibration,score:scoreFleet(model,r)
    })));
  }
  // Evaluation is an explicit reveal. Event IDs and fault labels never enter the score table.
  function decide(name,settings={}){
    if(!Object.hasOwn(tables,name))throw RangeError('Unknown evaluation period');
    return reviewQueue(tables[name],{capacity:name==='unseen'?1:policy.capacity,...settings});
  }
  function evaluate(name,settings){
    const queue=decide(name,settings);
    let hit=0,miss=0,extra=0,clear=0;
    const rows=freezeRows(queue.map(r=>{
      const {fault,event,labelAt}=outcomes.get(r.id);
      if(fault){if(r.review)hit++;else miss++;}
      else if(r.review)extra++;else clear++;
      return {...r,fault,event,labelAt};
    }));
    return Object.freeze({rows,hit,miss,extra,clear,cost:(hit+extra)*policy.reviewCost+miss*policy.missCost});
  }
  return Object.freeze({model,tables:Object.freeze(tables),decide,evaluate});
}
