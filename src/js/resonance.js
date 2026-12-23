import {normal} from './sampling.js';
import {cdf} from './intervals.js';
import {line,path,dot,label,grid,teal,orange} from './plot.js';

const el = id => document.getElementById(id);
const x = sd => 46+94*sd, y = gap => 202-390*gap;
const expected = sd => sd ? cdf(1/sd)-cdf(.2/sd) : 0;
const percent = p => (100*p).toFixed(1)+'%';
let axes = label(234,250,'Noise SD');
for (let i=0;i<=4;i++) {
  axes += label(x(i),225,i)+label(38,y(i/10)+4,i/10,'end')
    +line(46,y(i/10),422,y(i/10),'var(--grid)');
}
axes += path(grid(0,4,200).map(sd=>[x(sd),y(expected(sd))]),teal);
let background = label(228,250,'Reading within trial')+label(31,32,'Trial','end');
for (let i=0;i<8;i++) {
  const left = 36+i*48, top = i%2 ? 9 : 26;
  if (i%2) background += '<rect x="'+left+'" y="42" width="48" height="160" fill="var(--teal)" opacity=".13"/>';
  background += line(left,top,left+48,top,teal)+label(left+48,224,(i+1)*10);
  if (i) background += line(left,9,left,26,teal);
}
for (const i of [1,10,20,30,40]) background += label(29,44+4*i,i,'end');
let noise;
function render() {
  const sd = Number(el('pulseNoise').value);
  el('pulseSD').value = sd.toFixed(2);
  const counts = [0,0];
  let raster = background;
  noise.forEach((z,i) => {
    const on = Math.floor(i/10)%2;
    if (.8*on+sd*z >= 1) {
      counts[on]++;
      raster += dot(38.4+i%80*4.8,44+4*Math.floor(i/80),1.65,on ? teal : orange);
    }
  });
  const [falseAlarm,hit] = counts.map(v => v/1600);
  el('pulseRaster').innerHTML = raster;
  el('pulseRates').textContent = 'Hits '+percent(hit)+' · False alarms '+percent(falseAlarm);
  el('pulseCurve').innerHTML = axes+line(x(sd),18,x(sd),202,'currentColor','3 5')
    +dot(x(sd),y(hit-falseAlarm),5,orange);
  el('pulseGap').textContent = 'Orange dot · '+(hit-falseAlarm).toFixed(3)+' observed · '+expected(sd).toFixed(3)+' expected';
}
function repeat() {
  noise = Array.from({length:3200},normal);
  render();
}
el('pulseNoise').oninput = render;
el('renewNoise').onclick = repeat;
repeat();
