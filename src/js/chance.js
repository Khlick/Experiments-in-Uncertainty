import './expand.js';
import {failureRate, ways, die, binomial, approximation} from './probability.js';
import {line, path, label, dot, teal, orange} from './plot.js';

const get = id => document.getElementById(id);
const fmt = n => n.toLocaleString('en-US');
const pct = (x,digits=1) => (100*x).toFixed(digits)+'%';
const rate = (wins,n) => n ? pct(wins/n,2) : '—';
const set = (id,text) => {get(id).textContent = text;};

function axes(top,caption) {
  let markup = label(332,276,caption,'middle','axis');
  for (let i=0;i<=4;i++) {
    const y = 234-i*52;
    markup += line(62,y,602,y,i ? 'var(--grid)' : 'currentColor');
    markup += label(55,y+5,pct(i*top/4,top<.2 ? 1 : 0),'end');
  }
  return markup;
}
function distribution(id,first,caption,counts,total,exact,normal=[],selected) {
  const observed = counts.map(k => total ? k/total : 0);
  const top = Math.ceil(Math.max(...observed,...exact,...normal)*25)/25;
  const w = 540/counts.length;
  const x = i => 62+w*(i+.5);
  const y = v => 234-v/top*208;
  let graph = axes(top,caption);
  const stride = counts.length>31 ? 5 : counts.length>16 ? 2 : 1;
  counts.forEach((k,i) => {
    if (i+first===selected) graph += `<rect x="${x(i)-w/2}" y="20" width="${w}" height="214" fill="${orange}" opacity=".12"/>`;
    graph += `<rect x="${x(i)-w*.36}" y="${y(observed[i])}" width="${w*.72}" height="${234-y(observed[i])}" fill="${teal}" opacity=".86"><title>${i+first} · ${fmt(k)} observed · ${probability(exact[i])} expected</title></rect>`;
    if (i%stride===0) graph += label(x(i),253,i+first);
  });
  graph += path(exact.map((v,i) => [x(i),y(v)]));
  exact.forEach((v,i) => graph += dot(x(i),y(v),3,orange));
  if (normal.length) graph += '<g stroke-dasharray="6 4">'+path(normal.map((v,i) => [x(i),y(v)]),'currentColor')+'</g>';
  get(id).innerHTML = graph;
  get(id).setAttribute('aria-label',caption+'. '+fmt(total)+' trials. '+(total ? 'Most frequent value '+(first+counts.indexOf(Math.max(...counts))) : 'Showing model probabilities.'));
}

function trials() {
  const records = {coin:{p:.5,history:[]}, turbine:{p:failureRate,history:[]}};
  let key = 'coin', timer;
  function run(times) {
    const {p,history} = records[key];
    const coin = key==='coin';
    const event = coin ? 'Heads' : 'Failure';
    const other = coin ? 'Tails' : 'Pass';
    let hits = history.at(-1) || 0;
    for (let i=0;i<times;i++) {
      if (Math.random()<p) hits++;
      history.push(hits);
    }
    const n = history.length;
    const xmax = Math.max(10,n);
    const x = i => 62+540*i/xmax;
    const y = v => 234-208*v;
    const reveal = get('reveal').checked;
    let graph = axes(1,coin ? 'Flips' : 'Tests');
    for (let i=0;i<=5;i++) {
      const trial = Math.round(xmax*i/5);
      graph += label(x(trial),254,fmt(trial));
    }
    if (reveal) graph += '<g stroke-width="2">'+line(62,y(p),602,y(p),orange,'6 4')+'</g>';
    const points = [];
    for (let i=1;i<n;i+=Math.ceil(n/1200)) points.push([x(i),y(history[i-1]/i)]);
    if (n) {
      points.push([x(n),y(hits/n)]);
      graph += path(points,teal)+dot(x(n),y(hits/n),4);
    }
    get('history').innerHTML = graph;
    get('history').setAttribute('aria-label',event+' rate after '+n+' trials, '+rate(hits,n));
    set('trialTitle',coin ? 'Running fraction of heads' : 'Running failure rate');
    set('event',coin ? 'Heads' : 'Failures');
    set('fraction',rate(hits,n));
    set('total',fmt(hits)+' of '+fmt(n)+(coin ? ' flips' : ' tests'));
    set('probability',reveal ? 'Model · '+pct(p,2) : 'Predict the long-run rate.');
    set('single',coin ? 'Flip once' : 'Test once');
    const recent = history.slice(-10).map((v,i,a) => v>(history[n-a.length+i-1] || 0));
    get('recent').innerHTML = recent.map(hit => '<span class="'+(hit?'hit':'')+'">'+(hit?event:other)[0]+'</span>').join('');
    set('latest',n ? 'Latest · '+(recent.at(-1)?event:other) : 'Start with one trial.');
    for (const id of Object.keys(records)) get(id).setAttribute('aria-pressed',id===key);
    get('history').nextElementSibling.querySelector('.theory').hidden = !reveal;
  }
  function stop() {
    clearInterval(timer);
    timer = null;
    set('play','▶ Play');
  }
  for (const id of Object.keys(records)) get(id).onclick = () => {stop();key=id;run(0);};
  for (const [id,n] of Object.entries({single:1,ten:10,thousand:1000})) get(id).onclick = () => run(n);
  get('reveal').onchange = () => run(0);
  get('clear').onclick = () => {stop();records[key].history=[];run(0);};
  get('play').onclick = () => {
    if (timer) return stop();
    run(1);
    timer = setInterval(() => run(1),300);
    set('play','Ⅱ Pause');
  };
  document.addEventListener('visibilitychange',() => {if (document.hidden) stop();});
  run(0);
}

