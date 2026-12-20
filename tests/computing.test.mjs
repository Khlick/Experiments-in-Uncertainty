import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {windRecord,integrateWind,traceDeck,deck} from '../src/js/computing-model.js';
import {inspect,increments,roots} from '../src/js/precision-model.js';

test('one minute of wind includes both endpoints and the intended gust',()=>{
  const data=windRecord(readFileSync(new URL('../src/data/wind_timeseries.csv',import.meta.url),'utf8'));
  assert.equal(data.length,61);
  for(const {t,v} of data) assert.ok(Math.abs(v-6-2*Math.sin(Math.PI*t/60))<1e-13);
  const energy=(n,bug)=>integrateWind(data,0,n,bug).at(-1).energy;
  const reference=data.reduce((s,r)=>s+(r.t===0||r.t===60 ? .5:1)*r.p,0);
  assert.ok(Math.abs(reference-28876.22130422249)<1e-8);
  assert.ok(Math.abs(energy(60)-reference)<1e-8);
  assert.ok(Math.abs(energy(60,'repeat')-reference)<1e-8);
  assert.ok(Math.abs(energy(30,'repeat')-energy(30))>100);
  assert.equal(energy(60,'skip'),energy(59));
  assert.throws(()=>windRecord('t,v\n0,6\n0,7'));
  assert.throws(()=>windRecord('t,v\n0,'));
});
test('card order, forced moves and round detection',()=>{
  const trace=traceDeck([0,4,1,5,2,3,6,7]);
  assert.deepEqual(trace[2].piles,[[0,1],[4,5],[],[]]);
  assert.deepEqual(traceDeck([0,1,2,3]).at(-1).piles,[[],[],[],[]]);
  assert.equal(traceDeck(deck(3,1)).at(-1).next,'All discarded');
  const cycle=traceDeck(deck(3,7));
  assert.equal(cycle.at(-1).round,5);
  assert.equal(cycle.at(-1).first,3);
  assert.deepEqual(cycle.at(-1).stock,cycle.find(s=>s.round===3).stock);
  for(const state of cycle){
    const cards=state.stock.concat(...state.piles);
    assert.equal(cards.length,new Set(cards).size);
    assert.equal(cards.length%4,0);
  }
  assert.equal(traceDeck(deck(13,2)).at(-1).next,'Move limit reached');
});
test('binary encodings, representable increments and ties to even',()=>{
  for(const width of [32,64]){
    const p=width===32?23:52;
    const x=inspect(-6.5,width);
    assert.equal(x.sign,'1');
    assert.equal(x.e,2);
    assert.equal(x.mantissa,1.625);
    assert.equal(x.fraction.length,p);
    assert.equal(inspect(1,width).spacing,2**-p);
    assert.equal(inspect(0,width).mantissa,0);
    assert.deepEqual(increments(p+1,64,width),{running:0,grouped:64});
    assert.equal(increments(p+1,65,width).grouped,64);
  }
  assert.equal(inspect(1e10+1,32).stored,1e10);
  assert.equal(inspect(1e10+1,64).stored,1e10+1);
  assert.equal(inspect(2**-149,32).mantissa,2**-23);
});
test('rearrangement preserves the small root',()=>{
  assert.equal(roots(1e4,32).direct,0);
  assert.equal(roots(1e9,64).direct,0);
  for(const width of [32,64]) for(let k=1;k<=10;k++){
    const b=10**k,{stable}=roots(b,width);
    assert.ok(Math.abs(stable**2-b*stable+1)<(width===32?2e-7:1e-14));
  }
});
