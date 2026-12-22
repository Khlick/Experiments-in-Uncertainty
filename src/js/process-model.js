import {normal} from './sampling.js';

export const hours=120, size=48;
export function sensors(){
  return Array.from({length:size},()=>({
    offset:Math.random()<.5?-.6:.6,
    noise:Array.from({length:hours+1},()=>.2*normal())
  }));
}
export const expected=(mode,t)=>mode==='drift'?(t-60)/100:0;
const mean=a=>a.reduce((sum,v)=>sum+v,0)/a.length;

export function measure(bank,mode,index,hour){
  const value=(s,t)=>s.noise[t]+expected(mode,t)+(mode==='offset'?s.offset:0);
  const trace=bank[index].noise.map((_,t)=>value(bank[index],t));
  const snapshot=bank.map(s=>value(s,hour));
  return {trace,snapshot,timeMean:mean(trace.slice(0,hour+1)),
    ensembleEstimate:mean(snapshot),target:expected(mode,hour),
    timeTarget:mode==='offset'?bank[index].offset:expected(mode,hour/2)};
}
