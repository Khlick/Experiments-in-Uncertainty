import {dark,gating} from './physiology.js';
import {discCount} from './capture.js';

// Distances in nm. The cutaway represents a mature disc, even for events
// near the base where the axial model does not resolve disc formation.
export const period=24000/discCount,thickness=18,gap=period-thickness,clearance=25;

// Three illustrative pores chosen from the channels conducting in darkness.
// These display thresholds emphasize changes at the selected slice. They
// are neither measured single-channel kinetics nor weights in the model.
export const lossLevels=[.025,.09,.26];
export function poreStates(conductance){
  const loss=1-conductance;
  return lossLevels.map(threshold=>loss<threshold);
}

export function discState(frame,trace,event=0){
  const hit=trace.captures[event];
  if(!hit&&trace.captures.length)throw RangeError('Unknown capture');
  const disc=hit?.disc??Math.floor(discCount/2);
  const bin=Math.floor((disc+.5)*frame.cGMP.length/discCount);
  const c=frame.cGMP[bin],cascade=frame.cascade[event];
  const k=Math.round((frame.time-trace.frames[0].time)/.005);
  const previous=trace.frames[k-1]?.cascade[event];
  const releasing=Boolean(previous&&cascade&&previous.bound>cascade.bound);
  const conductance=gating(c)/gating(dark.cGMP);
  return {disc,bin,c,releasing,calcium:frame.calcium[bin],conductance,pores:poreStates(conductance),
    hit:Boolean(hit),active:cascade?.active??false,bound:cascade?.bound??0,
    single:cascade?.single??0,double:cascade?.double??0};
}
