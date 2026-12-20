import {confidence,effectDomain} from './effect-ci.js';
import './expand.js';
import {grid, dot, line, label, path, teal, orange} from './plot.js';
import {gaussian} from './sampling.js';
import {average,runs} from './runs.js';
import {bootstrap,quantile} from './inference.js';

import {get,render,slider,axis,strip} from './experiment-plots.js';
import {estimate,jackknife,intervals} from './intervals.js';

const sources = [...runs,[...runs[2].slice(1),20].sort((a,b) => a-b)];
const currentRow = () => sources[get('machine').selectedIndex];
let samples = [], latest;
function synchronize(source,destination) {
  const from=get(source).querySelector('.confidence'),to=get(destination).querySelector('.confidence');
  for(const field of ['input','output','select']) to.querySelector(field).value=from.querySelector(field).value;
  to.dispatchEvent(new Event('change',{bubbles:true}));
  resample(0);
}
const settings=confidence(get('boot'),()=>synchronize('boot','intervals'));
confidence(get('intervals'),()=>synchronize('intervals','boot'));
let timer;
function stop() {
  clearInterval(timer);
  timer = null;
  get('jackPlay').textContent = 'Play';
}

function drawJack() {
  const row = currentRow(), stat = get('stat').value;
  const full = estimate(row,stat), jack = jackknife(row,stat);
  const i = get('omit').value-1;
  get('jackSummary').textContent = 'All 33 omissions · SE '+jack.se.toFixed(3)+' s · a = '+(jack.acceleration?.toFixed(3) ?? 'undefined');
  const x = j => 85+11.6*j;
  const span = Math.max(.01,...jack.values.map(v => Math.abs(v-full)));
  const y = v => 161-63*(v-full)/span;
  get('rank').value = (i+1)+' / 33';
  let ink = label(8,22,'Cycles','start')+label(8,78,stat+' (s)','start')
    +line(x(i),32,x(i),232,orange,'3 4');
  for (const v of [full-span,full,full+span]) {
    ink += label(70,y(v)+5,v.toFixed(2),'end')+line(78,y(v),465,y(v),v===full ? 'currentColor' : 'var(--grid)','5 4');
  }
  row.forEach((v,j) => {
    ink += j===i ? `<circle cx="${x(j)}" cy="18" r="5" fill="none" stroke="${orange}" stroke-width="2"/>` : dot(x(j),18,4);
    if (j<=i) ink += dot(x(j),y(jack.values[j]),j===i ? 5 : 3.6,j===i ? orange : teal);
    if (j%8===0) ink += label(x(j),249,j+1);
  });
  ink += label(270,275,'Omitted rank','middle','axis');
  const change = jack.values[i]-full;
  render('jack',ink,'Omitted '+row[i].toFixed(2)+' s · '+stat+' '+jack.values[i].toFixed(3)+' s · Change '+(change>0 ? '+' : '')+change.toFixed(3)+' s');
}

function drawIntervals(sorted,row,stat) {
  const full = estimate(row,stat), jack = jackknife(row,stat);
  const count = sorted.length.toLocaleString();
  const ci = sorted.length>=1000 ? intervals(sorted,full,jack.acceleration,settings.level) : null;
  const rows = ci ? [ci.percentile,ci.basic,ci.bca] : [];
  const selected = get('intervals').querySelector('.confidence select').selectedIndex;
  const original = v => 60+10*v;
  const zoom=sorted.length>0;
  const [lo,hi]=effectDomain(sorted,full,rows.flat());
  const x = v => 60+400*(v-lo)/(hi-lo);

  let ink = label(10,19,'Original cycles · 33','start')+label(468,19,stat+' '+full.toFixed(3)+' s','end');
  if (zoom) {
    ink += `<rect x="${original(lo)}" y="28" width="${original(hi)-original(lo)}" height="56" fill="${teal}" opacity=".12"/>`;
  }
  ink += strip(row,original,56,teal,6)+line(original(full),28,original(full),84,'currentColor','4 3')
    +line(60,85,460,85);
  for (const t of grid(0,40,4)) ink += label(original(t),104,t+' s');
  ink += label(10,137,'Bootstrap '+stat.toLowerCase()+'s','start')+label(468,137,count+' resamples','end');
  if (!sorted.length) {
    render('intervals',ink+label(240,210,'Add resamples to build the histogram.')
      +label(240,246,'Intervals appear after 1,000 resamples.'),
      'Jackknife SE '+jack.se.toFixed(3)+' s');
    return;
  }

  const bins = Array(50).fill(0);
  for (const v of sorted) bins[Math.min(49,Math.floor((v-lo)*50/(hi-lo)))]++;
  const peak = Math.max(...bins);
  ink += label(54,168,peak,'end')+label(54,265,0,'end')
    +line(60,163,460,163,'var(--grid)')+line(60,260,460,260);
  bins.forEach((n,i) => {
    const h = 97*n/peak;
    ink += `<rect x="${60+8*i}" y="${260-h}" width="7.4" height="${h}" fill="${teal}" opacity=".76"/>`;
  });
  ink += line(x(full),148,x(full),421,'currentColor','5 4');
  if (rows[selected]) {
    for (const t of rows[selected]) ink += line(x(t),150,x(t),263,orange);
  }
  rows.forEach((ends,i) => {
    const y = 304+52*i, color = i===selected ? orange : teal;
    ink += label(10,y-16,['Percentile','Pivotal','BCa'][i],'start')
      +label(468,y-16,ends ? ends.map(t => t.toFixed(3)).join(' – ')+' s' : 'Undefined','end');
    if (!ends) return;
    ink += `<line x1="${x(ends[0])}" x2="${x(ends[1])}" y1="${y}" y2="${y}" stroke="${color}" stroke-width="4"/>`;
    for (const t of ends) ink += dot(x(t),y,5,color);
  });
  if (!ci) ink += label(240,344,'Intervals appear after 1,000 resamples.');
  ink += line(60,425,460,425)+label(260,474,stat+' (seconds)','middle','axis');
  for (const t of grid(lo,hi,4)) ink += label(x(t),447,+t.toPrecision(4));
  const detail = !ci ? (1000-sorted.length)+' more resamples needed.' :
    ci.bca ? 'z₀ = '+ci.z0.toFixed(3)+' · a = '+jack.acceleration.toFixed(3)
      +' · BCa percentiles '+ci.adjusted.map(p => (100*p).toFixed(2)+'%').join(' and ') :
      'BCa unavailable. Check for identical omissions or an extreme bootstrap rank.';
  render('intervals',ink,detail);
}

