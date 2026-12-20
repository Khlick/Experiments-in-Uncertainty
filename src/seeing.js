import {waitSummary} from './wait-summary.js';
import './expand.js';
import {dot, grid, label, line, teal, orange} from './plot.js';
import {geyser} from './geyser.js';

const get = id => document.getElementById(id);
const mean = data => data.reduce((a,b) => a+b,0)/data.length;
async function rows(name, separator) {
  const response = await fetch('src/data/'+name);
  if (!response.ok) throw Error(name);
  return (await response.text()).trim().split(/\r?\n/).slice(1).map(row => row.split(separator));
}

function scatterplots(rows) {
  const sets = new Map();
  for (const [key,x,y] of rows) {
    if (!sets.has(key)) sets.set(key,[]);
    sets.get(key).push([Number(x),Number(y)]);
  }
  const menu = get('dataset');
  for (const key of sets.keys()) {
    const name = key.replaceAll('_',' ').replace(/^./,c => c.toUpperCase());
    menu.add(new Option(key === 'dino' ? 'Datasaurus' : name,key));
  }
  menu.value = 'circle';
  const X = x => 86.5+x*2.45;
  const Y = y => 260-y*2.45;
  function plot(svg,caption,points,color) {
    const mx = mean(points.map(p => p[0]));
    const my = mean(points.map(p => p[1]));
    let xx = 0, yy = 0, xy = 0;
    for (const [x,y] of points) {
      xx += (x-mx)**2;
      yy += (y-my)**2;
      xy += (x-mx)*(y-my);
    }
    const metrics = {'Mean x':mx,'Mean y':my,'SD x':Math.sqrt(xx/(points.length-1)),
      'SD y':Math.sqrt(yy/(points.length-1)), r:xy/Math.sqrt(xx*yy)};
    caption.innerHTML = Object.entries(metrics).map(([name,v]) =>
      '<div><span>'+name+'</span>'+v.toFixed(4)+'</div>').join('');
    if (!svg.childElementCount) {
      let axes = label(209,294,'x','middle','axis')+label(X(0)-34,144,'y','middle','axis');
      for (const tick of grid(0,100,5)) {
        const stroke = tick ? 'var(--grid)' : 'currentColor';
        axes += line(X(tick),15,X(tick),260,stroke)+label(X(tick),280,tick);
        axes += line(X(0),Y(tick),X(100),Y(tick),stroke)+label(X(0)-7,Y(tick)+4,tick,'end');
      }
      svg.innerHTML = axes+points.map(([x,y]) => dot(X(x),Y(y),2.65,color)).join('');
    }
  }

  plot(get('dino'),get('original'),sets.get('dino'),teal);
  const svg = get('other');
  const speed = get('shapeSpeed');
  const play = get('cycle');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = false, frame, elapsed, lastTime, rate;
  let points = sets.get(menu.value);
  plot(svg,get('comparison'),points,orange);
  const circles = svg.querySelectorAll('circle');

  function updateCaption() {
    const name = menu.selectedOptions[0].text;
    get('pattern').textContent = name;
    svg.setAttribute('aria-label',name+' scatterplot, 142 points');
    plot(svg,get('comparison'),points,orange);
  }
  updateCaption();

  function changeShape() {
    cancelAnimationFrame(frame);
    // Start from the visible positions even when a manual selection interrupts a move.
    const start = Array.from(circles,c => [c.cx.baseVal.value,c.cy.baseVal.value]);
    points = sets.get(menu.value);
    updateCaption();
    elapsed = 0;
    lastTime = performance.now();
    function tick(now) {
      elapsed += Math.max(0,now-lastTime)*rate;
      lastTime = now;
      const t = reduced.matches ? 1 : Math.min(1,elapsed/1000);
      const blend = t*t*(3-2*t);
      circles.forEach((c,i) => {
        const [x,y] = start[i];
        c.cx.baseVal.value = x+(X(points[i][0])-x)*blend;
        c.cy.baseVal.value = y+(Y(points[i][1])-y)*blend;
      });
      if (t<1) frame = requestAnimationFrame(tick);
      else if (playing) frame = requestAnimationFrame(hold);
    }
    frame = requestAnimationFrame(tick);
  }
  function hold(now) {
    elapsed += (now-lastTime)*rate;
    lastTime = now;
    if (!playing) return;
    if (elapsed >= 2600) next();
    else frame = requestAnimationFrame(hold);
  }
  function next() {
    menu.selectedIndex = (menu.selectedIndex+1)%menu.length;
    changeShape();
  }
  function pause() {
    playing = false;
    play.textContent = '▶ Play';
  }
  speed.oninput = () => {
    rate = 2 ** Number(speed.value);
    get('shapeRate').textContent = rate+'×';
    speed.setAttribute('aria-valuetext',rate+' times');
  };
  speed.oninput();
  play.onclick = () => {
    if (playing) return pause();
    playing = true;
    play.textContent = 'Ⅱ Pause';
    next();
  };
  menu.onchange = () => { pause(); changeShape(); };
  get('next').onclick = next;
  document.addEventListener('visibilitychange',() => { if (document.hidden) pause(); });
}
try {
  const [pairs, intervals] = await Promise.all([rows('DatasaurusDozen.tsv','\t'),rows('geyser.csv',',')]);
  scatterplots(pairs);
  const waits = intervals.map(row => Number(row[0]));
  geyser(waits);
  waitSummary(waits);
  get('loading').hidden = true;
} catch (error) {
  get('loading').textContent = 'Could not load the figures. Refresh this page to try again.';
  console.error(error);
}
