import {reviewQueue} from './fleet-model.js';
import {fleetScores} from './fleet-ensemble.js';

export function costRule(rows,miss,capacity,falseOnly){
  const threshold=1/(miss+Number(falseOnly));
  const queue=reviewQueue(rows,{threshold,capacity});
  const {hit,extra,miss:missed}=summarize(queue);
  const billed=falseOnly?extra:hit+extra;
  return {threshold,billed,inspected:hit+extra,missed,total:billed+missed*miss,
    waiting:queue.filter(r=>r.flagged&&!r.review).length};
}

export const rank=(a,b)=>b.score-a.score||a.device.localeCompare(b.device)||a.day-b.day;
export function summarize(rows){
  const n={hit:0,extra:0,miss:0,clear:0,blocked:0};
  for(const r of rows){
    n[group(r)]++;
    if(r.fault&&r.flagged&&!r.review)n.blocked++;
  }
  return {...n,...ratios(n.hit,n.hit+n.extra,n.hit+n.miss)};
}
const ratios=(hits,reviews,faults)=>({
  precision:reviews?hits/reviews:null,
  recall:faults?hits/faults:null
});
export function group(r){
  return r.review?(r.fault?'hit':'extra'):(r.fault?'miss':'clear');
}

// Each day's top slots are fixed by rank. Sweeping the threshold only
// removes rows from this set. Admit equal scores together across days.
export function frontier(rows,capacity){
  const eligible=reviewQueue(rows,{threshold:0,capacity}).filter(r=>r.review).sort(rank);
  const faults=rows.filter(r=>r.fault).length;
  const points=[];
  let hits=0;
  eligible.forEach((r,i)=>{
    hits+=r.fault;
    if(eligible[i+1]?.score!==r.score){
      points.push({threshold:r.score,...ratios(hits,i+1,faults)});
    }
  });
  return points;
}

// Fixed teaching splits in physical units. Only the leaf rates are estimated.
export function leaf(row,method){
  if(method==='temperature')return Number(row.temperature>=3);
  if(method==='tree')return 2*Number(row.temperature>=3)+Number(row.vibration>=1);
  throw RangeError('Unknown rule');
}
export function fitRates(training,method){
  const counts=Array.from({length:method==='tree'?4:2},()=>({n:0,faults:0}));
  for(const r of training){
    const bin=counts[leaf(r,method)];
    bin.n++;bin.faults+=r.fault;
  }
  return counts.map(({n,faults})=>{
    if(!n)throw RangeError('No training examples for this leaf');
    return faults/n;
  });
}

export function classifiers(fleet){
  const tables={logistic:fleet.tables.validation};
  const training=fleet.evaluate('train').rows;
  const rates={};
  for(const method of ['temperature','tree']){
    rates[method]=fitRates(training,method);
    tables[method]=fleet.tables.validation.map(r=>({...r,score:rates[method][leaf(r,method)]}));
  }
  let labels;
  return {rates,decide(method,settings,reveal){
    if(method==='bag'||method==='forest')tables[method]??=fleetScores(training,tables.logistic,method);
    const queue=reviewQueue(tables[method],settings);
    if(!reveal)return queue;
    labels??=new Map(fleet.evaluate('validation').rows.map(r=>[r.id,r.fault]));
    return queue.map(r=>({...r,fault:labels.get(r.id)}));
  }};
}