function stepJack() {
  get('omit').value = +get('omit').value%33+1;
  drawJack();
  if (+get('omit').value===33) stop();
}
get('jackNext').onclick = () => { stop(); stepJack(); };
get('omit').oninput = () => { stop(); drawJack(); };
get('jackAll').onclick = () => { stop(); get('omit').value = 33; drawJack(); };
get('jackPlay').onclick = () => {
  if (timer) return stop();
  if (+get('omit').value===33) stepJack();
  get('jackPlay').textContent = 'Pause';
  timer = setInterval(stepJack,480);
};
document.addEventListener('visibilitychange',() => { if (document.hidden) stop(); });
function resample(count) {
  const row = currentRow();
  for (let i=0;i<count;i++) {
    const values = bootstrap(row).sort((a,b) => a-b);
    latest = values;
    samples.push({Mean:average(values),Median:values[16]});
  }
  const stat = get('stat').value;
  const estimates = samples.map(s => s[stat]).sort((a,b) => a-b);
  const full=estimate(row,stat);
  const ends=estimates.length>=1000?settings.bounds(estimates,full,()=>jackknife(row,stat).acceleration):null;
  const [lo,hi]=estimates.length?effectDomain(estimates,full,ends):[0,40];
  const x=t=>50+410*(t-lo)/(hi-lo);
  const time=t=>50+410*t/40;
  let ink = axis(x,grid(lo,hi,4).map(t=>+t.toPrecision(5)),stat+' (seconds)')+label(8,19,'Original','start')
    +strip(row,time,38,teal,6)+label(8,75,'Resample','start');
  for(const t of grid(0,40,4)) ink+=label(time(t),125,t+' s');
  const bins=Array(50).fill(0);
  for(const t of estimates) bins[Math.floor(50*(t-lo)/(hi-lo))]++;
  const peak = Math.max(1,...bins);
  let result = estimates.length.toLocaleString()+' resamples';
  if (samples.length) {
    ink += strip(latest,time,95,orange,5)+label(8,143,'Count','start')
      +label(44,161,peak,'end')+line(50,156,460,156,'var(--grid)');
    bins.forEach((b,i) => {
      const h = b*75/peak;
      ink += `<rect x="${50+8.2*i}" y="${231-h}" width="7.6" height="${h}" fill="${teal}"/>`;
    });
    result += ' · Latest '+samples.at(-1)[stat].toFixed(2)+' s';
  }
  if (estimates.length>1) {
    const center = average(estimates);
    const se = Math.sqrt(estimates.reduce((sum,t)=>sum+(t-center)**2,0)/(estimates.length-1));
    result += ' · Bootstrap SE '+se.toFixed(3)+' s · Estimated bias '+(center-estimate(row,stat)).toFixed(3)+' s';
  }
  if (ends) {
    for(const t of ends) ink+=line(x(t),145,x(t),231,orange,'4 3');
    result+=' · '+settings.title+' ['+ends.map(t=>t.toFixed(2)).join(', ')+'] s';
  } else if(samples.length>=1000) result+=' · BCa unavailable';
  render('boot',ink,result);
  drawJack();
  drawIntervals(estimates,row,stat);
}
get('one').onclick = () => resample(1);
get('many').onclick = () => resample(1000);

get('growCI').onclick = () => resample(1000);
get('resetCI').onclick = resetSamples;
get('more').onclick = () => resample(10000);
function resetSamples() {
  samples = [];
  resample(0);
}
get('clear').onclick = resetSamples;
for (const selector of ['.sourceMachine','.sourceStat']) {
  const menus = document.querySelectorAll(selector);
  for (const menu of menus) menu.onchange = () => {
    stop();
    for (const other of menus) other.selectedIndex = menu.selectedIndex;
    if (selector==='.sourceMachine') {
      get('omit').value = 1;
      resetSamples();
    } else resample(0);
  };
}
resample(0);
