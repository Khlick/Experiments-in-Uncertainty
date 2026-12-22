import './expand.js';
import {assign,experiment,lots,sequence} from './allocation.js';
import {average,swarm} from './runs.js';
import {dot,grid,label,line,teal,orange} from './plot.js';

const get = id=>document.getElementById(id);
const signed = v=>(v>0?'+':'')+v.toFixed(2)+' mN·m';
let plan = [...lots];
const slots = plan.map((_,i)=>{
  const button = document.createElement('button');
  get(i<6?'lot1':'lot2').append(button);
  button.onclick = ()=>{plan[i]=1-plan[i]; draw();};
  return button;
});

function draw() {
  const gap = +get('lotGap').value, effect = +get('effect').value;
  get('lotValue').value = gap+' mN·m';
  get('effectValue').value = effect+' mN·m';
  const {byTreatment,difference,share} = experiment(plan,gap,effect);
  slots.forEach((b,i)=>{
    const name = plan[i]?'New':'Standard';
    b.setAttribute('aria-pressed',Boolean(plan[i]));
    b.textContent = (i+1)+' · '+(plan[i]?'N':'S');
    b.setAttribute('aria-label',b.textContent+', bearing '+(i+1)+', '+name+'. Switch lubricant');
  });
  const x = t=>45+14*t-140;
  let ink = line(45,179,465,179);
  for (const t of grid(10,40,6)) ink += label(x(t),200,t)+line(x(t),32,x(t),179,'var(--grid)');
  byTreatment.forEach((row,i)=>{
    const y = 55+80*i;
    const xs = row.map(x);
    const offsets = swarm(xs,11);
    ink += label(6,y+5,i?'N':'S','start')+label(465,y-26,'n = '+row.length,'end');
    if (!row.length) return;
    let j=0;
    plan.forEach((t,k)=>{
      if (t!==i) return;
      ink += dot(xs[j],y+offsets[j],4.8,lots[k]?orange:teal);
      j++;
    });
    const center = x(average(row));
    ink += line(center,y-27,center,y+27,'currentColor','4 2');
  });
  get('allocationPlot').innerHTML = ink+label(255,226,'Peak friction torque (mN·m)','middle','axis');
  get('contrast').textContent = difference===null ? 'Assign both lubricants' : signed(difference);
  get('imbalance').textContent = difference===null ? 'A comparison needs at least one bearing per group.' :
    'Lot 2 makes up '+(100*share[0]).toFixed(0)+'% of S and '+(100*share[1]).toFixed(0)+'% of N.';
}
get('byLot').onclick = ()=>{plan=[...lots];draw();};
get('randomize').onclick = ()=>{plan=assign(false);draw();};
get('blocked').onclick = ()=>{plan=assign(true);draw();};
get('lotGap').oninput = get('effect').oninput = draw;
draw();

let order = lots.map(()=>0);
function schedule() {
  const period = +get('period').value, residue = +get('residue').value;
  get('periodValue').value = period+' mN·m';
  get('residueValue').value = residue+' mN·m';
  const {values,contrast} = sequence(order,period,residue);
  const x = v=>350+10*v;
  let ink = label(34,19,'ID')+label(105,19,'First')+label(183,19,'Second')
    +label(350,19,'N − S (mN·m)')+line(350,27,350,294,'currentColor','4 3');
  values.forEach((v,i)=>{
    const y = 40+i*22;
    ink += label(34,y+5,i+1);
    for (const [j,kind] of [order[i],1-order[i]].entries()) {
      const cx = 105+j*78;
      ink += `<rect x="${cx-28}" y="${y-9}" width="56" height="18" rx="4" fill="${kind?orange:teal}" opacity=".23"/>`
        +label(cx,y+5,kind?'N':'S');
    }
    ink += line(x(0),y,x(v),y,teal)+dot(x(v),y,4);
  });
  for (const t of [-10,-5,0,5,10]) ink += label(x(t),311,t);
  get('schedule').innerHTML = ink;
  get('pairedResult').textContent = signed(contrast);
  get('orderCount').textContent = order.filter(Boolean).length+' of 12 bearings receive N first.';
}
get('fixedOrder').onclick = ()=>{order=lots.map(()=>0);schedule();};
get('balancedOrder').onclick = ()=>{order=assign(false);schedule();};
get('period').oninput = get('residue').oninput = schedule;
schedule();
