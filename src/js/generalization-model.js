import {sequence} from './sequence.js';
import {fit,response,mse} from './study-model.js';
import {fitFleet,scoreFleet} from './fleet-model.js';

export function readings(seed,n=25,sd=1){
  const random=sequence(seed);
  function sweep(){
    return Array.from({length:n},(_,i)=>{
      const x=(i+.5)*(10/n);
      const noise=Math.sqrt(-2*Math.log(1-random()))*Math.cos(2*Math.PI*random());
      return [x,response(x)+sd*noise];
    });
  }
  return {train:sweep(),later:sweep()};
}
export const average=a=>a.reduce((s,v)=>s+v,0)/a.length;

export function repeatedFits(seed,degree,n,sd,count){
  return Array.from({length:count},(_,i)=>fit(readings(seed+i,n,sd).train,degree).at);
}

// Take a uniform draw from the displayed fits and an independent new reading.
export function components(curves,x,sd){
  const values=curves.map(f=>f(x));
  const center=average(values);
  const bias2=(center-response(x))**2;
  const variance=average(values.map(v=>(v-center)**2));
  const noise=sd**2;
  return {center,bias2,variance,noise,total:bias2+variance+noise};
}

// Ten of each species. The classifier sees only the background.
export function backgrounds(training,testing){
  const predictDog=grass=>training===5 || grass===(training>5);
  function batch(k){
    return Array.from({length:20},(_,i)=>{
      const dog=i<10,grass=dog?i<k:i-10>=k;
      return {dog,grass,correct:dog===predictDog(grass)};
    });
  }
  return {train:batch(training),test:batch(testing),grassDog:predictDog(true),tileDog:predictDog(false)};
}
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
