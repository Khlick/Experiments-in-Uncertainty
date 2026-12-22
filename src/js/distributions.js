import './expand.js';
import {line,label,path,dot,grid,teal,orange} from './plot.js';
import {remaining,bound,processes,empirical} from './distribution-models.js';

const get = id => document.getElementById(id);
const percent = p => p>0 && p<.00005 ? '< 0.005%' :
  p<1 && p>.99995 ? '> 99.995%' : (100*p).toFixed(2)+'%';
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
  const peak = model===processes.Multiplicative ? .06 : .04;
  const density = p=>154-110*p/peak;
  const probability = model.cdf(limit);
  const pass = empirical(sample,limit);
  get('limitOut').value = z ? 'z = '+limit/10 : limit+' µm';
  get('pass').textContent = percent(probability);
  get('fail').textContent = percent(1-probability);
  get('actual').textContent = pass+' of '+sample.length+' passed · '+percent(pass/sample.length);
  const axis = base=>ticks(grid(-extent/unit,extent/unit,4),v=>x(v*unit),base);
  const curve = model!==processes.Uniform
    ? grid(-extent,extent,240).map(v=>[v,model.pdf(v)])
    : [[-extent,0],[-bound,0],[-bound,model.pdf(0)],[bound,model.pdf(0)],[bound,0],[extent,0]];
  const coords = curve.map(([v,p])=>[x(v),density(p)]);
  let ink = label(7,20,z?'Density per z unit':'Density (1/µm)','start')
    +label(472,20,get('model').value+' model','end')+scale(154,44,peak*unit)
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

// Compare the same future service interval on a new and a surviving roller.
function reliability(){
  const age=+get('age').value, hours=+get('shift').value, shape=+get('shape').value;
  const x=t=>60+410*t/1500, y=p=>270-225*p;
  get('ageOut').value=age+' h';
  get('shiftOut').value=hours+' h';
  get('shapeOut').value=shape.toFixed(1);
  const survival=remaining(age,hours,shape);
  get('survive').textContent=percent(survival);
  get('newRoller').textContent=percent(remaining(0,hours,shape));
  get('trend').textContent=shape===1?'Constant hazard · exponential':shape<1?'Decreasing hazard':'Increasing hazard';
  let ink=label(12,22,'Probability of lasting another t hours','start');
  for(const p of [0,.25,.5,.75,1]){
    ink+=line(60,y(p),470,y(p),'var(--grid)')+label(53,y(p)+5,p*100+'%','end');
  }
  ink+=ticks(grid(0,1500,5),x,270)+label(265,322,'Additional operating time t (h)')
    +line(x(hours),45,x(hours),270,'currentColor','4 4');
  for(const [a,color] of [[age,teal],[0,orange]]){
    const curve=path(grid(0,1500,300).map(t=>[x(t),y(remaining(a,t,shape))]),color);
    ink+=(color===orange?'<g stroke-dasharray="6 5">'+curve+'</g>':curve);
  }
  ink+=dot(x(hours),y(remaining(0,hours,shape)),6,orange)+dot(x(hours),y(survival),4);
  get('lifePlot').innerHTML=ink;
}
for(const id of ['shape','age','shift']) get(id).oninput=reliability;
reliability();
