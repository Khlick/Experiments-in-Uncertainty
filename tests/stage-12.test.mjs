import test from 'node:test';
import assert from 'node:assert/strict';
const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b);
import {section,descent} from '../src/js/design-path.js';
test('Beam segment stays feasible and GD stability boundary',()=>{
for(let i=0;i<=100;i++)assert.ok(section(i/100).delta<=.100000001);
near(descent(.25,4,[0])[1],0);near(descent(.5,4,[0])[1],-1);
});
