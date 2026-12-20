import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {redraw,water,nearest,catchment,twoTail,pairs,discoveries,regression,batches,fit,response,crossValidation} from '../src/js/study-model.js';

test('resampling keeps or redraws the correct experimental units',()=>{
  const data=[[1,3],[5,7]];
  const use=(method,seq)=>redraw(data,method,()=>seq.shift());
  assert.deepEqual(use('animal',[.8,.8]),{draws:[0,4],value:6});
  assert.deepEqual(use('both',[0,0,0,.8,.8,.8]),{draws:[2,2],value:4});
  assert.deepEqual(use('pool',[0,0,0,0,0,0,.8,.8]),{draws:[3,1],value:2.5});
});

test('water supply ranking changes when adjusted for houses',()=>{
  const scaled=water.map(([,d,h])=>10000*d/h);
  assert.ok(water[2][1]>water[0][1] && scaled[0]>scaled[2]);
  assert.equal(scaled[1].toFixed(1),'37.5');
});

test('Soho symbols fall within the half-planes of their nearest pump',()=>{
  const {pumps,marks}=JSON.parse(readFileSync(new URL('../src/data/soho.json',import.meta.url)));
  assert.equal(pumps.length,12);
  assert.equal(marks.length,510);
  const polygons=pumps.map((_,i)=>catchment(pumps,i,1949,1818));
  for(const p of marks){
    const poly=polygons[nearest(p,pumps)];
    assert.ok(poly.length>=3);
    poly.forEach(([x,y],i)=>{
      const [u,v]=poly[(i+1)%poly.length];
      assert.ok((u-x)*(p[1]-y)-(v-y)*(p[0]-x)>=-1e-6);
    });
  }
});

test('normal tails and shared comparisons match analytic cases',()=>{
  assert.ok(Math.abs(twoTail(-1.95996398454)-.05)<.000002);
  const row=pairs([0,0,Math.SQRT2*1.96]);
  assert.equal(row.length,3);
  assert.equal(row[2].p,1);
  const sorted=[.009,.012,.016,.04,.2].map(p=>({p}));
  assert.deepEqual(['none','bonf','holm','bh'].map(m=>discoveries(sorted,m,.05)),[4,1,3,4]);
  assert.equal(discoveries([.02,.025,.03].map(p=>({p})),'bh',.05),3);
});

test('bench slopes stay positive while their pooled sign reverses',()=>{
  const sets=batches(4);
  assert.ok(sets.every(s=>regression(s).slope>0));
  assert.ok(regression(sets.flat()).slope<0);
  assert.ok(regression(batches(0).flat()).slope>0);
});

test('calibration refits each fold, recovers the known response and mean leverage',()=>{
  const data=Array.from({length:25},(_,i)=>[.2+.4*i,response(.2+.4*i)]);
  assert.ok(crossValidation(data,'hill')<1e-10);
  assert.ok(crossValidation(data,'1')>0);
  assert.ok(Math.abs(fit(data,'1').leverage(5)-1/25)<1e-10);
  for(const model of ['1','3','9','exp','hill']){
    const f=fit(data,model);
    const trace=data.reduce((s,[x])=>s+f.leverage(x),0);
    assert.ok(Math.abs(trace-(Number(model)+1||2))<1e-7);
  }
});
