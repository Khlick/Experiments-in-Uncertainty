import test from 'node:test';
import assert from 'node:assert/strict';
import {ranks,association,nearest,saturation} from '../src/js/dependence.js';

const rows=[[1,3],[4,2],[7,10],[9,6],[11,1],[15,17],[21,24]];
test('Spearman uses midranks and matches scipy.stats.spearmanr',()=>{
  assert.deepEqual(ranks([8,4,6,4]),[4,1.5,3,1.5]);
  assert.ok(Math.abs(association(rows,'Spearman')-4/7)<1e-12);
  assert.equal(association([[1,2],[2,2]],'Spearman'),null);
});
test('KSG matches independent scipy cKDTree and digamma calculation',()=>{
  const result=nearest(rows,2);
  assert.ok(Math.abs(result.bits-.08243971662222684)<1e-12);
  assert.equal(result.window.nx,1);
  assert.equal(result.window.ny,4);
  assert.equal(nearest(rows,2,5).bits,result.bits);
  assert.equal(nearest([[1,2],[2,2]],1),null);
});
test('profiled amplitude recovers a known saturation curve',()=>{
  const points=[1,2,3,4].map(x=>[x,6*(1-Math.exp(-.4*x))]);
  const result=saturation(points,.4);
  assert.ok(Math.abs(result.a-6)<1e-12);
  assert.ok(result.sse<1e-20);
  assert.ok(saturation(points,.2).sse>result.sse);
});
