import test from 'node:test';
import assert from 'node:assert/strict';
import {models,theory,replicate} from '../src/js/coverage-model.js';
import {anova,antCounts} from '../src/js/inference.js';
import {average} from '../src/js/runs.js';

function close(a,b,tolerance=1e-7) {
  assert.ok(Math.abs(a-b)<tolerance,a+' vs '+b);
}

test('population moments and median from integrated densities',()=>{
  for (const model of Object.values(models)) {
    let mass=0,mean=0,variance=0,lower=0;
    for (let i=0;i<100000;i++) {
      const x = (i+.5)/1000;
      const p = model.pdf(x)/1000;
      mass += p;
      mean += x*p;
      variance += (x-model.mean)**2*p;
      if (x<model.median) lower += p;
    }
    close(mass,1,.00001);
    close(mean,model.mean,.0001);
    close(Math.sqrt(variance),model.sd,.001);
    close(lower,.5,.00003);
  }
});

test('normal reference, known-scale intervals and inclusion at both endpoints',()=>{
  close(theory(models.normal,'Mean',100,95).margin,1.959963985);
  close(theory(models.normal,'Median',100,95).se,Math.sqrt(Math.PI/2));
  close(theory(models.uniform,'Median',100,95).se,3);
  for (const v of [47,48,50,52,53]) {
    const result = replicate({model:{draw:()=>v},stat:'Mean',n:3,target:50,margin:2});
    assert.equal(result.hit,Math.abs(v-50)<=2);
  }
  for (const model of Object.values(models)) {
    for (const stat of ['Mean','Median']) {
      for (const level of [80,90,95,99]) {
        const config = theory(model,stat,30,level);
        const result = replicate(config);
        assert.equal(result.hit,Math.abs(result.value-config.target)<=config.margin);
        close(result.high-result.low,2*config.margin);
      }
    }
  }
});

test('Kelly no-added-butter subset and independent ANOVA sums of squares',()=>{
  assert.deepEqual(antCounts.map(average),[30.75,33.875,49.125]);
  close(average(antCounts.flat()),910/24);
  const {msb,msw,f} = anova(antCounts);
  close(msb*2,1546+7/12);
  close(msw*21,2933.25);
  close(f,5.53622262);
});
