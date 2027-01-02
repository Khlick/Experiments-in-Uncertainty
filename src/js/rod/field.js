import {trial,recoveryTime} from './trial.js';

export const columns=16,rows=6,rodCount=columns*rows;

// Keep only the tissue signal. Reconstruct a rod's full spatial record on
// demand from the same captures and private random stream.
export function field(options){
  return {...trial(options.mean,{...options,rodCount,baseline:.4}),options};
}

export function summarize(patch){
  let finish=2,ready=0;
  const signals=patch.rods.map((discs,i)=>{
    if(!discs.length)return null;
    const trace=patch.select(i,2,true);
    finish=Math.max(finish,trace.frames.at(-1).time);
    ready=Math.max(ready,recoveryTime(trace)??4);
    return Float32Array.from(trace.frames,f=>f.suppression);
  });
  // A bright flash may extend the shared time axis beyond the standard
  // two seconds. Preserve even the small recovery tails of earlier rods.
  if(finish>2)signals.forEach((signal,i)=>{
    if(signal&&signal.length<(finish+.4)*200+1)
      signals[i]=Float32Array.from(patch.select(i,finish,true).frames,f=>f.suppression);
  });
  return {signals,finish,ready};
}
