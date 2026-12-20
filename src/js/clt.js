import {experiment, populations} from './sampling.js';
import {histogram, teal, orange} from './plot.js';

const byId = id => document.getElementById(id);
const distribution = byId('distribution');
const stat = byId('stat');
const size = byId('size');
const curve = byId('curve');
const lock = byId('lock');
const titles = {mean:'Sample means',median:'Medians',range:'Ranges',q1:'First quartiles',q3:'Third quartiles',z:'Z statistics',t:'t statistics'};
const symbols = {mean:'x̄', median:'Median',range:'Range',q1:'Q₁',q3:'Q₃',z:'z',t:'t'};
const mode = byId('mode');
const steps = byId('steps');
const lab = byId('lab');
let simulation, population, domain, source, target, playing, pending, timer;
const speed = byId('speed');
let rate = 1;

// Measure each phase in simulation time so speed changes apply mid-draw.
function schedule(next, remaining) {
  let last = performance.now();
  function tick(now) {
    remaining -= (now-last)*rate;
    last = now;
    if (remaining <= 0) next();
    else timer = requestAnimationFrame(tick);
  }
  timer = requestAnimationFrame(tick);
}
speed.oninput = () => {
  rate = 2 ** Number(speed.value);
  speed.setAttribute('aria-valuetext', rate+' times');
  byId('rate').textContent = rate+'×';
  for (const dot of lab.querySelectorAll('.draw-dot')) {
    for (const motion of dot.getAnimations()) motion.updatePlaybackRate(rate);
  }
};
speed.oninput();
const number = v => v.toFixed(3);
function describe(result) {
  const raw = symbols[stat.value]+' = '+number(result.raw);
  if (mode.value === 'raw') return raw;
  return raw+' → '+(mode.value === 'student' ? 't' : 'Z')+' = '+number(result[mode.value]);
}
function drawPopulation(result) {
  const sample = result?.sample ?? [];
  const [a,b] = population.domain;
  // A range can exceed every observation. Leave room for it and for tail values.
  const padding = (b-a)*.02;
  const values = result ? [...sample,result.raw] : [];
  const extent = [Math.min(a,Math.min(...values)-padding),Math.max(b,Math.max(...values)+padding)];
  source = histogram(byId('population'), {domain:extent, bars:[], population,
    symbol:'x', mean:population.mean, marks:sample});
}
function render() {
  const type = stat.value;
  const scale = mode.value;
  if (type !== 'range') document.querySelector('.question').textContent = scale === 'raw'
    ? 'What happens to the spread when you double the sample size?'
    : 'As the sample size grows, how closely does the histogram follow the reference curve?';
  const view = simulation.view(scale,lock.checked ? domain : null);
  domain = view.domain;
  const {count,outside,latest,bars} = view;
  const value = latest?.[scale];
  const raw = scale === 'raw';
  const student = scale === 'student';
  const center = raw ? view.center : 0;
  const description = distribution.selectedOptions[0].text+' · '+stat.selectedOptions[0].text+' · n = '+size.value;
  byId('spread').textContent = description+' · '+count.toLocaleString('en-US')+' batches. '+
    (view.spread === null ? 'Collect at least two batches to estimate the spread.' :
      'Observed SD across batches = '+number(view.spread)+'. '+
      (type === 'mean' ? 'Theoretical' : 'Pilot estimate of')+' SE = '+number(view.se)+'.');
  byId('tails').textContent = count
    ? 'Below the interval · '+(100*view.below/count).toFixed(1)+'% · Above it · '+
      (100*(count-view.below-view.within)/count).toFixed(1)+'%' : '';
  byId('comparison').textContent = description+' — '+(count
    ? view.within.toLocaleString('en-US')+' of '+count.toLocaleString('en-US')+' samples ('+
      (100*view.within/count).toFixed(1)+'%) fall within the interval.'+
      (student ? ' This check uses the mean’s population standard error, even in t mode.' : '')
    : 'Run a batch to compare your results with 95%.');
  byId('count').textContent = count.toLocaleString('en-US');
  byId('title').textContent = raw ? titles[type] : student ? titles.t : titles.z;
  byId('summary').textContent = raw
    ? (type === 'mean' ? 'Mean ' : 'Est. ')+number(center)+'  SE '+number(view.se)
    : student ? 'df = '+(size.value-1) : 'Center 0  SD 1';
  drawPopulation(latest);
  target = histogram(byId('results'), {domain,bars,color:orange,
    emptyPeak:count ? 0 : view.curve(center),
    symbol:raw ? symbols[type] : student ? 't' : 'Z', mean:center,
    curve:curve.checked && view.curve, marks:count ? [value] : [],highlight:value});
  byId('curveLabel').querySelector('span').textContent = student ? 'Student’s t reference' : 'Normal reference';
  byId('population').setAttribute('aria-label',distribution.selectedOptions[0].text+' continuous population density');
  byId('results').setAttribute('aria-label',titles[type]+', '+mode.selectedOptions[0].text+', '+count+' samples');
  steps.textContent = latest ? latest.sample.length+' data points → '+describe(latest)+
    (value < domain[0] || value >= domain[1] ? ' → outside axis' : ' → one entry')
    : 'Draw a sample to begin.';
  byId('status').textContent = outside+' results outside the plotted range. '+
    (type === 'range' ? 'The range can stay skewed even after standardization.'
      : student ? 'The t reference is exact for a normal population.'
      : type !== 'mean' ? 'Center and SE estimated from 5,000 independent samples.'
      : 'Each orange bar groups sample statistics in one interval.');
}
function clearDots() {
  lab.querySelectorAll('.draw-dot').forEach(dot => dot.remove());
}
function stop() {
  cancelAnimationFrame(timer);
  clearDots();
  playing = false;
  byId('play').textContent = '▶  Play';
  if (pending) {
    pending = null;
    render();
  }
}
function run(times) {
  for (let i=0; i<times; i++) simulation.record(simulation.draw());
  render();
}
function fly(from,to,duration,delay=0,fromRug=false) {
  const dot = document.createElement('i');
  dot.className = 'draw-dot';
  const box = lab.getBoundingClientRect();
  dot.style.left = from.x-box.left+lab.scrollLeft-lab.clientLeft+'px';
  dot.style.top = from.y-box.top+lab.scrollTop-lab.clientTop+'px';
  lab.append(dot);
  const start = fromRug ? {width:'6px',height:'6px',opacity:.58} : {};
  const end = {transform:'translate('+(to.x-from.x)+'px,'+(to.y-from.y)+'px)',
    width:'11px',height:'11px',borderRadius:'50%',opacity:1};
  dot.animate([start,end],{duration,delay,easing:'ease-in-out',fill:'both'}).playbackRate = rate;
}
function animateDraw() {
  const result = simulation.draw();
  pending = result;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const value = result[mode.value];
  const inside = value >= domain[0] && value < domain[1];
  function finish() {
    clearDots();
    simulation.record(result);
    pending = null;
    render();
    if (playing) schedule(animateDraw,400);
  }
  if (reduced) return finish();
  drawPopulation(result);
  steps.textContent = '1  ·  Sample '+result.sample.length+' data points';
  const box = byId('population').getBoundingClientRect();
  const hub = {x:source(result.raw).x,y:box.top+box.height*.48};
  const origins = result.sample.map(source);
  schedule(() => {
    steps.textContent = '2  ·  '+describe(result);
    origins.forEach((point,i) => fly(point,hub,520,150*i/origins.length,true));
    schedule(() => {
      clearDots();
      steps.textContent = '3  ·  '+describe(result)+(inside ? ' → add one entry' : ' → outside axis');
      if (inside) fly(hub,target(value),540);
      schedule(finish,560);
    },850);
  },550);
}
function initialize() {
  stop();
  population = populations[distribution.value];
  const n = Number(size.value);
  simulation = experiment(population,n);
  byId('n').textContent = n;
  byId('parameters').textContent = 'Mean '+population.mean.toFixed(2)+'  SD '+population.sd.toFixed(2);
  selectStatistic();
}
function selectStatistic() {
  const type = stat.value;
  document.querySelector('.question').textContent = type === 'range'
    ? 'Does rescaling the range make it symmetric?'
    : 'What happens to the spread when you double the sample size?';
  mode.options[2].disabled = type !== 'mean';
  if (type !== 'mean' && mode.value === 'student') {
    mode.value = 'raw';
    lock.checked = false;
  }
  simulation.select(type);
  document.querySelector('.lead').textContent = 'Draw repeated samples from a '+
    distribution.selectedOptions[0].text.toLowerCase()+' population and plot their '+(type === 'mean' ? 'averages' : titles[type].toLowerCase())+'.';
  render();
}
size.oninput = () => { byId('n').textContent = size.value; stop(); };
size.onchange = () => initialize();
stat.onchange = () => {
  stop();
  selectStatistic();
};
distribution.onchange = () => {
  lock.checked = false;
  initialize();
};
mode.onchange = () => { stop(); lock.checked = false; render(); };
curve.onchange = lock.onchange = () => { stop(); render(); };
byId('draw').onclick = () => { stop(); animateDraw(); };
byId('batch').onclick = () => { stop(); run(100); };
byId('reset').onclick = () => initialize();
byId('play').onclick = () => {
  if (playing) return stop();
  stop();
  playing = true;
  byId('play').textContent = 'Ⅱ  Pause';
  animateDraw();
};
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
window.addEventListener('resize',stop);

const expand = byId('expand');
function syncScreen() {
  const full = document.fullscreenElement || lab.classList.contains('full');
  expand.title = full ? 'Exit full screen' : 'Full screen';
  expand.setAttribute('aria-label',expand.title);
  expand.textContent = full ? '×' : '⛶';
}
expand.onclick = async () => {
  if (document.fullscreenElement) return document.exitFullscreen();
  if (lab.classList.contains('full')) lab.classList.remove('full');
  else {
    try { await lab.requestFullscreen(); }
    catch { lab.classList.add('full'); }
  }
  syncScreen();
};
document.addEventListener('fullscreenchange',syncScreen);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    lab.classList.remove('full');
    syncScreen();
  }
});
initialize();
