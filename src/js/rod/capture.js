import {sequence} from '../sequence.js';

export const strengths=[0.01,0.03,0.1,0.3,1,3,10,30];
export const discCount=720,maxStrength=300;

// Mix replay identifiers before starting the book's generator. Starting it
// directly from one of its own outputs would repeat the parent's next draws.
export function stream(seed){
  let x=Math.imul(seed^(seed>>>16),0x7feb352d);
  x=Math.imul(x^(x>>>15),0x846ca68b);
  return sequence(x^(x>>>16));
}

// λ counts successful isomerizations per rod, already accounting for capture.
export function flash(mean,rodCount=400,seed=1){
  if(!Number.isFinite(mean)||mean<0||mean>maxStrength||!Number.isSafeInteger(rodCount)||rodCount<1)
    throw RangeError('Expected 0–300 isomerizations per rod and a positive rod count');
  const random=stream(seed),limit=Math.exp(-mean);
  const rods=[];
  let captures=0,responding=0;
  for(let i=0;i<rodCount;i++){
    const discs=[];
    // Uniform axial locations are illustrative. Multiple hits may share a disc.
    for(let product=random();product>limit;product*=random())
      discs.push(Math.floor(random()*discCount));
    rods.push(discs);
    captures+=discs.length;
    if(discs.length)responding++;
  }
  return {rods,captures,responding,expectedResponding:-rodCount*Math.expm1(-mean)};
}
