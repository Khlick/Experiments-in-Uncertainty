import {runs, swarm, box, average} from './runs.js';
import {grid, line, label, dot, orange, teal} from './plot.js';
import {machines} from './inference.js';
import {gaussian} from './sampling.js';

const get = id => document.getElementById(id);
const chart = document.querySelector('#machines svg');
const buttons = document.querySelectorAll('#machines button:not(.expand)');
const views = ['strip','jitter','swarm','box','violin','ridge','pie'];
const notes = [
  'The dashed line marks the deadline. A strip chart preserves each time, but coincident dots cover one another. Switch to Beeswarm and watch which dots separate.',
  'Jitter adds a random vertical offset to each cycle. Times stay fixed, but dots can still overlap. Compare the beeswarm to see how it separates neighbors.',
  'In a beeswarm, dots move vertically just far enough to clear their neighbors. Only the horizontal position measures time. Orange dots missed the deadline.',
  'The box plot marks the central half of the times and the median. Reveal the beeswarm to check for unusual cycles beyond the whiskers. Which details disappear when you hide the points?',
  'A violin plot mirrors the kernel density estimate around each row. Reveal the beeswarm to locate individual times. All three violins rescale together. Which peaks persist as you smooth the curves?',
  'A ridgeline plot (joyplot) stacks the same density curves on a common time axis. Reveal the stacked dots, then change the bandwidth. Which features stay fixed?',
  'Each pie chart represents 33 cycles. The orange sector shows the fraction that finished late. How late were they? Return to the beeswarm to find out.'
];
const x = t => 40+10*t;
const name = i => 'ABC'[i];
// Keep jitter fixed while the deadline changes or the reader compares views.
const jitter = runs.map(row => row.map(() => 44*(Math.random()-.5)));
let mode;

function cycleDots(row,i,y,limit) {
  const small = ['box','violin','ridge'].includes(mode);
  const radius = small ? 2.55 : 4;
  const xs = row.map(x);
  let offsets = row.map(() => 0);
  if (mode==='jitter') offsets = jitter[i];
  if (mode==='swarm' || mode==='box' || mode==='violin') offsets = swarm(xs,small ? 6 : 9);
  if (mode==='ridge') {
    // Stack from the baseline up without rounding or binning the cycle times.
    const layers = [];
    xs.forEach((u,j) => {
      let layer = 0;
      while (layer<layers.length && u-layers[layer]<6) layer++;
      layers[layer] = u;
      offsets[j] = -4-6*layer;
    });
  }
  const points = row.map((v,j) => dot(xs[j],y+offsets[j],radius,v>limit ? orange : teal));
  return '<g class="cycles'+(small ? ' overlay' : '')+'">'+points.join('')+'</g>';
}

function boxPlot(values,y) {
  const {low,high,q1,q3,median} = box(values);
  return line(x(low),y,x(high),y,teal)
    + [low,high].map(v => line(x(v),y-9,x(v),y+9,teal)).join('')
    + `<rect x="${x(q1)}" y="${y-17}" width="${x(q3)-x(q1)}" height="34" fill="var(--panel)" stroke="${teal}"/>`
    + line(x(median),y-17,x(median),y+17);
}

function estimate(values,h) {
  return grid(0,40,240).map(t => [x(t),average(values.map(v => gaussian((v-t)/h)))/h]);
}

function density(points,y,scale) {
  const top = points.map(([u,d]) => [u,y-scale*d]);
  const bottom = points.reverse().map(([u,d]) => [u,mode==='violin' ? y+scale*d : y]);
  return `<polygon points="${top.concat(bottom).join(' ')}" fill="${teal}" fill-opacity=".24" stroke="${teal}" stroke-width="1.6"/>`;
}

