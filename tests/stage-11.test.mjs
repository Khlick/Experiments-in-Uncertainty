import test from 'node:test';
import assert from 'node:assert/strict';
const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b);
import {gauges} from '../src/js/gauges.js';
test('SVD determinant and rank',()=>{for(let i=0;i<=100;i++){const d=i/100,{small,large}=gauges(d,.01);near(small*large,d);near(small**2+large**2,1+d*d+(1-d)**2);}assert.equal(gauges(0,.01).shift,null);});
