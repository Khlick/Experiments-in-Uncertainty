import {readout} from './math.js';
import {line,label,dot} from './plot.js';
import {swarm} from './runs.js';
export const get = id => document.getElementById(id);
export function render(id,ink,result) {
  get(id).querySelector('svg').innerHTML = ink;
  readout(get(id).querySelector('.result'),String(result));
}
export function slider(id,unit) {
  const control = get(id);
  control.previousElementSibling.value = control.value+unit;
  return +control.value;
}
export function axis(x,ticks,title) {
  return line(50,231,460,231)+ticks.map(t => line(x(t),231,x(t),236)+label(x(t),254,t)).join('')
    +label(255,276,title,'middle','axis');
}
export function strip(row,x,y,color,d) {
  const offsets = swarm(row.map(x),d);
  return row.map((v,i) => dot(x(v),y+offsets[i],d*.44,color)).join('');
}
