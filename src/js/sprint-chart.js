import {sprintFits} from './sprints.js';
import {get} from './experiment-plots.js';
import {line,label,dot,teal,orange} from './plot.js';

const results=Array.from(document.querySelectorAll('#sprintResults tbody tr'),tr=>
  [0,2,4].map(i=>Number(tr.cells[i].textContent)));
const original=sprintFits([]);
const x=t=>54+630*(t-1900)/400;
const y=t=>349-43*(t-5);
let timer;
function render() {
  const year=+get('through').value;
  const current=sprintFits(results.filter(([t])=>t<=year));
  const cross=current.crossing;
  get('edition').value=year;
  get('crossYear').textContent=Math.round(cross);
  get('shiftYears').textContent=year===2004?'Starting projection':
    Math.round(cross-original.crossing)+' years later than the 2004 fit';
  let ink='<rect x="'+x(year)+'" y="20" width="'+(684-x(year))+'" height="329" fill="var(--panel)"/>';
  for(let t=5;t<=12;t++) ink+=line(54,y(t),684,y(t),'var(--grid)')+label(43,y(t)+5,t,'end');
  for(let t=1900;t<=2300;t+=50) ink+=label(x(t),372,t);
  ink+=label(54,16,'Winning time (s)','start')+label(680,44,'Extrapolation','end')
    +line(x(year),20,x(year),349,'currentColor','2 5')+label(370,400,'Year');
  current.series.forEach(({points,predict},i)=>{
    const color=i?teal:orange;
    const start=points[0][0];
    const base=original.series[i].predict;
    if(year>2004 && get('baselineSprint').checked) {
      ink+='<g opacity=".4" stroke-width="2">'+line(x(2004),y(base(2004)),684,y(base(2300)),color,'2 4')+'</g>';
    }
    ink+='<g stroke-width="2.6">'+line(x(start),y(predict(start)),x(year),y(predict(year)),color)
      +line(x(year),y(predict(year)),684,y(predict(2300)),color,'8 5')+'</g>';
    for(const [t,v] of points) ink+='<g><title>'+t+' · '+v.toFixed(2)+' s</title>'+dot(x(t),y(v),t===year?5:3.6,color)+'</g>';
    get(i?'menTime':'womenTime').textContent=predict(2156).toFixed(2)+' s';
  });
  const cy=y(current.series[0].predict(cross));
  ink+=dot(x(cross),cy,6,'currentColor')+line(x(cross),cy-9,x(cross),cy-43,'currentColor')
    +label(x(cross),cy-50,Math.round(cross));
  get('sprintPlot').innerHTML=ink;
  get('sprintNext').disabled=year===2024;
  if(year===2024) stop();
}
function stop() {
  clearInterval(timer);
  timer=null;
  get('sprintPlay').textContent='Play';
}
function advance() {
  get('through').stepUp();
  render();
}
get('sprintNext').onclick=()=>{stop();advance();};
get('through').oninput=()=>{stop();render();};
get('baselineSprint').onchange=render;
get('sprintReset').onclick=()=>{stop();get('through').value=2004;render();};
get('sprintPlay').onclick=()=>{
  if(timer) return stop();
  if(get('through').value==='2024') get('sprintReset').click();
  get('sprintPlay').textContent='Pause';
  timer=setInterval(advance,1500);
};
document.addEventListener('visibilitychange',()=>{if(document.hidden) stop();});
render();