function draw(next) {
  const previous = [...chart.querySelectorAll('.cycles circle')].map(c => [c.cx.baseVal.value,c.cy.baseVal.value]);
  mode = next;
  buttons.forEach((b,i) => b.setAttribute('aria-pressed',views[i]===mode));
  const limit = +get('deadline').value, h = +get('machineBandwidth').value;
  get('limit').value = limit+' s';
  get('machineWidth').value = h+' s';
  get('machineBandwidth').parentElement.hidden = mode!=='violin' && mode!=='ridge';
  const canReveal = ['box','violin','ridge'].includes(mode);
  get('showCycles').parentElement.hidden = !canReveal;
  const compare = get('groupMode').value==='spread';
  const gap = +get('meanGap').value, sd = +get('groupSD').value;
  get('meanGap').parentElement.hidden = get('groupSD').parentElement.hidden = !compare;
  get('gapOut').value = gap+' s';
  get('sdOut').value = sd+' s';
  const groups = compare ? machines(gap,5,sd) : runs;
  const late = groups.map(row => row.filter(v => v>limit).length);
  get('late').textContent = 'Late out of 33   ·   '+late.map((n,i) => name(i)+'  '+n).join('   ·   ');
  chart.nextElementSibling.textContent = notes[views.indexOf(mode)] + (compare ? ' A and C keep an SD of 5 s. The center of B stays at 20 s.' : '');
  let ink = '';
  if (mode==='pie') {
    late.forEach((n,i) => {
      const cx = 85+155*i;
      ink += label(cx,68,name(i))+dot(cx,151,63)
        + `<circle cx="${cx}" cy="151" r="31.5" fill="none" stroke="${orange}" stroke-width="63" pathLength="33" stroke-dasharray="${n} 33" transform="rotate(-90 ${cx} 151)"/>`
        + label(cx,249,(100*n/33).toFixed(1)+'% late');
    });
  } else {
    for (const t of grid(0,40,8)) ink += line(x(t),15,x(t),258,'var(--grid)')+label(x(t),278,t);
    ink += label(240,303,'Cycle time (seconds)','middle','axis');
    const curves = (mode==='violin' || mode==='ridge') ? groups.map(row => estimate(row,h)) : [];
    const peak = Math.max(0.001,...curves.flat().map(([,d]) => d));
    const scale = (mode==='violin' ? 35 : 106)/peak;
    let dots = '';
    groups.forEach((row,i) => {
      const y = mode==='ridge' ? 119+i*64 : 48+i*83;
      ink += label(17,y+5,name(i))+line(40,y,440,y,'var(--grid)');
      if (mode==='box') ink += boxPlot(row,y);
      if (curves.length) ink += density(curves[i],y,scale);
      if (!canReveal || get('showCycles').checked) dots += cycleDots(row,i,y,limit);
    });
    ink += line(x(limit),8,x(limit),258,orange,'5 4')+dots;
  }
  chart.innerHTML = ink;
  if (previous.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    chart.querySelectorAll('.cycles circle').forEach((c,i) => {
      const dx = previous[i][0]-c.cx.baseVal.value, dy = previous[i][1]-c.cy.baseVal.value;
      if (dx || dy) c.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'none'}],
        {duration:550,easing:'ease-in-out'});
    });
  }
}
buttons.forEach((b,i) => b.onclick = () => draw(views[i]));
get('groupMode').oninput = () => draw(get('groupMode').value==='spread' ? 'swarm' : mode);
for (const id of ['deadline','machineBandwidth','showCycles','groupSD','meanGap']) get(id).oninput = () => draw(mode);
draw('strip');

function plunger(show) {
  const y = v => 222-5.25*v;
  let ink = label(10,16,'Seconds','start');
  for (const t of grid(0,40,4)) ink += label(36,y(t)+5,t,'end')+line(45,y(t),470,y(t),'var(--grid)');
  runs.forEach((row,i) => {
    const cx = 118+i*135, cap = y(20+5/Math.sqrt(row.length));
    ink += `<rect x="${cx-39}" y="${y(20)}" width="78" height="105" fill="${teal}" opacity="${show ? .15 : .72}"/>`
      + line(cx,cap,cx,y(20))+line(cx-12,cap,cx+12,cap)+label(cx,246,name(i));
    if (show) {
      const offsets = swarm(row.map(y),8);
      row.forEach((v,j) => ink += dot(cx+offsets[j],y(v),3.5,orange));
    }
  });
  get('bars').innerHTML = ink;
  get('reveal').setAttribute('aria-pressed',show);
  get('reveal').textContent = show ? 'Hide individual cycles' : 'Reveal individual cycles';
}
get('reveal').onclick = () => plunger(get('reveal').getAttribute('aria-pressed')==='false');
plunger(false);
