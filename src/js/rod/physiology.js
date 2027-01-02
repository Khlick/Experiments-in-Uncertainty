import {discCount,stream} from './capture.js';

// Reduced mouse rod model. Units: seconds, µm, µM cGMP, nM Ca, pA, mV.
// Estimates from Gross, Pugh & Burns (2015), doi:10.3389/fnmol.2015.00006.
// Current targets: WT Table I, doi:10.1085/jgp.200709812.
export const dark=Object.freeze({current:13.9,voltage:-40,cGMP:3.5,calcium:250,release:11});
const length=24,diffusion=40,basal=4.1;
export function gating(c){
  return c**3/(20**3+c**3);
}
const darkGate=gating(dark.cGMP);

export function synthesisRatio(calcium){
  return (1+(dark.calcium/100)**2)/(1+(calcium/100)**2);
}

// Six effective shutoff stages approximate a distributed R* lifetime.
// These are not individual phosphorylation sites.
function lifetime(random){
  let total=0;
  for(let j=0;j<6;j++)total-=Math.log(1-random());
  return total*.04/6;
}

// One local effective PDE pool per capture. Two equivalent binding sites.
// Expected fractions in E0, E1 and E2 are (1-p)^2, 2p(1-p), p².
// The pool size, single occupancy efficacy and catalytic gain are fitted
// teaching assumptions, not molecule counts resolved in an experiment.
function activate(event,time,dt,tau){
  const drive=Math.max(0,Math.min(1,(event.off-time)/dt));
  const pool=12;
  // Lump nucleotide exchange and effector encounter into one short lag.
  event.drive+=dt*(drive-event.drive)/.028;
  const binding=350*event.drive/(2*pool);
  event.p+=dt*(binding*(1-event.p)-event.p/tau);
  const p=event.p;
  event.single=pool*2*p*(1-p);
  event.double=pool*p*p;
  return .15*event.single+event.double;
}

// Stationary phase of a four-stage renewal process in release-rate time.
// Hays et al. 2020 and 2021 motivate a bursty display, not an exact fit.
function ribbon(random){
  let stage=Math.floor(random()*4),remaining=-Math.log(1-random());
  return (rate,dt)=>{
    remaining-=4*rate*dt/17;
    let vesicles=0;
    while(remaining<=0){
      remaining-=Math.log(1-random());
      stage=(stage+1)%4;
      if(!stage)vesicles+=17;
    }
    return vesicles;
  };
}

// A flash is a list of zero-based disc indices. Pass [] for a silent rod,
// or [360] to condition on one central capture. Output cadence is 5 ms.
export function response(discs,{seed=1,step=.0005,bins=48,duration=2,variable=true,baseline=0,variant="control",summaryOnly=false}={}){
  if(!Array.isArray(discs)||discs.some(i=>!Number.isInteger(i)||i<0||i>=discCount))
    throw RangeError('Invalid disc index');
  const dx=length/bins,stride=Math.round(.005/step);
  if(!Number.isInteger(bins)||bins<2||bins>discCount||!Number.isFinite(step)||step<=0||
    Math.abs(stride*step-.005)>1e-12||step>.001||diffusion*step/dx**2>.45||
    !Number.isFinite(baseline)||baseline<0||Math.abs(baseline/.005-Math.round(baseline/.005))>1e-9||
    !Number.isFinite(duration)||duration<.005||Math.abs(duration/.005-Math.round(duration/.005))>1e-9)
    throw RangeError('Use a stable step dividing 5 ms and a positive duration');
  const random=stream(seed),release=ribbon(stream(seed+104729));
  const events=discs.map(disc=>({disc,index:Math.floor((disc+.5)*bins/discCount),
    off:variable?lifetime(random):.04,drive:0,p:0,single:0,double:0}));
  let c=new Float64Array(bins).fill(dark.cGMP),next=new Float64Array(bins);
  const ca=new Float64Array(bins).fill(dark.calcium),pde=new Float64Array(bins);
  const frames=[],bursts=[];
  let voltage=dark.voltage,terminalCalcium=1,suppression=0;
  const steps=Math.round(duration/.005)*stride;
  for(let k=-Math.round(baseline/.005)*stride;k<=steps;k++){
    const time=k===0?0:k*step;
    // The tissue worker needs the same kinetics, without allocating a
    // molecular history for every hit in every rod.
    if(k%stride===0)frames.push(summaryOnly?
      {time,voltage,rate:dark.release*terminalCalcium,suppression}:
      {time,voltage,terminalCalcium,rate:dark.release*terminalCalcium,suppression,inward:dark.current-suppression,
      variant,cGMP:c.slice(),calcium:ca.slice(),pde:pde.slice(),
      cascade:events.map(({p,single,double,off})=>({active:time>=0&&time<off,bound:24*p,single,double}))});
    if(k===steps)break;
    // Advance the same ribbon process in darkness before the brief flash.
    if(k<0){
      const count=release(dark.release,step);
      if(count)bursts.push({time:(k+1)*step,count});
      continue;
    }
    pde.fill(0);
    for(const event of events)pde[event.index]+=activate(event,time,step,variant==="slow"?.42:.21);
    let fraction=0;
    for(let i=0;i<bins;i++){
      // Reflecting ends. Local enzyme strength is per length, so changing
      // spatial resolution preserves the integrated hydrolysis drive.
      const spread=diffusion*((c[i-1]??c[i])-2*c[i]+(c[i+1]??c[i]))/dx**2;
      const feedback=variant==="flat"?1:synthesisRatio(ca[i]);
      const synthesis=basal*dark.cGMP*feedback;
      const hydrolysis=basal+4.4*pde[i]/dx;
      next[i]=(c[i]+step*(spread+synthesis))/(1+step*hydrolysis);
      const conductance=gating(next[i])/darkGate;
      fraction+=conductance;
      ca[i]+=step*(dark.calcium*conductance-ca[i])/.04;
    }
    [c,next]=[next,c];
    // Current is a fixed-driving-force proxy. Voltage is a separate
    // saturating graded transfer with a passive membrane lag.
    suppression=dark.current*(1-fraction/bins);
    const target=dark.voltage-30*Math.tanh(suppression/6.2);
    voltage+=step*(target-voltage)/.022;
    const terminalDrive=Math.exp((voltage-dark.voltage)/2);
    // Relative terminal calcium drive, distinct from outer-segment calcium.
    // Linear rate coupling is an illustrative local approximation.
    terminalCalcium+=step*(terminalDrive-terminalCalcium)/.008;
    const count=release(dark.release*terminalCalcium,step);
    if(count)bursts.push({time:(k+1)*step,count});
  }
  return {frames,bursts,captures:events.map(({disc,off})=>({disc,off}))};
}
