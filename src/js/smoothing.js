import {signal,amplitudes,fs} from './spectrum-model.js';
export function smooth(length,wrap){
  const input=signal(),n=input.length;
  const output=input.map((_,i)=>{
    let sum=0;
    for(let j=0;j<length;j++) sum+=wrap?input[(i-j+n)%n]:input[i-j]??0;
    return sum/length;
  });
  const gain=f=>f===0?1:Math.abs(Math.sin(Math.PI*f*length/fs)/(length*Math.sin(Math.PI*f/fs)));
  return {input,output,gain,before:amplitudes(input),after:amplitudes(output)};
}
