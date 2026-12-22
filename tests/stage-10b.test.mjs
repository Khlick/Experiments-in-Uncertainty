import test from 'node:test';
import assert from 'node:assert/strict';
const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b);
import {tree,similarity} from '../src/js/calcium-model.js';
test('Complete, single and average linkage and shifts',()=>{
const a=[[0,1,4],[1,0,3],[4,3,0]];
for(const [name,h] of [['complete',4],['average',3.5],['single',3]])near(tree(a,name)[2][0].height,h);
for(const m of ['lag','spectrum'])near(similarity([0,1,2,3],[1,2,3,0],m),0);
});
