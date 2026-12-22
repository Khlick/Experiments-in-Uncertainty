import test from 'node:test';
import assert from 'node:assert/strict';
const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b);
import {prepare,magnitude,records} from '../src/js/calcium-model.js';
test('Calcium baseline and 64 s spectral component',()=>{
near(prepare([2,2,3],2,2,1,false)[0],.5);
const a=magnitude(prepare(records()[0],32,48,128,false));assert.equal(a.indexOf(Math.max(...a)),3);
});
