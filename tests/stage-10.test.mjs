import test from 'node:test';
import assert from 'node:assert/strict';
const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b);
import {field,shiftedPairs,modelGamma} from '../src/js/image-model.js';
test('Wrapped shifts and diagonal overlap',()=>{
near(modelGamma(4,1,false),6.25);near(modelGamma(4,1,true),25*7/16);
const a=field(4);near(shiftedPairs(a,0,true).gamma,0);near(shiftedPairs(a,1,true).pairs[1023][1],a[0]);
});
