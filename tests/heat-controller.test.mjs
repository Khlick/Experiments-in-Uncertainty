import test from 'node:test';
import assert from 'node:assert/strict';
import {clock,parameters,resetBoard,updateCells} from '../src/js/heat-controller.js';

test('load and step each use one enabled edge before returning to idle',()=>{
  const idle=clock(resetBoard(),384);
  const loading=clock(idle,384,'LOAD');
  assert.equal(loading.state,'LOAD');
  assert.equal(loading.cells[7],0);
  const loaded=clock(loading,384);
  const pending=clock(loaded,384,'STEP');
  assert.equal(pending.state,'STEP');
  assert.equal(pending.cells[7],255);
  const result=clock(pending,384);
  assert.deepEqual(result.cells.slice(6,10),[31,223,223,31]);
  assert.equal(result.time,12);
  assert.equal(result.state,'IDLE');
  assert.equal(result.steps,1);
});

test('live low switches change arithmetic and time without reloading the boundaries',()=>{
  let b=clock(resetBoard(),0);
  b=clock(clock(b,0,'LOAD'),32769);
  b=clock(b,2,'RUN');
  b=clock(b,2);
  assert.deepEqual(b.cells.slice(0,3),[255,127,0]);
  assert.deepEqual(b.cells.slice(-3),[0,127,255]);
  assert.equal(b.time,46);
  const paused=clock(b,2,'PAUSE');
  assert.equal(paused.state,'IDLE');
  assert.equal(paused.steps,1);
  const reload=clock(clock(paused,0,'LOAD'),0);
  assert.equal(reload.time,46);
  assert.equal(reload.steps,1);
  assert.deepEqual(clock(reload,0,'RESET'),resetBoard());
  assert.deepEqual(parameters(1),parameters(3));
  assert.equal(parameters(1).dt,23);
});

test('arithmetic right shift rounds negative corrections down',()=>{
  assert.deepEqual(updateCells([0,1,1,0],3),[0,0,0,0]);
  assert.deepEqual(updateCells([1,0,0,1],3),[1,0,0,1]);
});
