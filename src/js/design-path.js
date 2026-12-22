import {deflection} from './optimization-model.js';
export function section(t){
  const b=3.75-1.83*t,h=4+t;
  return {b,h,area:b*h,delta:deflection(b,h)};
}
export function descent(rate,scale,errors){
  const xs=[1];
  for(const e of errors)xs.push(xs.at(-1)-rate*(scale*xs.at(-1)+e));
  return xs;
}
