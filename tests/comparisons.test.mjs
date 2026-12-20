import test from 'node:test';
import assert from 'node:assert/strict';
import {runs,average,box,swarm} from '../src/js/runs.js';
import {anova,bootstrap,quantile,shuffle,machines,paired,testDesign,contingency} from '../src/js/inference.js';

const close = (a,b) => assert.ok(Math.abs(a-b)<1e-7);

test('same summaries, different deadlines and shapes',()=>{
  for (const row of runs) {
    assert.equal(row.length,33);
    close(average(row),20);
    close(row.reduce((s,v) => s+(v-20)**2,0)/32,25);
    assert.equal(box(row).median,20);
    const x = row.map(v => 10*v), y = swarm(x,9);
    y.forEach((v,i) => {
      for(let j=0;j<i;j++) assert.ok(Math.hypot(v-y[j],x[i]-x[j])>8.99999);
    });
  }
  assert.ok(box(runs[2]).high<runs[2].at(-1));
  assert.deepEqual(contingency(24).cells.map(row => row[0][0]),[8,12,4]);
  close(contingency(24).chi,5.28);
  assert.equal(contingency(36).chi,null);
  assert.ok(contingency(35).small);
});

test('bootstrap replaces, shuffling preserves, ANOVA scales with squared gap',()=>{
  assert.deepEqual(bootstrap([2,3,4],()=>0),[2,2,2]);
  close(quantile([0,10,20],.975),19.5);
  const groups = machines(1.5,5);
  assert.deepEqual(shuffle(groups).flat().sort(),groups.flat().sort());
  close(anova(groups).f,2.97);
  close(anova(machines(0,5)).f,0);
  close(anova(machines(3,5)).f,11.88);
});

test('power and pairing benchmarks',()=>{
  assert.ok(testDesign(150,1,5).power<.8);
  assert.ok(testDesign(155,1,5).power>.8);
  for(const alpha of [1,5,10]) assert.ok(Math.abs(testDesign(100,0,alpha).power-alpha/100)<.00001);
  close(paired(0).se,Math.sqrt(8/132));
  for(let i=1;i<12;i++) {
    close(paired(i).mean,1);
    assert.ok(paired(i).se>paired(0).se);
    assert.ok(paired(i).differences.every(d=>Math.abs(d)<=16));
  }
});

test('theoretical one-sided power under the null follows every slider level',()=>{
  for(let alpha=1;alpha<=20;alpha++) {
    assert.ok(Math.abs(testDesign(50,0,alpha).power-alpha/100)<.00001);
  }
});
