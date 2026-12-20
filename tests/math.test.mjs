import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {approximation, binomial, ways, openDoor} from '../src/js/probability.js';
import {populations, experiment} from '../src/js/sampling.js';
import {calibration, fit, crossValidation, information, shuffle} from '../src/js/association.js';

const close = (a,b,tolerance=1e-9) => assert.ok(Math.abs(a-b)<tolerance, a+' vs '+b);
const sum = values => values.reduce((s,v)=>s+v,0);
function rows(file,separator) {
  return readFileSync(new URL('../src/data/'+file,import.meta.url),'utf8').trim()
    .split(/\r?\n/).slice(1).map(row=>row.split(separator));
}

test('Old Faithful summaries and the selected ten-minute window',()=>{
  const values=rows('geyser.csv',',').map(([t])=>+t).sort((a,b)=>a-b);
  assert.equal(values.length,299);
  close(sum(values)/299,72.31438127,1e-8);
  assert.deepEqual([0,74,75,149,223,224,298].map(i=>values[i]),[43,59,59,76,83,83,108]);
  assert.equal(values.filter(t=>t>=53 && t<63).length,52);
  const freq=t=>values.filter(v=>v===t).length;
  assert.equal(freq(78),17);
  assert.equal(Math.max(...values.map(freq)),17);
});

test('the thirteen scatterplots have nearly identical summaries',()=>{
  const sets=new Map();
  for(const [name,x,y] of rows('DatasaurusDozen.tsv','\t')){
    if(!sets.has(name)) sets.set(name,[]);
    sets.get(name).push([+x,+y]);
  }
  assert.equal(sets.size,13);
  for(const points of sets.values()){
    assert.equal(points.length,142);
    const m=fit(points);
    close(m.mx,54.265,.01);
    close(m.my,47.835,.01);
    close(m.r,-.065,.01);
    close(Math.sqrt(m.xx/141),16.77,.01);
    close(Math.sqrt(points.reduce((s,p)=>s+(p[1]-m.my)**2,0)/141),26.935,.01);
  }
});

test('ordered dice pairs and the host rule',()=>{
  const sums=Array(13).fill(0);
  for(let i=1;i<=6;i++) for(let j=1;j<=6;j++) sums[i+j]++;
  for(let i=2;i<=12;i++) assert.equal(sums[i],ways(i));
  for(let prize=0;prize<3;prize++) for(let pick=0;pick<3;pick++){
    const reveal=openDoor(prize,pick);
    assert.ok(reveal!==prize && reveal!==pick && [0,1,2].includes(reveal));
    assert.equal(3-reveal-pick===prize,pick!==prize);
  }
});

test('binomial mass, expected counts, exact and tail events',()=>{
  for(let n=1;n<=60;n++) for(const p of [0,.0001,.1299,1/6,.5,.9999,1]){
    const mass=binomial(n,p);
    close(sum(mass),1);
    close(sum(mass.map((v,i)=>v*i)),n*p);
    close(mass[0],(1-p)**n);
    assert.ok(approximation(n,p).every(v=>v>=0 && v<=1.000001));
  }
  const heads=binomial(28,.5);
  close(heads[19],6906900/2**28);
  close(sum(heads.slice(19)),.04357928,1e-7);
});

test('population density, mean and SD by numerical integration',()=>{
  for (const model of Object.values(populations)) {
    let mass=0,mean=0,variance=0;
    for(let i=-10000;i<10000;i++){
      const x=(i+.5)/1000;
      const weight=model.pdf(x)/1000;
      mass+=weight;
      mean+=x*weight;
      variance+=(x-model.mean)**2*weight;
    }
    close(mass,1,1e-6);close(mean,model.mean,1e-6);close(Math.sqrt(variance),model.sd,1e-6);
  }
});

test('sampling, fixed observations, t reference and standard errors',()=>{
  const model=experiment(populations.uniform,3);
  model.select('mean');
  const sample=model.draw();
  model.record(sample);
  const raw=model.view('raw');
  close(raw.se,1/6);
  close(model.view('student').curve(0),1/Math.sqrt(8));
  model.select('median');
  close(model.view('raw').latest.raw,[...sample.sample].sort((a,b)=>a-b)[1]);
  model.select('mean');
  assert.deepEqual(model.view('raw').bars,raw.bars);
  const larger=experiment(populations.uniform,12);
  larger.select('mean');
  close(larger.view('raw').se,1/12);
});

test('correlation, degenerate cases and binned information in bits',()=>{
  const points=[[-1,1],[0,0],[1,1]];
  close(fit(points).r,0);
  assert.equal(fit([[1,2],[3,2]]).r,null);
  close(fit([[1,3],[2,1],[3,-1]]).r,-1);
  close(information([[0,0],[0,1],[1,0],[1,1]],2).bits,0);
  close(information([[0,0],[1,1]],2).bits,1);
  close(information([[0,1],[1,0]],2).bits,1);
  assert.deepEqual(shuffle([0,1,2,3]).sort(),[0,1,2,3]);
});

test('calibration and leave-one-out residuals via leverage identity',()=>{
  const m=fit(calibration);
  close(m.mx,5.5);close(m.my,5.338);
  close(m.xx,49.2936);close(m.xy,46.91337);
  close(m.sse,.92745832,1e-8);
  close(m.r2,m.r*m.r);
  close(sum(m.residuals),0);
  const press=sum(calibration.map(([x],i)=>{
    const leverage=1/calibration.length+(x-m.mx)**2/m.xx;
    return (m.residuals[i]/(1-leverage))**2;
  }));
  close(crossValidation(calibration),Math.sqrt(press/calibration.length));
});
