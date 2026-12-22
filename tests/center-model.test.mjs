import test from 'node:test';
import assert from 'node:assert/strict';
import {centers,errors} from '../src/js/center-model.js';

test('a long wait changes the balance point and leaves the middle wait fixed',()=>{
  const data=[50,55,60,65,70];
  assert.equal(centers(data).mean,60);
  data[4]=110;
  assert.deepEqual(centers(data),{mean:68,median:60,lo:60,hi:60});
  const {left,right}=errors(data,68);
  assert.equal(left,right);
  assert.equal(errors(data,60).squared-errors(data,68).squared,5*8**2);
});

test('absolute loss is flat between middle waits and ties can collapse the interval',()=>{
  const data=[110,55,50,65];
  assert.deepEqual(centers(data),{mean:70,median:60,lo:55,hi:65});
  for(let x=40;x<=120;x+=.25){
    const {absolute,squared}=errors(data,x);
    assert.equal(absolute===70,x>=55&&x<=65);
    assert.equal(squared,2250+4*(x-70)**2);
  }
  assert.deepEqual(centers([50,65,65,110]),{mean:72.5,median:65,lo:65,hi:65});
  assert.equal(errors([40,40,40,40,40],40).squared,0);
});
