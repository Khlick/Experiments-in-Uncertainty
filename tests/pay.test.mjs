import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {paySummary,payBins,drawPay} from '../src/js/pay-model.js';

const {titles,records}=JSON.parse(readFileSync(new URL('../src/data/ucla-2025.json',import.meta.url)));
test('2025 UCLA snapshot preserves reporting totals, redactions and unusual pay',()=>{
  assert.equal(records.length,75286);
  assert.equal(records.filter(r=>r[0]===null).length,17128);
  assert.ok(records.every(r=>titles[r[1]]&&Number.isInteger(r[2])&&Number.isInteger(r[3])));
  assert.equal(records.filter(r=>r[2]<0).length,5);
  assert.equal(records.filter(r=>r[3]===0).length,767);
  assert.equal(records.reduce((s,r)=>s+r[3],0),6710186013);
  const sorted=records.slice().sort((a,b)=>a[3]-b[3]);
  assert.equal(paySummary(sorted,3).median,66026.5);
  assert.equal(paySummary(sorted.filter(r=>r[3]<=200000),3).median,57498);
});
test('histograms count each selected record once including the tail',()=>{
  for(const [key,lo,hi] of [[3,0,6427880],[2,-52780,300000],[3,0,0],[2,40000,40080]]){
    const selected=records.filter(r=>r[key]>=lo&&r[key]<=hi);
    const {bins,overflow}=payBins(selected,key,lo,hi);
    assert.equal(bins.reduce((a,b)=>a+b,overflow),selected.length);
    const draw=drawPay(selected,key);
    assert.equal(new Set(draw).size,Math.min(50,selected.length));
    assert.ok(draw.every((r,i)=>!i||draw[i-1][key]<=r[key]));
  }
});
