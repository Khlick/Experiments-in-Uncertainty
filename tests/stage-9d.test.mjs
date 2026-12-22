import test from 'node:test';
import assert from 'node:assert/strict';
const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b);
import {smooth} from '../src/js/smoothing.js';
test('All circular windows match each tone, zero padding changes startup',()=>{
for(let m=1;m<=64;m++){
 const s=smooth(m,true);
 for(const k of [8,24,40]) near(s.before[k]*s.gain(k/8),s.after[k]);
}
near(smooth(64,true).output[0],0);
near(smooth(64,false).output[0],1.11/64);
});
