import {describe,inverseECDF} from './descriptive.js';
import {dot,grid,label,line,path,orange,teal} from './plot.js';

const get = id=>document.getElementById(id);
const pct = p=>(100*p).toFixed(1)+'%';

export function waitSummary(waits) {
  // Sorting a copy preserves the observation order in the source.
  const all = [...waits].sort((a,b)=>a-b);
  let sorted, stats;
  const x = t=>54+(t-40)*6;
  const y = p=>311-150*p;
  const rows = [
    ['Mean',s=>s.mean.toFixed(2)],['Median',s=>s.median],['Mode',s=>s.modes.join(', ')],
    ['Range',s=>s.range],['IQR',s=>s.iqr],['MAD',s=>s.mad],
    ['Variance',s=>s.variance.toFixed(2)+' min²'],['SD',s=>s.sd.toFixed(2)],['CV',s=>(100*s.cv).toFixed(2)+'%']
  ];
  function draw() {
    const t = +get('waitThreshold').value;
    const {n,counts} = stats;
    let ink = label(8,18,'Recorded waits','start')+label(480,18,'n = '+n,'end');
    const steps = [[x(40),y(0)]];
    let cumulative = 0, included = 0;
    for (const [v,count] of counts) {
      for (let i=0;i<count;i++) ink += dot(x(v),119-i*5.2,2.3,v<=t ? teal : 'var(--muted)');
      steps.push([x(v),y(cumulative/n)]);
      cumulative += count;
      steps.push([x(v),y(cumulative/n)]);
      if (v<=t) included = cumulative;
    }
    steps.push([x(110),y(1)]);
    ink += line(x(40),124,x(110),124)+label(8,148,'Fraction at or below','start');
    for (const p of grid(0,1,4)) ink += line(x(40),y(p),x(110),y(p),'var(--grid)')
      +label(48,y(p)+5,100*p+'%','end');
    for (const v of grid(40,110,7)) ink += label(x(v),333,v);
    const share = included/n;
    ink += path(steps,teal)+line(x(t),27,x(t),125,orange,'4 3')
      +line(x(t),y(0),x(t),y(share),orange,'4 3')
      +line(x(40),y(share),x(t),y(share),orange,'4 3')+dot(x(t),y(share),5,orange)
      +label(264,357,'Wait (minutes)','middle','axis');
    get('staircase').innerHTML = ink;
    get('waitValue').value = t+' min';
    get('fractionWait').textContent = included+' of '+n+' waits ≤ '+t+' min · '+pct(share);
    get('tiesWait').textContent = (counts.get(t)||0)+' recorded at exactly '+t+' min.';
    for (const b of document.querySelectorAll('[data-quantile]')) {
      b.setAttribute('aria-pressed',inverseECDF(sorted,+b.dataset.quantile)===t);
    }
  }
  function update() {
    sorted = get('omitLongest').checked ? all.slice(0,-1) : all;
    stats = describe(sorted);
    get('summaryValues').innerHTML = rows.map(([name,format])=>
      '<div><dt>'+name+'</dt><dd>'+format(stats)+(['Variance','CV'].includes(name)?'':' min')+'</dd></div>').join('');
    draw();
  }
  get('waitThreshold').oninput = draw;
  get('omitLongest').onchange = update;
  for (const button of document.querySelectorAll('[data-quantile]')) {
    button.onclick = ()=>{
      get('waitThreshold').value = inverseECDF(sorted,+button.dataset.quantile);
      draw();
    };
  }
  update();
}
