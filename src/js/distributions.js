import './expand.js';
import {line,label,path,dot,grid,teal,orange} from './plot.js';
import {poisson,defects,bound,processes,empirical} from './distribution-models.js';

const get = id => document.getElementById(id);
const percent = p => (100*p).toFixed(2)+'%';
const fill = (points,color) => `<polygon points="${points.join(' ')}" fill="${color}" opacity=".25"/>`;
function ticks(values,x,y) {
  return values.map(t=>line(x(t),y,x(t),y+4)+label(x(t),y+21,t)).join('');
}
function scale(base,top,max) {
  let ink = '';
  for (const t of [0,.5,1]) {
    const y = base+(top-base)*t;
    ink += line(62,y,472,y,'var(--grid)')+label(54,y+5,+((t*max).toFixed(3)),'end');
  }
  return ink;
}

let latest, firsts;
function inspect(count) {
  const rate = +get('defectRate').value/10;
  for (let i=0;i<count;i++) {
    latest = defects(rate);
    firsts.push(latest[0] ?? Infinity);
  }
  const cut = +get('cut').value;
  const clean = Math.exp(-rate*cut);
  const passed = firsts.filter(d=>d>cut).length;
  get('rateOut').value = rate*10;
  get('cutOut').value = cut+' m';
  get('clean').textContent = percent(clean);
  get('observed').textContent = passed+' of '+firsts.length+' clean · '+percent(passed/firsts.length);
  const number = latest.filter(d=>d<=cut).length;
  get('inspection').textContent = 'Latest cut · '+number+' defect'+(number===1?'':'s')+
    (latest.length ? ' · First at '+latest[0].toFixed(2)+' m' : ' · First beyond 20 m');

  const x = d=>62+20.5*d;
  let ink = label(8,18,'Latest rod (m)','start')+label(472,18,'Cut at '+cut+' m','end')
    +`<rect x="62" y="34" width="410" height="23" rx="4" fill="var(--grid)"/>
      <rect x="62" y="34" width="${x(cut)-62}" height="23" fill="${teal}" opacity=".24"/>`
    +line(x(cut),25,x(cut),63,orange,'4 2')+ticks(grid(0,20,4),x,57);
  for (const d of latest) ink += dot(x(d),45,4,d<=cut ? orange : teal);

  const mass = poisson(rate*cut,14);
  const tail = Math.max(0,1-mass.reduce((a,b)=>a+b,0));
  const bars = [...mass,tail];
  const peak = Math.ceil(Math.max(...bars)*10)/10;
  ink += label(8,108,'Probability mass','start')+label(472,108,'Mean count = '+ +(rate*cut).toFixed(2),'end')
    +scale(219,127,peak);
  bars.forEach((p,k)=>{
    const h = p*92/peak, cx = 75+25.5*k;
    ink += `<rect x="${cx-10}" y="${219-h}" width="20" height="${h}" fill="${k===0?orange:teal}"><title>${percent(p)}</title></rect>`;
    if (k%3===0) ink += label(cx,239,k===15?'15+':k);
    if (k===Math.min(number,15)) ink += dot(cx,212-h,3.5,'currentColor');
  });
  ink += label(267,261,'Defects in the cut','middle','axis');
  const y = d=>376-76*Math.exp(-rate*d);
  ink += label(8,283,'Density (1/m)','start')+label(472,283,'Mean gap = '+ +(1/rate).toFixed(2)+' m','end')
    +scale(376,300,rate)
    +fill([[x(cut),376],...grid(cut,20,140).map(d=>[x(d),y(d)]),[472,376]],orange)
    +path(grid(0,20,200).map(d=>[x(d),y(d)]),teal)
    +line(x(cut),298,x(cut),376,orange,'4 3')+ticks(grid(0,20,4),x,376)
    +label(267,424,'Distance to first defect (m)','middle','axis');
  if (latest.length) ink += dot(x(latest[0]),376,4,'currentColor');
  get('rod').querySelector('svg').innerHTML = ink;
}
function restart() { firsts=[]; inspect(1); }
get('cut').oninput = ()=>inspect(0);
get('defectRate').oninput = restart;
get('nextRod').onclick = ()=>inspect(1);
get('moreRods').onclick = ()=>inspect(100);
get('resetRod').onclick = ()=>{
  get('cut').value=10;
  get('defectRate').value=2;
  restart();
};
restart();

let sample = [];
function gauge(count=0) {
  const process = processes[get('process').value];
  const model = processes[get('model').value];
  for (let i=0;i<count;i++) sample.push(process.draw());
  if (count) sample.sort((a,b)=>a-b);
  const limit = +get('tolerance').value, z = get('standard').checked;
  const unit = z ? 10 : 1;
  const extent = Math.max(40,20*Math.ceil(Math.max(-sample[0],sample.at(-1))/20));
  const x = v=>267+205*v/extent;
  const y = p=>365-122*p;
  const density = p=>154-110*p/.04;
  const probability = model.cdf(limit);
  const pass = empirical(sample,limit);
  get('limitOut').value = z ? 'z = '+limit/10 : limit+' µm';
  get('pass').textContent = percent(probability);
  get('actual').textContent = pass+' of '+sample.length+' passed · '+percent(pass/sample.length);
  const axis = base=>ticks(grid(-extent/unit,extent/unit,4),v=>x(v*unit),base);
  const curve = model===processes.Normal
    ? grid(-extent,extent,240).map(v=>[v,model.pdf(v)])
    : [[-extent,0],[-bound,0],[-bound,model.pdf(0)],[bound,model.pdf(0)],[bound,0],[extent,0]];
  const coords = curve.map(([v,p])=>[x(v),density(p)]);
  let ink = label(7,20,z?'Density per z unit':'Density (1/µm)','start')
    +label(472,20,get('model').value+' model','end')+scale(154,44,.04*unit)
    +`<defs><clipPath id="passing"><rect width="${x(limit)}" height="154"/></clipPath></defs>
      <g clip-path="url(#passing)">${fill([[62,154],...coords,[472,154]],teal)}</g>`
    +path(coords,teal)+axis(154)+line(x(limit),32,x(limit),155,'currentColor','5 3');
  ink += '<g opacity=".48">'+sample.map(v=>line(x(v),138,x(v),154,orange)).join('')+'</g>';
  const stairs = [[62,y(0)]];
  sample.forEach((v,i)=>stairs.push([x(v),y(i/sample.length)],[x(v),y((i+1)/sample.length)]));
  stairs.push([472,y(1)]);
  ink += label(7,214,'Cumulative probability','start')+scale(365,243,1)
    +path(grid(-extent,extent,180).map(v=>[x(v),y(model.cdf(v))]),teal)
    +path(stairs,orange)+line(x(limit),230,x(limit),365,'currentColor','5 3')
    +line(62,y(probability),x(limit),y(probability),teal,'4 3')
    +dot(x(limit),y(probability),5,teal)+dot(x(limit),y(pass/sample.length),3.5,orange)
    +axis(365)+label(267,418,z?'Standard deviations from target':'Diameter minus target (µm)','middle','axis');
  get('gauge').querySelector('svg').innerHTML = ink;
}
function fresh() { sample=[]; gauge(25); }
get('process').onchange = get('fresh').onclick = fresh;
get('add').onclick = ()=>gauge(100);
for (const id of ['tolerance','model','standard']) get(id).oninput = ()=>gauge();
fresh();
