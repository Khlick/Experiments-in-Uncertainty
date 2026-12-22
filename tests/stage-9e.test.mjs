import test from 'node:test';
import assert from 'node:assert/strict';
const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b);
import {pulse,record} from '../src/js/rod-model.js';
test('Pulse timing and background-only control',()=>{
near(pulse(-1),0);near(pulse(.25),1);
assert.deepEqual(record(1,0).dark,record(1+953).control);
});
