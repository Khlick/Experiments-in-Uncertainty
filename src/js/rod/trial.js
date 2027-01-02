import {flash,stream,discCount,maxStrength} from './capture.js';
import {response,dark} from './physiology.js';

// The tissue view needs counts for every rod, but only a selected rod
// needs a full spatial trajectory. Selection order must never reroll the flash.
export function trial(mean,{seed=1,rodCount=400,baseline=0,isolated=null,count=1,variant="control"}={}){
  const population=flash(isolated===null?mean:0,rodCount,seed);
  if(isolated!==null){
    if(!Number.isInteger(isolated)||!population.rods[isolated])throw RangeError('Unknown rod');
    if(!Number.isInteger(count)||count<1||count>maxStrength)throw RangeError('Invalid capture count');
    const site=stream(seed+29);
    for(let i=0;i<count;i++)population.rods[isolated].push(Math.floor(site()*discCount));
    population.captures=count;
    population.responding=population.expectedResponding=1;
  }
  const random=stream(seed+7919);
  const seeds=population.rods.map(()=>Math.floor(random()*2**32));
  return {...population,select(index,duration=2,summaryOnly=false){
    if(!Number.isInteger(index)||!population.rods[index])throw RangeError('Unknown rod');
    const discs=population.rods[index],seed=seeds[index];
    const trace=response(discs,{variant,seed,baseline,duration,summaryOnly});
    return recoveryTime(trace)===null?response(discs,{variant,seed,baseline,duration:4,summaryOnly}):trace;
  }};
}

// A new conditional experiment. Never reinterpret a missed flash as a hit.
export function singlePhoton(seed=1){
  return response([Math.floor(stream(seed+7919)()*discCount)],{seed});
}

// Display criterion only. Insist on a sustained return to within 1% of
// dark output, and do not count the pre-response latency as recovery.
export function recoveryTime({frames,captures}){
  if(!captures.length)return 0;
  const lastOff=Math.max(...captures.map(c=>c.off));
  let since=null;
  for(const f of frames){
    if(f.time<=lastOff||Math.abs(f.suppression)>.01*dark.current||
      Math.abs(f.voltage-dark.voltage)>.1||Math.abs(f.rate-dark.release)>.01*dark.release)
      since=null;
    else since??=f.time;
  }
  return since!==null&&frames.at(-1).time-since>=.05?since+.05:null;
}