const selectedSum = () => Number(get('sum').value);
function dice() {
  const exact = Array.from({length:11},(_,i) => ways(i+2)/36);
  const counts = Array(11).fill(0);
  let rolls=0, a, b;
  function roll(times) {
    for (let i=0;i<times;i++) {
      a=die(); b=die();
      counts[a+b-2]++;
      rolls++;
    }
    const sum = selectedSum();
    set('sumValue',sum);
    let pairs = '';
    for (let i=1;i<=6;i++) {
      for (let j=1;j<=6;j++) {
        pairs += `<span class="${i+j===sum?'match':''} ${i===a && j===b?'last':''}" title="${i} + ${j}">${i+j}</span>`;
      }
    }
    get('pairs').innerHTML = pairs;
    set('ways',ways(sum)+' of 36 pairs · '+pct(ways(sum)/36,2));
    set('diceReadout',rolls ? 'Last roll '+a+' + '+b+' = '+(a+b)+' · '+sum+' occurred '+fmt(counts[sum-2])+' times in '+fmt(rolls)+' rolls.' : 'Rows give the first die, columns the second. Each cell shows their sum.');
    distribution('sums',2,'Sum',counts,rolls,exact,[],sum);
  }
  get('roll').onclick = () => roll(1);
  get('rollMany').onclick = () => roll(1000);
  get('resetDice').onclick = () => {counts.fill(0);rolls=0;a=b=null;roll(0);};
  get('sum').oninput = () => roll(0);
  roll(0);
}

function probability(value) {
  if (value>0 && value<0.00005) return '<0.01%';
  if (value>0.99995 && value<1) return '>99.99%';
  return pct(value,2);
}

function batches() {
  const options = document.querySelectorAll('[data-preset]');
  let preset='turbine', counts, total, n, p, exact, last;
  function run(times) {
    for (let i=0;i<times;i++) {
      last=0;
      for (let j=0;j<n;j++) if (Math.random()<p) last++;
      counts[last]++;
      total++;
    }
    const show = get('normal').checked && p>0 && p<1;
    get('normal').disabled = p===0 || p===1;
    get('normalKey').hidden = !show;
    const k = Number(get('k').value);
    const sumFromK = values => values.slice(k).reduce((a,b) => a+b,0);
    const tail = k===0 ? 1 : sumFromK(exact);
    set('kValue',k);
    set('tail','Model · P(K = '+k+') = '+probability(exact[k])+' · P(K ≥ '+k+') = '+probability(tail)+
      (total ? ' · Observed at or above '+k+' in '+pct(sumFromK(counts)/total,2)+' of batches.' : ''));
    distribution('counts',0,'Events per batch',counts,total,exact,show ? approximation(n,p) : [],k);
    set('batchReadout',total ? fmt(total)+(total===1?' batch':' batches')+' · Latest count '+last+' · Zero events in '+pct(counts[0]/total)+' of batches.' : 'Run a batch to add observations.');
  }
  function reset() {
    n=Number(get('n').value);
    p=({coin:.5,turbine:failureRate,dice:ways(selectedSum())/36})[preset] ?? Number(get('p').value);
    get('p').value=p;
    get('k').max=n;
    set('nValue',n);
    set('pValue',pct(p,2));
    set('batchTitle',({coin:'Heads',turbine:'Failures',dice:'Rolls totaling '+selectedSum()})[preset] || 'Events');
    set('expected','Expected count · '+Number((n*p).toFixed(3)));
    exact=binomial(n,p);
    set('zero','P(zero) · '+probability(exact[0]));
    options.forEach(button=>button.setAttribute('aria-pressed',button.dataset.preset===preset));
    counts=Array(n+1).fill(0);
    total=0;
    run(0);
  }
  options.forEach(button=>button.onclick=()=>{preset=button.dataset.preset;reset();});
  get('n').oninput=reset;
  get('p').oninput=()=>{preset=null;reset();};
  get('sum').addEventListener('input',()=>{if (preset==='dice') reset();});
  get('k').oninput=get('normal').onchange=()=>run(0);
  get('oneBatch').onclick=()=>run(1);
  get('manyBatches').onclick=()=>run(1000);
  get('resetBatch').onclick=reset;
  reset();
}

trials();
dice();
batches();
