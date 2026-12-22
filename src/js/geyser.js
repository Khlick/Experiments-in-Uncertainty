import {dot, grid, label, line, path, teal, orange} from './plot.js';
import {suggestedWidths} from './binning.js';
import {gaussian} from './sampling.js';

const get = id => document.getElementById(id);
const percent = fraction => (100*fraction).toFixed(1)+'%';
const numeric = id => Number(get(id).value);

function frequencies(values) {
  const result = new Map();
  for (const t of values) result.set(t,(result.get(t)||0)+1);
  return result;
}

export function geyser(waits) {
  const n = waits.length;
  const average = waits.reduce((a,b) => a+b,0)/n;
  const svg = get('waits');
  const buttons = document.querySelectorAll('[data-view]');
  let view = 'dots';
  // Keep one circle per observation so transitions preserve its identity.
  svg.innerHTML = '<g id="back"></g><g id="points">'+waits.map(() => dot(0,0,0)).join('')+'</g><g id="front"></g>';
  const dots = svg.querySelectorAll('circle');
  const minuteCounts = frequencies(waits);
  const times = [...minuteCounts];
  function render() {
    const dotsOnly = view === 'dots', smooth = view === 'density';
    const width = numeric('width'), h = numeric('band');
    get('offset').max = width-1;
    get('offset').disabled = width === 1;
    const offset = numeric('offset'), start = numeric('start'), end = start+10;
    for (const id of ['width','offset','band','start']) get(id+'Value').textContent = numeric(id)+' min';
    buttons.forEach(button => button.setAttribute('aria-pressed',button.dataset.view===view));
    get('smooth').hidden = !smooth;
    const bars = !dotsOnly && (!smooth || get('overlay').checked);
    get('binControls').hidden = !bars;
    const bin = t => offset+width*Math.floor((t-offset)/width);
    const bins = frequencies(waits.map(bin));
    const lo = bars ? Math.min(35,...bins.keys()) : 35;
    const hi = bars ? Math.max(115,Math.max(...bins.keys())+width) : 115;
    const X = t => 80+699*(t-lo)/(hi-lo);
    const kernel = (t,v) => gaussian((t-v)/h)/(n*h);
    const density = t => times.reduce((sum,[v,k]) => sum+k*kernel(t,v),0);
    const samples = smooth ? grid(lo,hi,500).map(t => [t,density(t)]) : [];
    const peak = Math.max(.04,...samples.map(p => p[1]),bars ? Math.max(...bins.values())/(n*width) : 0);
    const top = dotsOnly ? 20 : Math.ceil(peak*100)/100;
    const Y = value => 275-245*value/top;
    let back = `<rect x="${X(start)}" y="20" width="${X(end)-X(start)}" height="255" fill="var(--orange)" opacity=".12"/>`;
    for (const tick of grid(0,top,5)) {
      back += line(80,Y(tick),779,Y(tick),'var(--grid)') + label(72,Y(tick)+5,+tick.toFixed(3),'end');
    }
    back += label(80,16,dotsOnly ? 'Count' : 'Density (1/min)','start');
    for (let t = Math.ceil(lo/10)*10; t <= hi; t+=10) {
      back += line(X(t),275,X(t),281)+label(X(t),300,t);
    }
    back += line(80,275,779,275)+label(425,329,'Waiting time (minutes)','middle','axis');
    if (bars) {
      for (const [a,k] of bins) {
        const y = Y(k/(n*width));
        back += `<rect x="${X(a)}" y="${y}" width="${X(a+width)-X(a)}" height="${275-y}" fill="${teal}" fill-opacity=".2" stroke="${teal}" stroke-width=".8"><title>${a} to under ${a+width} min · ${k} waits</title></rect>`;
      }
    }
    get('back').innerHTML = back;
    // Keep each observation in its own one-minute cell, even when the
    // selection cuts across a bin. File order only breaks ties at the same time.
    const tallest = new Map();
    for (const [t,count] of times) {
      const a = bin(t);
      tallest.set(a,Math.max(tallest.get(a)||0,count));
    }
    const stacks = new Map();
    waits.forEach((t,i) => {
      const j = stacks.get(t) || 0;
      stacks.set(t,j+1);
      const barHeight = Y(0)-Y(bins.get(bin(t))/(n*width));
      const pitch = barHeight/tallest.get(bin(t));
      const x = X(bars && !smooth ? t+.5 : t);
      const y = smooth ? 268 : dotsOnly ? Y(j+.5) : Y(0)-(j+.5)*pitch;
      const mark = dots[i];
      mark.setAttribute('cx',x);
      mark.setAttribute('cy',y);
      mark.setAttribute('r',smooth ? 1.7 : dotsOnly ? 3.7 : Math.min(3,pitch*.43));
      mark.setAttribute('fill',t>=start && t<end ? orange : teal);
    });
    let front = '';
    if (smooth) {
      if (get('kernels').checked) {
        // Identical waits share a kernel. Show their combined contribution.
        for (const [v,k] of times) {
          const xs = grid(Math.max(lo,v-4*h),Math.min(hi,v+4*h),60);
          front += '<g opacity=".48">'+path(xs.map(t => [X(t),Y(k*kernel(t,v))]),teal)+'</g>';
        }
      }
      front += path(samples.map(([t,d]) => [X(t),Y(d)]));
    }
    if (get('average').checked) {
      const x = X(average);
      front += line(x,24,x,275,'currentColor','5 4')+label(x,16,'Mean '+average.toFixed(1));
    }
    get('front').innerHTML = front;
    const observed = waits.filter(t => start <= t && t < end).length;
    const interval = start+' to under '+end+' min';
    get('window').textContent = interval+' · '+observed+' of '+n+' waits ('+percent(observed/n)+')';
    get('caption').textContent = dotsOnly ? 'Dot plot · Each dot is one wait. Orange marks the selected interval.' :
      smooth ? 'Kernel density estimate · The orange curve adds the contributions of all 299 waits.'+(get('kernels').checked ? ' Teal kernels group waits with the same recorded time.' : '') :
      'Histogram · Bar area gives the fraction of waits. Dots are centered in one-minute columns within each bin. Orange dots fall inside the window.';
    svg.setAttribute('aria-label',view+' of Old Faithful waits. '+get('window').textContent);
    // Midpoint integration over the selected ten-minute window.
    let area = 0;
    for (let i=0; i<200; i++) area += density(start+(i+.5)*.05)*.05;
    get('interval').textContent = interval+' · bandwidth '+h+' min';
    get('estimate').textContent = 'Observed '+percent(observed/n)+' ('+observed+' of '+n+'). The smooth curve estimates '+percent(area)+'.';
    const a = bin(average), k = bins.get(a);
    get('example').innerHTML = `<math><mtext>Bin </mtext><mo>[</mo><mn>${a}</mn><mo>,</mo><mn>${a+width}</mn><mo>)</mo></math>
      <math><mtext>Area</mtext><mo>=</mo><mfrac><mn>${k}</mn><mn>${n}</mn></mfrac><mo>≈</mo><mn>${percent(k/n)}</mn></math>`;
  }
  function show(next) {view=next;render();}
  buttons.forEach(button => button.onclick = () => show(button.dataset.view));
  document.querySelectorAll('.settings input').forEach(input => input.oninput = render);
  const widths=suggestedWidths(waits);
  const rule=get('binRule');
  function explain(){
    get('ruleNote').textContent=rule.value==='manual'?'':widths[rule.value].toFixed(2)+' min suggested · rounded to whole minutes';
  }
  rule.onchange=()=>{
    if(rule.value!=='manual') get('width').value=Math.round(widths[rule.value]);
    explain();
    render();
  };
  get('width').oninput=()=>{rule.value='manual';explain();render();};
  get('resetView').onclick = () => {
    rule.value='manual';
    explain();
    document.querySelectorAll('.settings input').forEach(input => {
      if (input.type === 'checkbox') input.checked = input.defaultChecked;
      else input.value = input.defaultValue;
    });
    show('dots');
  };
  document.querySelectorAll('[data-band]').forEach(button => button.onclick = () => {
    get('band').value = button.dataset.band;
    show('density');
    location.hash = 'geyser';
  });
  get('compare').onclick = () => show('density');
  render();
}
