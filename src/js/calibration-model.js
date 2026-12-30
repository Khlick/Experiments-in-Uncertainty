import {simulateFleet,fitFleet,scoreFleet} from './fleet-model.js';
import {average,brier} from './generalization-model.js';

export const adjust=(p,factor)=>factor*p/(1-p+factor*p);
export const trainingRate=rows=>average(rows.filter(r=>r.period==='train').map(r=>r.fault));

export function bins(rows,width,offset,factor){
  const edges=[0];
  for(let i=offset||width;i<100;i+=width)edges.push(i/100);
  edges.push(1);
  const groups=edges.slice(1).map((high,i)=>({low:edges[i],high,n:0,total:0,hits:0}));
  for(const r of rows){
    const p=adjust(r.score,factor);
    const g=groups.find(g=>p<g.high)||groups.at(-1);
    g.n++;
    g.total+=p;
    if(r.fault)g.hits++;
  }
  return groups.map(g=>({...g,mean:g.n?g.total/g.n:null,rate:g.n?g.hits/g.n:null}));
}

// Both strategies see identical validation shifts. Each baseline uses only
// the training period available to that strategy.
export function replicate(seed,frozen,rate){
  const records=simulateFleet({seed});
  const later=records.filter(r=>r.period==='validation');
  function compare(model,base){
    const constant=brier(later,()=>base);
    const sensor=brier(later,r=>scoreFleet(model,r));
    return {constant,sensor,gain:constant-sensor};
  }
  return {fixed:compare(frozen,rate),refit:compare(fitFleet(records),trainingRate(records))};
}
