import test from 'node:test';
import assert from 'node:assert/strict';
const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b);
import {chains,budget} from '../src/js/simulation-checks.js';
import {hotChance} from '../src/js/monte-model.js';
test('Known trace, importance weights, quadrature and four maize chains',()=>{
const b=budget(10000,.75,311);near(b.probes.at(-1),32,.3);near(b.mid,hotChance,.0001);near(b.rates.at(-1)[1],hotChance,.003);
for(const run of chains(5000,.15,500,78))near(run.mean,14/17,.02);
});
