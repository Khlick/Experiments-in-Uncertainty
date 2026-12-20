import './expand.js';
import {grid,label,line,dot,teal,orange} from './plot.js';
import {paired,contingency} from './inference.js';
import {swarm} from './runs.js';

const get = id => document.getElementById(id);
function matches() {
  const shift = +get('shift').value;
  const {before,matched,differences,mean,se} = paired(shift);
  const time = v => 235-10*(v-10);
  const change = v => 140-6*v;
  get('offsetValue').value = shift;
  let ink = label(92,270,'First')+label(218,270,'Second')+label(392,270,'Change (s)');
  for (const t of grid(10,30,4)) ink += label(46,time(t)+5,t,'end')+line(58,time(t),250,time(t),'var(--grid)');
  for (const d of grid(-15,15,6)) ink += label(325,change(d)+5,d,'end')
    +line(335,change(d),455,change(d),d===0 ? 'currentColor' : 'var(--grid)','4 3');
  const offsets = swarm(differences.map(change),9);
  before.forEach((v,i) => {
    ink += line(92,time(v),218,time(matched[i]),shift ? orange : teal)
      +dot(92,time(v),4)+dot(218,time(matched[i]),4)
      +dot(395+offsets[i],change(differences[i]),4,shift ? orange : teal);
  });
  document.querySelector('#matches svg').innerHTML = ink;
  get('difference').textContent = (shift ? 'Mismatched' : 'Matched')+' · Mean change '+mean+' s · SE '+se.toFixed(3)+' s';
}
get('shift').oninput = matches;
get('restore').onclick = () => { get('shift').value = 0; matches(); };
matches();

function counts() {
  const deadline = +get('threshold').value;
  const {cells,chi,small} = contingency(deadline);
  get('seconds').value = deadline+' s';
  let ink = label(142,26,'Late')+label(354,26,'On time');
  cells.forEach((row,i) => {
    const y = 53+78*i;
    ink += label(17,y+17,'ABC'[i]);
    row.forEach(([o,e],j) => {
      const x = 51+212*j;
      ink += `<rect x="${x}" y="${y}" width="181.5" height="22" fill="var(--grid)"/>
        <rect x="${x}" y="${y}" width="${5.5*o}" height="22" fill="${o>e ? orange : teal}"/>`
        +line(x+5.5*e,y-6,x+5.5*e,y+28)+label(x+91,y+50,o+' / '+e.toFixed(1));
    });
  });
  document.querySelector('#table svg').innerHTML = ink;
  get('chi').textContent = chi===null ? 'Only one outcome. χ² is undefined.' :
    'χ² = '+chi.toFixed(2)+' · '+(small ? 'An expected count is below five.' : 'All expected counts are at least five.');
}
get('threshold').oninput = counts;
counts();
