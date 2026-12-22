import test from 'node:test';
import assert from 'node:assert/strict';
const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b);
import {records,regroup} from '../src/js/calcium-model.js';
test('Nine cells, three groups, three missing assignments',()=>{
const g=regroup(records(),'cells','pearson',4,'complete',3,()=>.1);
assert.equal(g.filter(x=>x<0).length,3);assert.equal(new Set(g).size,4);
});
