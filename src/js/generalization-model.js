import {sequence} from './sequence.js';
import {fit,response,mse} from './study-model.js';
import {fitFleet,scoreFleet} from './fleet-model.js';

export function readings(seed){
  const random=sequence(seed);
  function sweep(){
    return Array.from({length:25},(_,i)=>{
      const x=(i+.5)*.4;
      const noise=Math.sqrt(-2*Math.log(1-random()))*Math.cos(2*Math.PI*random());
      return [x,response(x)+noise];
    });
  }
  return {train:sweep(),later:sweep()};
}
export const average=a=>a.reduce((s,v)=>s+v,0)/a.length;
export function compare({train,later},degree){
  const mean=average(train.map(p=>p[1]));
  const {at}=fit(train,degree);
  const error=data=>Math.sqrt(mse(data,at));
  return {at,mean,train:error(train),later:error(later),baseline:Math.sqrt(mse(later,()=>mean))};
}

export function partition(records,mode){
  const pool=records.filter(r=>['train','validation'].includes(r.period));
  const random=sequence(3040);
  const devices=[...new Set(pool.map(r=>r.device))].filter((_,i)=>i%4===3);
  const train=[],test=[];
  for(const r of pool){
    const hold=mode==='random'?random()<.25:mode==='devices'?devices.includes(r.device):r.period==='validation';
    if(hold)test.push(r);
    else train.push({...r,period:'train'});
  }
  return {train,test};
}
export const brier=(rows,predict)=>average(rows.map(r=>(predict(r)-r.fault)**2));
export function evaluateSplit(records,mode){
  const {train,test}=partition(records,mode);
  const model=fitFleet(train);
  const rate=average(train.map(r=>r.fault));
  const loss=predict=>brier(test,predict);
  // Deliberately invalid demonstration, isolated from both model and queue.
  const score=mode==='leak'?r=>r.fault:r=>scoreFleet(model,r);
  return {train,test,model,rate,baseline:loss(()=>rate),error:loss(score)};
}
